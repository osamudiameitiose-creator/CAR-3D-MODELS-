import * as THREE from 'three';
import type { VehicleMaterialBank } from '../materials';
import type {
  ArticulatedDoor,
  ArticulatedMirror,
  ArticulatedStrut,
  ArticulatedWiper,
  LuggagePropSlot,
  VehicleSpec,
} from '../types';
import {
  createCurvedSidePanelGeometry,
  createParametricSurfaceGrid,
  createRoundedSectionGeo,
  createVehicleContour,
  createWraparoundLoftedGeometry,
  type CrossSectionStation,
  type VehicleContourHelper,
} from './contour';
import { makeBootAndLuggage } from './makeBootAndLuggage';
import { createDoorWindowAssembly, makeGlass } from './makeGlass';
import { makeWheelArchLiners } from './makeWheel';

export interface BodyBuildResult {
  bodyGroup: THREE.Group;
  hoodGroup: THREE.Group;
  trunkGroup: THREE.Group;
  doors: ArticulatedDoor[];
  mirrors: ArticulatedMirror[];
  wipers: ArticulatedWiper[];
  trunkStruts: ArticulatedStrut[];
  luggageSlots: LuggagePropSlot[];
  contour: VehicleContourHelper;
}

/**
 * Shared Kit: makeBody()
 * Builds a closed, watertight, sculpted curved vehicle shell with wraparound front/rear clips,
 * barrel-profile articulated doors (Door_FL/FR/RL/RR) with pull-out HandlePivots, sliding WindowSliders,
 * folding WingMirrors, Phantom coach door Umbrella compartments, deep carpeted Boot + gas struts + luggage props,
 * hinged Hood, hinged Trunk or SUV Tailgate, opaque roof underside headliner, sealed wheelhouses, and panel shut lines.
 */
export function makeBody(spec: VehicleSpec, mats: VehicleMaterialBank): BodyBuildResult {
  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'Body';
  const doors: ArticulatedDoor[] = [];
  const mirrors: ArticulatedMirror[] = [];

  const d = spec.dimensions;
  const p = spec.bodyProfile;
  const halfL = d.length * 0.5;
  const halfW = d.width * 0.5;
  const frontAxleZ = halfL - d.frontOverhang;
  const rearAxleZ = frontAxleZ - d.wheelbase;
  const archR = d.wheelRadius * (spec.bodyType === 'sports' ? 1.11 : 1.15);

  const contour = createVehicleContour(spec);
  const isPhantom = spec.id === 'rolls-royce-phantom';
  const isTwoTone = spec.id === 'mercedes-maybach-gls';
  const isContrastBlackRoof = spec.id === 'range-rover-autobiography';
  const sillTrimMat =
    isPhantom ||
    spec.id === 'mercedes-maybach-gls' ||
    spec.id === 'bentley-continental-gt' ||
    spec.id === 'mercedes-s-class-julian' ||
    spec.id === 'bmw-7-series'
      ? mats.chrome
      : mats.glossBlack;

  const getWheelArchCutoutY = (z: number): number => {
    const df = Math.abs(z - frontAxleZ);
    if (df < archR) {
      return d.wheelRadius + Math.sqrt(Math.max(0, archR * archR - df * df)) * 0.96;
    }
    const dr = Math.abs(z - rearAxleZ);
    if (dr < archR) {
      return d.wheelRadius + Math.sqrt(Math.max(0, archR * archR - dr * dr)) * 0.96;
    }
    return d.groundClearance;
  };

  const zFrontArchRear = contour.zFrontArchRear;
  const zRearArchFront = contour.zRearArchFront;
  const zDoorFront = contour.zDoorFront;
  const zDoorRear = contour.zDoorRear;

  const fStart = zFrontArchRear - 0.035;
  const fEnd = halfL;
  const zHoodRear = fStart + 0.09;
  const zHoodFront = halfL - (spec.hasHoodOrnament && spec.hasHoodOrnament !== 'none' ? 0.175 : 0.135);

  const rStart = -halfL;
  const rEnd = zRearArchFront + 0.035;
  const zTrunkFront = isPhantom
    ? contour.zRearGlassEnd + 0.015
    : Math.min(rEnd - 0.02, contour.zRearGlassEnd + 0.01);
  const zTrunkRear = -halfL + (spec.bodyType === 'sports' ? 0.05 : isPhantom ? 0.1 : 0.12);

  // =========================================================================
  // 1. WRAPAROUND FRONT CLIP (Rounded Nose -> Recessed Bay -> Front Fenders)
  // =========================================================================
  const frontStations: CrossSectionStation[] = [];
  const fSteps = 24;

  for (let i = 0; i <= fSteps; i++) {
    const t = i / fSteps;
    const z = THREE.MathUtils.lerp(fStart, fEnd, t);

    const nosePow = THREE.MathUtils.lerp(2.7, 1.35, p.noseRake);
    const noseDrop = Math.pow(t, nosePow) * (d.beltlineY - d.hoodHeightY);
    const hoodArch = Math.sin(t * Math.PI) * p.hoodBulge;
    const endRound = t > 0.88 ? Math.pow((t - 0.88) / 0.12, 1.7) : 0;

    // Recess center deck inside hood opening so opening Hood reveals finished engine bay
    const inHoodWindow =
      THREE.MathUtils.smoothstep(z, zHoodRear - 0.02, zHoodRear + 0.06) *
      (1 - THREE.MathUtils.smoothstep(z, zHoodFront - 0.06, zHoodFront + 0.02));
    const bayDrop = inHoodWindow * 0.14;

    const yDeckBase = d.beltlineY - noseDrop + hoodArch - endRound * (0.045 + 0.04 * p.noseRake);
    const yDeckCenter = yDeckBase - bayDrop;
    const fenderWave = Math.sin(Math.pow(t, 0.78) * Math.PI);
    const yShoulder = yDeckBase + p.frontFenderCrown * fenderWave - 0.011;
    const yBelt = yShoulder - (0.038 + 0.02 * p.noseRake);

    const noseTaper = t > 0.65 ? 1 - Math.pow((t - 0.65) / 0.35, 2) * (0.055 + 0.08 * p.noseRake) : 1.0;
    const archFlare = Math.abs(z - frontAxleZ) < archR * 1.14 ? 1.024 : 1.0;
    const tipSoftTuck = 1 - endRound * 0.045;

    const yBotCut = getWheelArchCutoutY(z);
    const frontChinLift = t > 0.78 ? Math.pow((t - 0.78) / 0.22, 1.4) * (0.048 + 0.045 * p.noseRake) : 0;
    const yBot = Math.min(Math.max(d.groundClearance + frontChinLift, yBotCut), yBelt - 0.09);
    const yLowerCrease = THREE.MathUtils.lerp(yBot, yBelt, 0.46);

    const wScale = noseTaper * archFlare * tipSoftTuck;
    frontStations.push({
      zBase: z,
      yBot,
      yLowerCrease,
      yBelt,
      yShoulder: isPhantom ? yDeckBase + p.frontFenderCrown * fenderWave - 0.005 : yShoulder,
      yDeckCenter: Math.max(yBot + 0.08, yDeckCenter),
      halfWBot: halfW * (0.95 - p.waistSculpt * 0.24) * wScale,
      halfWCrease: halfW * 1.005 * wScale,
      halfWBelt: halfW * 0.985 * wScale,
      halfWShoulder: halfW * (isPhantom ? 0.905 : 0.88) * wScale,
      halfWDeck: halfW * 0.68 * noseTaper * tipSoftTuck,
      wrapSign: 1,
      wrapDepth: contour.frontWrap,
      wrapStrength: THREE.MathUtils.smoothstep(t, 0.35, 1.0),
      endRoundDrop: 0.03 + endRound * 0.055,
    });
  }

  const frontClipMesh = new THREE.Mesh(
    createWraparoundLoftedGeometry(frontStations, halfW, true, true),
    mats.paintPrimary,
  );
  frontClipMesh.name = `${spec.id}_Front_Clip`;
  frontClipMesh.castShadow = true;
  frontClipMesh.receiveShadow = true;
  bodyGroup.add(frontClipMesh);

  // =========================================================================
  // 1B. ARTICULATED HINGED HOOD + SEALED ENGINE BAY / FRUNK LINER
  // =========================================================================
  const hoodHingeY = contour.hoodSurfaceY(0, zHoodRear);
  const hoodGroup = new THREE.Group();
  hoodGroup.name = 'Hood';
  hoodGroup.position.set(0, hoodHingeY, zHoodRear);

  const hoodMat = isTwoTone ? mats.paintSecondary : mats.paintPrimary;
  const hoodOuterGeo = createParametricSurfaceGrid(12, 14, (tx, tz) => {
    const nx = tx * 2 - 1;
    const z = THREE.MathUtils.lerp(zHoodRear, zHoodFront, tz);
    const wHalf = contour.sideHalfWAtZ(z) * 0.64;
    const x = nx * wHalf;
    const zSurf = z - contour.frontWrap * THREE.MathUtils.smoothstep(tz, 0.45, 1) * Math.pow(Math.abs(nx), 2.05) * 0.55;
    const y = contour.hoodSurfaceY(x, z) + (isTwoTone ? 0.005 : 0.003);
    return [x, y - hoodHingeY, zSurf - zHoodRear];
  });
  const hoodOuter = new THREE.Mesh(hoodOuterGeo, hoodMat);
  hoodOuter.name = `${spec.id}_Hood_Panel`;
  hoodOuter.castShadow = true;
  hoodOuter.receiveShadow = true;
  hoodGroup.add(hoodOuter);

  const hoodUnderGeo = createParametricSurfaceGrid(
    10,
    12,
    (tx, tz) => {
      const nx = tx * 2 - 1;
      const z = THREE.MathUtils.lerp(zHoodRear + 0.015, zHoodFront - 0.015, tz);
      const wHalf = contour.sideHalfWAtZ(z) * 0.61;
      const x = nx * wHalf;
      const zSurf = z - contour.frontWrap * THREE.MathUtils.smoothstep(tz, 0.45, 1) * Math.pow(Math.abs(nx), 2.05) * 0.55;
      const y = contour.hoodSurfaceY(x, z) - 0.014;
      return [x, y - hoodHingeY, zSurf - zHoodRear];
    },
    true,
  );
  const hoodUnder = new THREE.Mesh(hoodUnderGeo, mats.darkTrim);
  hoodUnder.name = `${spec.id}_Hood_Underside`;
  hoodGroup.add(hoodUnder);

  const hoodRimPts: THREE.Vector3[] = [];
  for (let k = 0; k <= 8; k++) {
    const tz = k / 8;
    const z = THREE.MathUtils.lerp(zHoodRear, zHoodFront, tz);
    const x = contour.sideHalfWAtZ(z) * 0.64;
    hoodRimPts.push(new THREE.Vector3(x, contour.hoodSurfaceY(x, z) - hoodHingeY, z - zHoodRear));
  }
  for (let k = 8; k >= 0; k--) {
    const tz = k / 8;
    const z = THREE.MathUtils.lerp(zHoodRear, zHoodFront, tz);
    const x = -contour.sideHalfWAtZ(z) * 0.64;
    hoodRimPts.push(new THREE.Vector3(x, contour.hoodSurfaceY(x, z) - hoodHingeY, z - zHoodRear));
  }
  const hoodLip = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hoodRimPts), 20, 0.0045, 5, false),
    mats.rubberSeal,
  );
  hoodLip.name = `${spec.id}_Hood_Perimeter_Seal`;
  hoodGroup.add(hoodLip);
  bodyGroup.add(hoodGroup);

  // Sealed Engine Bay / Frunk Tub beneath Hood
  const bayLen = Math.max(0.35, zHoodFront - zHoodRear - 0.04);
  const bayZMid = (zHoodRear + zHoodFront) * 0.5;
  const bayY = contour.hoodSurfaceY(0, bayZMid) - 0.125;
  const bayTub = new THREE.Mesh(
    createRoundedSectionGeo(d.width * 0.66, 0.04, bayLen, 0.03, 0.006),
    mats.darkTrim,
  );
  bayTub.name = `${spec.id}_Engine_Bay_Tub`;
  bayTub.position.set(0, bayY, bayZMid);
  bodyGroup.add(bayTub);

  if (spec.id === 'porsche-911') {
    const frunkLiner = new THREE.Mesh(
      createRoundedSectionGeo(d.width * 0.54, 0.065, bayLen * 0.82, 0.025, 0.006),
      mats.carpet,
    );
    frunkLiner.name = `${spec.id}_Frunk_Carpet_Liner`;
    frunkLiner.position.set(0, bayY + 0.035, bayZMid);
    bodyGroup.add(frunkLiner);
  } else {
    const engineCover = new THREE.Mesh(
      createRoundedSectionGeo(d.width * 0.42, 0.055, bayLen * 0.72, 0.025, 0.008),
      spec.bodyType === 'sports' || spec.id === 'lamborghini-urus' ? mats.carbon : mats.glossBlack,
    );
    engineCover.name = `${spec.id}_Engine_Cover`;
    engineCover.position.set(0, bayY + 0.042, bayZMid);
    bodyGroup.add(engineCover);

    const strutBar = new THREE.Mesh(
      createRoundedSectionGeo(d.width * 0.6, 0.018, 0.024, 0.006, 0.003),
      mats.satinAlu,
    );
    strutBar.name = `${spec.id}_Strut_Brace`;
    strutBar.position.set(0, bayY + 0.068, zHoodRear + bayLen * 0.3);
    bodyGroup.add(strutBar);
  }

  // =========================================================================
  // 2. WRAPAROUND REAR CLIP (Haunches -> Deep Recessed Boot Well -> Rear Bumper)
  // =========================================================================
  const rearStations: CrossSectionStation[] = [];
  const rSteps = 24;

  for (let i = 0; i <= rSteps; i++) {
    const t = i / rSteps;
    const z = THREE.MathUtils.lerp(rStart, rEnd, t);

    const endRound = t < 0.12 ? Math.pow((0.12 - t) / 0.12, 1.7) : 0;
    const tailSlope = Math.pow(1 - t, 1.65) * (spec.bodyType === 'suv' ? 0.075 : 0.06 + 0.14 * p.fastbackFactor);
    const haunchDist = Math.abs(z - rearAxleZ) / (archR * 1.42);
    const haunchBell = Math.max(0, 1 - haunchDist * haunchDist);
    const haunchMult = 1 + (p.rearHaunchFlare - 1) * (0.4 + 0.6 * haunchBell);
    const rearTaper = t < 0.28 ? 1 - Math.pow((0.28 - t) / 0.28, 2) * (0.06 + 0.06 * p.fastbackFactor) : 1.0;
    const tipSoftTuck = 1 - endRound * 0.045;

    const inTrunkWindow =
      spec.bodyType !== 'suv'
        ? THREE.MathUtils.smoothstep(z, zTrunkRear - 0.02, zTrunkRear + 0.05) *
          (1 - THREE.MathUtils.smoothstep(z, zTrunkFront - 0.05, zTrunkFront + 0.02))
        : 0;
    // Deep cargo drop so sedan/coupe boot bays sit flush below luggage without clipping rear clip
    const trunkDrop = inTrunkWindow * (isPhantom ? 0.68 : 0.31);

    const yDeckBase = d.beltlineY - tailSlope + (p.fastbackFactor > 0.6 ? 0.025 : 0.015) - endRound * 0.035;
    const yDeckCenter = yDeckBase - trunkDrop;
    const yShoulder = yDeckBase - (isPhantom ? 0.008 : 0.014);
    const yBelt = yShoulder - 0.042;

    const yBotCut = getWheelArchCutoutY(z);
    const departureLift = t < 0.22 ? Math.pow((0.22 - t) / 0.22, 1.4) * 0.065 : 0;
    const yBot = Math.min(Math.max(d.groundClearance + departureLift, yBotCut), yBelt - 0.09);
    const yLowerCrease = THREE.MathUtils.lerp(yBot, yBelt, 0.46);

    const wScale = rearTaper * haunchMult * tipSoftTuck;
    rearStations.push({
      zBase: z,
      yBot,
      yLowerCrease,
      yBelt,
      yShoulder,
      yDeckCenter: Math.max(yBot + 0.05, yDeckCenter),
      halfWBot: halfW * (0.95 - p.waistSculpt * 0.24) * wScale,
      halfWCrease: halfW * 1.005 * wScale,
      halfWBelt: halfW * 0.985 * wScale,
      halfWShoulder: halfW * (isPhantom ? 0.895 : 0.87) * wScale,
      halfWDeck: halfW * (isPhantom ? 0.56 : 0.64) * rearTaper * tipSoftTuck,
      wrapSign: -1,
      wrapDepth: contour.rearWrap,
      wrapStrength: THREE.MathUtils.smoothstep(1 - t, 0.35, 1.0),
      endRoundDrop: 0.025 + endRound * 0.05,
    });
  }

  const rearClipMesh = new THREE.Mesh(
    createWraparoundLoftedGeometry(rearStations, halfW, true, true),
    mats.paintPrimary,
  );
  rearClipMesh.name = `${spec.id}_Rear_Clip`;
  rearClipMesh.castShadow = true;
  rearClipMesh.receiveShadow = true;
  bodyGroup.add(rearClipMesh);

  // =========================================================================
  // 2B. ARTICULATED TRUNK LID (Sedan/Coupe/Sports) OR TOP-HINGED TAILGATE (SUV)
  // =========================================================================
  const trunkGroup = new THREE.Group();
  const { glassGroup, rearWindowGroup, wipers } = makeGlass(spec, contour, mats, sillTrimMat);

  if (spec.bodyType === 'suv') {
    trunkGroup.name = 'Tailgate';
    const tgHingeY = contour.yRoofRear;
    const tgHingeZ = contour.zRoofRear - 0.01;
    trunkGroup.position.set(0, tgHingeY, tgHingeZ);

    rearWindowGroup.position.set(0, -tgHingeY, -tgHingeZ);
    trunkGroup.add(rearWindowGroup);

    const tgWidthRatio = spec.id === 'lamborghini-urus' || spec.id === 'aston-martin-dbx' ? 0.52 : 0.47;
    const tgLowerEndY =
      spec.id === 'lamborghini-urus' || spec.id === 'aston-martin-dbx'
        ? d.beltlineY - 0.02
        : d.beltlineY - 0.36;

    const tgPanelGeo = createParametricSurfaceGrid(6, 10, (tx, tz) => {
      const nx = tx * 2 - 1;
      const x = nx * halfW * tgWidthRatio;
      const yTop = contour.beltYAtZ(contour.zRearGlassEnd) + 0.012 + (1 - nx * nx) * 0.028;
      const y = THREE.MathUtils.lerp(tgLowerEndY, yTop, tz);
      const yNorm = THREE.MathUtils.clamp((y - d.groundClearance) / Math.max(0.2, d.beltlineY - d.groundClearance), 0.25, 0.85);
      const z = contour.rearSurfaceZ(x, yNorm) - 0.005;
      return [x, y - tgHingeY, z - tgHingeZ];
    }, false);
    const tgPanel = new THREE.Mesh(tgPanelGeo, mats.paintPrimary);
    tgPanel.name = `${spec.id}_Tailgate_Panel`;
    tgPanel.castShadow = true;
    trunkGroup.add(tgPanel);

    const tgTrimGeo = createParametricSurfaceGrid(6, 10, (tx, tz) => {
      const nx = tx * 2 - 1;
      const x = nx * halfW * (tgWidthRatio * 0.94);
      const yTop = contour.beltYAtZ(contour.zRearGlassEnd) + 0.008;
      const y = THREE.MathUtils.lerp(tgLowerEndY + 0.015, yTop, tz);
      const yNorm = THREE.MathUtils.clamp((y - d.groundClearance) / Math.max(0.2, d.beltlineY - d.groundClearance), 0.25, 0.85);
      const z = contour.rearSurfaceZ(x, yNorm) + 0.022;
      return [x, y - tgHingeY, z - tgHingeZ];
    }, true);
    const tgTrim = new THREE.Mesh(tgTrimGeo, mats.darkTrim);
    tgTrim.name = `${spec.id}_Tailgate_Inner_Trim`;
    trunkGroup.add(tgTrim);
  } else {
    trunkGroup.name = 'Trunk';
    const trunkHingeY = contour.rearDeckSurfaceY(0, zTrunkFront);
    trunkGroup.position.set(0, trunkHingeY, zTrunkFront);

    const trunkWidthRatio = spec.id === 'porsche-911' || spec.id === 'ferrari-roma' ? 0.68 : 0.62;
    const trunkOuterGeo = createParametricSurfaceGrid(10, 12, (tx, tz) => {
      const nx = tx * 2 - 1;
      const z = THREE.MathUtils.lerp(zTrunkRear, zTrunkFront, tz);
      const wHalf = contour.sideHalfWAtZ(z) * trunkWidthRatio;
      const x = nx * wHalf;
      const zSurf = z + (1 - tz) * contour.rearWrap * Math.pow(Math.abs(nx), 2.05) * 0.45;
      let y = contour.rearDeckSurfaceY(x, z) + (isPhantom ? 0.002 : 0.004);
      if (isPhantom && tz < 0.14) {
        const lipDrop = Math.pow((0.14 - tz) / 0.14, 1.5) * 0.075;
        y -= lipDrop;
      }
      return [x, y - trunkHingeY, zSurf - zTrunkFront];
    });
    const trunkOuter = new THREE.Mesh(trunkOuterGeo, mats.paintPrimary);
    trunkOuter.name = `${spec.id}_Trunk_Lid`;
    trunkOuter.castShadow = true;
    trunkOuter.receiveShadow = true;
    trunkGroup.add(trunkOuter);

    const trunkUnderGeo = createParametricSurfaceGrid(
      8,
      10,
      (tx, tz) => {
        const nx = tx * 2 - 1;
        const z = THREE.MathUtils.lerp(zTrunkRear + 0.015, zTrunkFront - 0.015, tz);
        const wHalf = contour.sideHalfWAtZ(z) * (trunkWidthRatio * 0.94);
        const x = nx * wHalf;
        const zSurf = z + (1 - tz) * contour.rearWrap * Math.pow(Math.abs(nx), 2.05) * 0.45;
        let y = contour.rearDeckSurfaceY(x, z) - 0.014;
        if (isPhantom && tz < 0.14) {
          y -= Math.pow((0.14 - tz) / 0.14, 1.5) * 0.068;
        }
        return [x, y - trunkHingeY, zSurf - zTrunkFront];
      },
      true,
    );
    const trunkUnder = new THREE.Mesh(trunkUnderGeo, mats.carpet);
    trunkUnder.name = `${spec.id}_Trunk_Underside`;
    trunkGroup.add(trunkUnder);

    if (isPhantom) {
      // Sculpted trailing chrome boot plinth handle attached cleanly to Trunk lid
      const plinthPts: THREE.Vector3[] = [];
      for (let k = 0; k <= 8; k++) {
        const nx = (k / 8) * 2 - 1;
        const px = nx * contour.sideHalfWAtZ(zTrunkRear) * 0.36;
        const pz = zTrunkRear + contour.rearWrap * Math.pow(Math.abs(nx), 2.05) * 0.45 - 0.008;
        const py = contour.rearDeckSurfaceY(px, zTrunkRear) - 0.068;
        plinthPts.push(new THREE.Vector3(px, py - trunkHingeY, pz - zTrunkFront));
      }
      const plinth = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(plinthPts), 12, 0.011, 6, false),
        mats.chrome,
      );
      plinth.name = 'Phantom_Trunk_Chrome_Plinth';
      trunkGroup.add(plinth);
    }

    // Trunk Perimeter Rubber Weatherstrip
    const trunkRimPts: THREE.Vector3[] = [];
    for (let k = 0; k <= 6; k++) {
      const z = THREE.MathUtils.lerp(zTrunkRear, zTrunkFront, k / 6);
      const x = contour.sideHalfWAtZ(z) * trunkWidthRatio;
      trunkRimPts.push(new THREE.Vector3(x, contour.rearDeckSurfaceY(x, z) - trunkHingeY - (k === 0 && isPhantom ? 0.065 : 0), z - zTrunkFront));
    }
    for (let k = 6; k >= 0; k--) {
      const z = THREE.MathUtils.lerp(zTrunkRear, zTrunkFront, k / 6);
      const x = -contour.sideHalfWAtZ(z) * trunkWidthRatio;
      trunkRimPts.push(new THREE.Vector3(x, contour.rearDeckSurfaceY(x, z) - trunkHingeY - (k === 0 && isPhantom ? 0.065 : 0), z - zTrunkFront));
    }
    const trunkSeal = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trunkRimPts), 16, 0.0045, 5, false),
      mats.rubberSeal,
    );
    trunkSeal.name = `${spec.id}_Trunk_Perimeter_Seal`;
    trunkGroup.add(trunkSeal);
  }
  bodyGroup.add(trunkGroup);

  // Full Boot Interior, Spare Wheel Well, Boot Light, Gas Struts & 6 Loadable Luggage Props
  const { trunkStruts, luggageSlots } = makeBootAndLuggage(
    spec,
    contour,
    mats,
    bodyGroup,
    trunkGroup,
    zTrunkRear,
    zTrunkFront,
  );

  // =========================================================================
  // 3. ENCLOSED WHEELHOUSE TUBS, INNER BULKHEADS & ARCH FLARES
  // =========================================================================
  bodyGroup.add(makeWheelArchLiners(spec, contour, mats));

  // =========================================================================
  // 4. ENCLOSED FULL-LENGTH UNDERBODY, ROCKER SILLS, BULKHEADS & DOOR JAMBS
  // =========================================================================
  const sillLen = Math.max(0.6, zDoorFront - zDoorRear + 0.16);
  const sillZCenter = (zDoorFront + zDoorRear) * 0.5;

  const underbody = new THREE.Mesh(
    createRoundedSectionGeo(d.width * 0.84, 0.06, sillLen + 0.12, 0.02, 0.006),
    mats.darkTrim,
  );
  underbody.name = `${spec.id}_Underbody_Floor_Center`;
  underbody.position.set(0, d.groundClearance + 0.032, sillZCenter);
  underbody.receiveShadow = true;
  bodyGroup.add(underbody);

  const narrowChassisW = Math.min(d.trackFront, d.trackRear) - d.wheelWidth * 1.24;
  const frontBellyLen = Math.max(0.3, halfL - 0.12 - (zFrontArchRear - 0.04));
  const frontBelly = new THREE.Mesh(
    createRoundedSectionGeo(narrowChassisW, 0.05, frontBellyLen, 0.015, 0.004),
    mats.darkTrim,
  );
  frontBelly.name = `${spec.id}_Underbody_Floor_Front`;
  frontBelly.position.set(0, d.groundClearance + 0.036, zFrontArchRear - 0.04 + frontBellyLen * 0.5);
  bodyGroup.add(frontBelly);

  const rearBellyLen = Math.max(0.3, zRearArchFront + 0.04 - (-halfL + 0.12));
  const rearBelly = new THREE.Mesh(
    createRoundedSectionGeo(narrowChassisW, 0.05, rearBellyLen, 0.015, 0.004),
    mats.darkTrim,
  );
  rearBelly.name = `${spec.id}_Underbody_Floor_Rear`;
  rearBelly.position.set(0, d.groundClearance + 0.038, -halfL + 0.12 + rearBellyLen * 0.5);
  bodyGroup.add(rearBelly);

  const frontFirewallH = Math.max(0.35, d.beltlineY - d.groundClearance - 0.06);
  const frontFirewall = new THREE.Mesh(
    createRoundedSectionGeo(d.width * 0.86, frontFirewallH, 0.06, 0.02, 0.004),
    mats.darkTrim,
  );
  frontFirewall.name = `${spec.id}_Front_Firewall`;
  frontFirewall.position.set(0, d.groundClearance + frontFirewallH * 0.5, zFrontArchRear - 0.02);
  bodyGroup.add(frontFirewall);

  const rearBulkheadH = Math.max(0.35, contour.beltYAtZ(zDoorRear) - d.groundClearance - 0.06);
  const rearBulkhead = new THREE.Mesh(
    createRoundedSectionGeo(d.width * 0.86, rearBulkheadH, 0.06, 0.02, 0.004),
    mats.darkTrim,
  );
  rearBulkhead.name = `${spec.id}_Rear_Bulkhead`;
  rearBulkhead.position.set(0, d.groundClearance + rearBulkheadH * 0.5, zRearArchFront - 0.06);
  bodyGroup.add(rearBulkhead);

  for (const side of [-1, 1] as const) {
    const tag = side > 0 ? 'L' : 'R';
    const sillGeo = createCurvedSidePanelGeometry(side, 10, 4, 0.1, (u, v) => {
      const z = THREE.MathUtils.lerp(zDoorRear - 0.06, zDoorFront + 0.06, u);
      const wHalf = contour.sideHalfWAtZ(z);
      const yBot = d.groundClearance + 0.005;
      const yTop = d.groundClearance + 0.12;
      const y = THREE.MathUtils.lerp(yBot, yTop, v);
      const xBulge = Math.sin(v * Math.PI) * 0.035 + (v < 0.35 ? 0 : 0.015);
      return [side * (wHalf * 0.91 + xBulge), y, z];
    });
    const sill = new THREE.Mesh(sillGeo, mats.paintPrimary);
    sill.name = `${spec.id}_Rocker_Sill_${tag}`;
    sill.castShadow = true;
    bodyGroup.add(sill);

    if (isPhantom) {
      // Low carpeted sill step & narrow vertical B-pillar post so open doorways reveal the cabin interior clearly
      const jamb = new THREE.Mesh(
        createRoundedSectionGeo(0.065, 0.075, sillLen * 0.98, 0.012, 0.004),
        mats.darkTrim,
      );
      jamb.name = `${spec.id}_Door_Jamb_${tag}`;
      jamb.position.set(side * (halfW * 0.86), d.groundClearance + 0.095, sillZCenter);
      bodyGroup.add(jamb);

      const bPost = new THREE.Mesh(
        createRoundedSectionGeo(0.055, d.beltlineY - (d.groundClearance + 0.1), 0.065, 0.012, 0.004),
        mats.darkTrim,
      );
      bPost.name = `${spec.id}_B_Pillar_Lower_${tag}`;
      bPost.position.set(side * (halfW * 0.89), (d.groundClearance + 0.1 + d.beltlineY) * 0.5, (zDoorFront + zDoorRear) * 0.5);
      bodyGroup.add(bPost);
    } else {
      const jamb = new THREE.Mesh(
        createRoundedSectionGeo(0.045, 0.54, sillLen * 0.98, 0.014, 0.004),
        mats.darkTrim,
      );
      jamb.name = `${spec.id}_Door_Jamb_${tag}`;
      jamb.position.set(side * (halfW * 0.86), d.groundClearance + 0.35, sillZCenter);
      bodyGroup.add(jamb);
    }

    const rockerBladeMat =
      spec.id === 'mercedes-maybach-gls' || spec.id === 'rolls-royce-phantom' || spec.id === 'mercedes-s-class-julian'
        ? mats.chrome
        : spec.id === 'lamborghini-urus' || spec.id === 'ferrari-roma'
          ? mats.carbon
          : mats.glossBlack;
    const bladeW = spec.id === 'mercedes-maybach-gls' ? 0.105 : 0.042;
    const blade = new THREE.Mesh(
      createRoundedSectionGeo(bladeW, 0.024, sillLen * 0.94, 0.01, 0.004),
      rockerBladeMat,
    );
    blade.name = `${spec.id}_Rocker_Trim_${tag}`;
    blade.position.set(side * (halfW * 0.955), d.groundClearance + 0.022, sillZCenter);
    bodyGroup.add(blade);
  }

  // =========================================================================
  // 5. BARREL-CURVED ARTICULATED DOORS + HANDLE PIVOTS + SLIDING WINDOWS + MIRRORS
  // =========================================================================
  const doorBottomY = d.groundClearance + 0.108;

  const buildDoor = (
    name: string,
    doorKey: 'FL' | 'FR' | 'RL' | 'RR',
    side: 1 | -1,
    zFrontEdge: number,
    zRearEdge: number,
    hingeAtFront: boolean,
    withMirror: boolean,
    isRearDoor: boolean,
    isFrontDoor: boolean,
  ) => {
    const len = zFrontEdge - zRearEdge;
    const hingeZ = hingeAtFront ? zFrontEdge : zRearEdge;
    const midOffsetZ = hingeAtFront ? -len * 0.5 : len * 0.5;
    const hingeX = isPhantom
      ? contour.sideHalfWAtZ(hingeZ) * 0.992 + 0.012
      : contour.sideHalfWAtZ(hingeZ) * 0.985;

    const doorPivot = new THREE.Group();
    doorPivot.name = name;
    doorPivot.position.set(side * hingeX, doorBottomY, hingeZ);

    const doorGeo = createCurvedSidePanelGeometry(side, 12, 8, 0.075, (u, v) => {
      const worldZ = THREE.MathUtils.lerp(zRearEdge + 0.004, zFrontEdge - 0.004, u);
      const localZ = worldZ - hingeZ;
      const worldHalfW = contour.sideHalfWAtZ(worldZ);
      const worldBeltY = contour.beltYAtZ(worldZ);
      const localH = worldBeltY - doorBottomY;
      const hingeU = hingeAtFront ? 1 - u : u;
      const hingeTaper = isPhantom ? THREE.MathUtils.smoothstep(hingeU, 0.0, 0.14) : 1.0;
      const waistCurve = Math.sin(v * Math.PI * 0.88) * (0.025 * (1 - p.waistSculpt * 0.65)) * hingeTaper;
      const shoulderIn = v > 0.72 ? (v - 0.72) * 0.06 : 0;
      const baseOuterX = isPhantom ? worldHalfW * 0.992 + 0.012 : worldHalfW * 0.985;
      const worldX = side * (baseOuterX + waistCurve - shoulderIn);
      const localX = worldX - side * hingeX;
      return [localX, v * localH, localZ];
    });
    const doorMesh = new THREE.Mesh(doorGeo, mats.paintPrimary);
    doorMesh.name = `${name}_Skin`;
    doorMesh.castShadow = true;
    doorMesh.receiveShadow = true;
    doorPivot.add(doorMesh);

    const doorMidZ = (zFrontEdge + zRearEdge) * 0.5;
    const doorBeltH = contour.beltYAtZ(doorMidZ) - doorBottomY;
    const doorMidXLocal = side * (contour.sideHalfWAtZ(doorMidZ) * 0.985 - hingeX);

    if (isPhantom) {
      for (const [hTag, hy] of [
        ['Upper', doorBeltH * 0.76],
        ['Lower', doorBeltH * 0.24],
      ] as const) {
        const hingeKnuckle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.011, 0.011, 0.056, 12),
          mats.chrome,
        );
        hingeKnuckle.name = `${name}_Hinge_${hTag}`;
        hingeKnuckle.position.set(-side * 0.028, hy, 0);
        doorPivot.add(hingeKnuckle);
      }
    }

    const card = new THREE.Mesh(
      createRoundedSectionGeo(0.032, doorBeltH * 0.8, len * 0.88, 0.012, 0.005),
      mats.leatherPrimary,
    );
    card.name = `${name}_DoorCard`;
    card.position.set(doorMidXLocal - side * 0.082, doorBeltH * 0.52, midOffsetZ);
    doorPivot.add(card);

    const doorArmrest = new THREE.Mesh(
      createRoundedSectionGeo(0.048, 0.044, len * 0.54, 0.016, 0.006),
      mats.leatherSecondary,
    );
    doorArmrest.name = `${name}_Armrest`;
    doorArmrest.position.set(doorMidXLocal - side * 0.1, doorBeltH * 0.5, midOffsetZ);
    doorPivot.add(doorArmrest);

    const speakerRing = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.012, 20), mats.satinAlu);
    speakerRing.name = `${name}_SpeakerRing`;
    speakerRing.rotation.z = Math.PI / 2;
    speakerRing.position.set(
      doorMidXLocal - side * 0.098,
      doorBeltH * 0.26,
      midOffsetZ + (hingeAtFront ? -len * 0.22 : len * 0.22),
    );
    doorPivot.add(speakerRing);

    const doorAmb = new THREE.Mesh(
      createRoundedSectionGeo(0.012, 0.009, len * 0.72, 0.004, 0.002),
      mats.ambientLed,
    );
    doorAmb.name = `${name}_AmbientStrip`;
    doorAmb.position.set(doorMidXLocal - side * 0.096, doorBeltH * 0.76, midOffsetZ);
    doorPivot.add(doorAmb);

    // Recessed Dark Panel Shut Line along the latch edge of each door
    const latchZWorld = hingeAtFront ? zRearEdge + 0.003 : zFrontEdge - 0.003;
    const shutPts: THREE.Vector3[] = [];
    for (let k = 0; k <= 5; k++) {
      const f = k / 5;
      const worldY = THREE.MathUtils.lerp(doorBottomY + 0.005, contour.beltYAtZ(latchZWorld) - 0.005, f);
      const waist = Math.sin(f * Math.PI * 0.88) * (0.025 * (1 - p.waistSculpt * 0.65));
      const baseX = isPhantom ? contour.sideHalfWAtZ(latchZWorld) * 0.992 + 0.012 : contour.sideHalfWAtZ(latchZWorld) * 0.986;
      const worldX = side * (baseX + waist);
      shutPts.push(new THREE.Vector3(worldX - side * hingeX, worldY - doorBottomY, latchZWorld - hingeZ));
    }
    const shutLine = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(shutPts), 8, 0.0032, 5, false),
      mats.wheelWellMat,
    );
    shutLine.name = `${name}_ShutLine`;
    doorPivot.add(shutLine);

    // Articulated Door Handle inside HandlePivot (pulls outward before door opens)
    const handleZWorld = hingeAtFront ? doorMidZ - len * 0.34 : doorMidZ + len * 0.34;
    const handleLocalZ = handleZWorld - hingeZ;
    const handleWaist = Math.sin(0.82 * Math.PI * 0.88) * (0.025 * (1 - p.waistSculpt * 0.65)) - 0.006;
    const handleXWorld = side * (
      isPhantom
        ? contour.sideHalfWAtZ(handleZWorld) * 0.992 + 0.012 + handleWaist
        : contour.sideHalfWAtZ(handleZWorld) * 0.995
    );
    const handleLocalX = handleXWorld - side * hingeX;
    const handleY = doorBeltH * 0.82;
    const isChromeHandle =
      isPhantom || spec.id === 'bentley-continental-gt' || spec.id === 'mercedes-maybach-gls';

    const recess = new THREE.Mesh(createRoundedSectionGeo(0.016, 0.036, 0.165, 0.012, 0.003), mats.wheelWellMat);
    recess.name = `${name}_Handle_Recess`;
    recess.position.set(handleLocalX + side * 0.004, handleY, handleLocalZ);
    doorPivot.add(recess);

    // Pivot sits at forward anchor of grip so rotating around Y pulls rear/latch end outward realistically
    const handlePivotAnchorZ = handleLocalZ + 0.068;
    const handlePivot = new THREE.Group();
    handlePivot.name = `${name}_HandlePivot`;
    handlePivot.position.set(handleLocalX + side * 0.006, handleY, handlePivotAnchorZ);

    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, -0.14),
      new THREE.Vector3(side * 0.016, 0, -0.098),
      new THREE.Vector3(side * 0.016, 0, -0.038),
      new THREE.Vector3(0, 0, 0),
    ]);
    const handleMesh = new THREE.Mesh(
      new THREE.TubeGeometry(handleCurve, 10, 0.011, 8, false),
      isChromeHandle ? mats.chrome : mats.paintPrimary,
    );
    handleMesh.name = `${name}_Handle`;
    handlePivot.add(handleMesh);
    doorPivot.add(handlePivot);

    // Phantom Coach-Door Built-In Bespoke Umbrella Port & Extendable Umbrella (100% recessed inside front shut edge when closed)
    let umbrellaGroup: THREE.Group | null = null;
    if (isPhantom && isRearDoor) {
      const umbPort = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.02, 0.026, 12),
        mats.chrome,
      );
      umbPort.name = `${name}_Umbrella_Port`;
      umbPort.rotation.x = Math.PI / 2;
      umbPort.position.set(doorMidXLocal - side * 0.044, doorBeltH * 0.34, len - 0.022);
      doorPivot.add(umbPort);

      umbrellaGroup = new THREE.Group();
      umbrellaGroup.name = `${name}_Umbrella`;
      umbrellaGroup.position.set(doorMidXLocal - side * 0.044, doorBeltH * 0.34, len - 0.045);

      const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.016, 0.42, 10), mats.darkTrim);
      canopy.name = `${name}_Umbrella_Canopy`;
      canopy.rotation.x = Math.PI / 2;
      canopy.position.z = -0.22;
      umbrellaGroup.add(canopy);

      const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.04, 12), mats.chrome);
      ferrule.name = `${name}_Umbrella_Collar`;
      ferrule.rotation.x = Math.PI / 2;
      ferrule.position.z = -0.016;
      umbrellaGroup.add(ferrule);

      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.048, 12), mats.leatherSecondary);
      grip.name = `${name}_Umbrella_Handle`;
      grip.rotation.x = Math.PI / 2;
      grip.position.z = 0.016;
      umbrellaGroup.add(grip);

      doorPivot.add(umbrellaGroup);
    }

    const { windowSlider, windowMaxDrop } = createDoorWindowAssembly(
      doorPivot,
      name,
      spec,
      contour,
      mats,
      sillTrimMat,
      side,
      zFrontEdge,
      zRearEdge,
      hingeZ,
      hingeX,
      doorBottomY,
      isRearDoor,
      isFrontDoor,
    );

    if (withMirror) {
      const mWorldZ = zFrontEdge - 0.14;
      const mLocalZ = mWorldZ - hingeZ;
      const mX = contour.beltX(side, mWorldZ) - side * hingeX;
      const mY = contour.beltYAtZ(mWorldZ) - doorBottomY + 0.02;

      const mirrorGroup = new THREE.Group();
      mirrorGroup.name = `${name}_WingMirror`;
      mirrorGroup.position.set(mX, mY, mLocalZ);

      const stalkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.002, -0.015, 0.025),
        new THREE.Vector3(side * 0.045, 0.012, 0.01),
        new THREE.Vector3(side * 0.095, 0.028, -0.01),
      ]);
      const stalkMesh = new THREE.Mesh(new THREE.TubeGeometry(stalkCurve, 8, 0.015, 8, false), mats.glossBlack);
      stalkMesh.name = `${name}_MirrorStalk`;
      mirrorGroup.add(stalkMesh);

      const capMat = spec.id === 'lamborghini-urus' || spec.id === 'ferrari-roma' ? mats.carbon : mats.paintPrimary;
      const capGeo = new THREE.SphereGeometry(0.068, 18, 12);
      capGeo.scale(1.18, 0.68, 1.05);
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.name = `${name}_MirrorCap`;
      cap.position.set(side * 0.112, 0.036, -0.005);
      cap.rotation.y = side * -0.22;
      cap.castShadow = true;
      mirrorGroup.add(cap);

      const mGlassGeo = new THREE.CircleGeometry(0.056, 20);
      mGlassGeo.scale(1.16, 0.68, 1);
      mGlassGeo.rotateY(Math.PI);
      const mGlass = new THREE.Mesh(mGlassGeo, mats.mirrorGlass);
      mGlass.name = `${name}_MirrorGlass`;
      mGlass.position.set(side * 0.112, 0.036, -0.07);
      mGlass.rotation.y = side * -0.22;
      mirrorGroup.add(mGlass);

      const ledCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.06, 0.036, 0.058),
        new THREE.Vector3(side * 0.115, 0.036, 0.066),
        new THREE.Vector3(side * 0.175, 0.036, 0.035),
      ]);
      const mirrorIndMat = side > 0 ? mats.indicatorLeftLed : mats.indicatorRightLed;
      const mirrorInd = new THREE.Mesh(new THREE.TubeGeometry(ledCurve, 8, 0.0055, 6, false), mirrorIndMat);
      mirrorInd.name = `${name}_MirrorIndicator`;
      mirrorGroup.add(mirrorInd);

      doorPivot.add(mirrorGroup);
      mirrors.push({ pivot: mirrorGroup, side });
    }

    bodyGroup.add(doorPivot);
    doors.push({
      pivot: doorPivot,
      doorKey,
      hingeSide: side > 0 ? 'left' : 'right',
      openingSign: side * (hingeAtFront ? -1 : 1),
      maxAngle: isPhantom ? THREE.MathUtils.degToRad(68) : 0.9,
      handlePivot,
      windowSlider,
      windowMaxDrop,
      umbrellaGroup,
    });
  };

  if (spec.doorCount === 4) {
    const splitRatio =
      spec.id === 'rolls-royce-phantom' || spec.id === 'bmw-7-series' || spec.id === 'mercedes-s-class-julian'
        ? 0.5
        : 0.52;
    const zSplit = THREE.MathUtils.lerp(zDoorRear, zDoorFront, splitRatio);
    for (const side of [-1, 1] as const) {
      const fKey = side > 0 ? 'FL' : 'FR';
      const rKey = side > 0 ? 'RL' : 'RR';
      buildDoor(`Door_${fKey}`, fKey, side, zDoorFront, zSplit + 0.004, true, true, false, true);
      buildDoor(
        `Door_${rKey}`,
        rKey,
        side,
        zSplit - 0.004,
        zDoorRear,
        !spec.suicideRearDoors,
        false,
        true,
        false,
      );
    }
  } else {
    for (const side of [-1, 1] as const) {
      const fKey = side > 0 ? 'FL' : 'FR';
      buildDoor(`Door_${fKey}`, fKey, side, zDoorFront, zDoorRear, true, true, false, true);
    }
  }

  // =========================================================================
  // 6. ROOF PANEL, OPAQUE ROOF UNDERSIDE HEADLINER, REAR DECK & SAIL PANELS
  // =========================================================================
  const roofMat = isTwoTone
    ? mats.paintSecondary
    : isContrastBlackRoof
      ? mats.glossBlack
      : mats.paintPrimary;

  const roofGeo = createParametricSurfaceGrid(12, 14, (tx, tz) => {
    const nx = tx * 2 - 1;
    const z = THREE.MathUtils.lerp(contour.zRoofRear - (isPhantom ? 0.02 : 0), contour.zRoofFront + (isPhantom ? 0.02 : 0), tz);
    const xScale = isPhantom ? 1.018 : 1.0;
    const x = nx * contour.cantrailX(1, z) * xScale;
    const edgeDrop = isPhantom ? Math.pow(Math.max(0, (Math.abs(nx) - 0.62) / 0.38), 1.75) * 0.034 : 0;
    const headerDrop = isPhantom ? Math.pow(Math.abs(tz * 2 - 1), 3.2) * 0.016 : 0;
    const y =
      contour.cantrailY(z) +
      (1 - nx * nx) * p.roofCrown +
      Math.sin(tz * Math.PI) * p.roofCrown * 0.4 -
      edgeDrop -
      headerDrop;
    return [x, y, z];
  });
  const roofMesh = new THREE.Mesh(roofGeo, roofMat);
  roofMesh.name = `${spec.id}_Roof_Panel`;
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  bodyGroup.add(roofMesh);

  const roofUnderGeo = createParametricSurfaceGrid(
    10,
    12,
    (tx, tz) => {
      const nx = tx * 2 - 1;
      const z = THREE.MathUtils.lerp(contour.zRoofRear, contour.zRoofFront, tz);
      const x = nx * contour.cantrailX(1, z) * 0.985;
      const edgeDrop = isPhantom ? Math.pow(Math.max(0, (Math.abs(nx) - 0.62) / 0.38), 1.75) * 0.032 : 0;
      const y =
        contour.cantrailY(z) +
        (1 - nx * nx) * p.roofCrown +
        Math.sin(tz * Math.PI) * p.roofCrown * 0.4 -
        edgeDrop -
        0.022;
      return [x, y, z];
    },
    true,
  );
  const roofUnderMesh = new THREE.Mesh(roofUnderGeo, mats.carpet);
  roofUnderMesh.name = `${spec.id}_Roof_Headliner_Underside`;
  bodyGroup.add(roofUnderMesh);

  const rearDeckBridgeGeo = createParametricSurfaceGrid(4, 12, (tx, tz) => {
    const nx = tx * 2 - 1;
    const zStart = Math.max(-halfL + 0.04, contour.zRearGlassEnd - 0.015);
    const zEnd = contour.zRearGlassEnd + 0.04;
    const z = THREE.MathUtils.lerp(zStart, zEnd, tz);
    const x = nx * (contour.sideHalfWAtZ(z) * 0.88);
    const y = contour.beltYAtZ(z) + (1 - nx * nx) * 0.024 + (tz - 0.5) * 0.008;
    const zWrap = z + (1 - tz) * contour.rearWrap * Math.pow(Math.abs(nx), 2.05) * 0.4;
    return [x, y, zWrap];
  });
  const rearDeckBridge = new THREE.Mesh(rearDeckBridgeGeo, mats.paintPrimary);
  rearDeckBridge.name = `${spec.id}_Rear_Deck_Collar`;
  rearDeckBridge.castShadow = true;
  rearDeckBridge.receiveShadow = true;
  bodyGroup.add(rearDeckBridge);

  const qFrontBotZ = zDoorRear + 0.008;
  const qBackBotZ = Math.min(qFrontBotZ - 0.08, contour.zRearGlassEnd + (spec.bodyType === 'suv' ? 0.14 : isPhantom ? 0.12 : 0.18));
  const qFrontTopZ =
    spec.bodyType === 'suv' ? qFrontBotZ - 0.02 : Math.min(qFrontBotZ - 0.02, contour.zRoofRear + (isPhantom ? 0.46 : 0.34));
  const qBackTopZ = Math.min(qFrontTopZ - 0.06, contour.zRoofRear + (spec.bodyType === 'suv' ? 0.14 : isPhantom ? 0.24 : 0.12));

  for (const side of [-1, 1] as const) {
    const sailMat = isContrastBlackRoof ? mats.glossBlack : mats.paintPrimary;
    const sailGeo = createCurvedSidePanelGeometry(side, 6, 6, 0.075, (u, v) => {
      const zBot = THREE.MathUtils.lerp(contour.zRearGlassEnd - 0.02, isPhantom ? zDoorRear - 0.01 : qBackBotZ, u);
      const zTop = THREE.MathUtils.lerp(contour.zRoofRear - 0.01, isPhantom ? qFrontTopZ : qBackTopZ, u);
      const zW = THREE.MathUtils.lerp(zBot, zTop, v);

      const xRearEdgeBot = side * (contour.sideHalfWAtZ(contour.zRearGlassEnd) * 0.87);
      const xQuarterEdgeBot = contour.beltX(side, isPhantom ? zDoorRear - 0.01 : qBackBotZ);
      const xBot = THREE.MathUtils.lerp(xRearEdgeBot, xQuarterEdgeBot, u);

      const xRearEdgeTop = contour.cantrailX(side, contour.zRoofRear);
      const xQuarterEdgeTop = contour.cantrailX(side, isPhantom ? qFrontTopZ : qBackTopZ);
      const xTop = THREE.MathUtils.lerp(xRearEdgeTop, xQuarterEdgeTop, u);

      const yBot = contour.beltYAtZ(zBot) - 0.024;
      const yTop = contour.cantrailY(zTop) + (isPhantom ? -0.012 : 0.004);
      const xW = THREE.MathUtils.lerp(xBot, xTop, v);
      const yW = THREE.MathUtils.lerp(yBot, yTop, v);
      return [xW + side * Math.sin(v * Math.PI) * 0.018, yW, zW];
    });
    const sailMesh = new THREE.Mesh(sailGeo, sailMat);
    sailMesh.name = `${spec.id}_Rear_Sail_Panel_${side > 0 ? 'L' : 'R'}`;
    sailMesh.castShadow = true;
    sailMesh.receiveShadow = true;
    bodyGroup.add(sailMesh);
  }

  bodyGroup.add(glassGroup);

  // Flush Fuel Filler Door & Bumper Tow-Eye Covers
  const fuelZ = rearAxleZ - archR * 0.52;
  const fuelCap = new THREE.Mesh(new THREE.RingGeometry(0.055, 0.059, 20), mats.rubberSeal);
  fuelCap.name = `${spec.id}_Fuel_Door`;
  fuelCap.rotation.y = -Math.PI / 2;
  fuelCap.position.set(-(contour.sideHalfWAtZ(fuelZ) * 0.992), contour.beltYAtZ(fuelZ) - 0.12, fuelZ);
  bodyGroup.add(fuelCap);

  const towF = new THREE.Mesh(new THREE.RingGeometry(0.022, 0.025, 16), mats.rubberSeal);
  towF.name = `${spec.id}_Tow_Eye_Cover_F`;
  towF.position.set(-halfW * 0.44, d.groundClearance + 0.16, contour.frontSurfaceZ(-halfW * 0.44, 0.28) + 0.004);
  bodyGroup.add(towF);

  const towR = new THREE.Mesh(new THREE.RingGeometry(0.022, 0.025, 16), mats.rubberSeal);
  towR.name = `${spec.id}_Tow_Eye_Cover_R`;
  towR.rotation.y = Math.PI;
  towR.position.set(halfW * 0.46, d.groundClearance + 0.17, contour.rearSurfaceZ(halfW * 0.46, 0.28) - 0.004);
  bodyGroup.add(towR);

  if (spec.bodyType === 'suv' || spec.id === 'bmw-7-series') {
    const finShape = new THREE.Shape();
    finShape.moveTo(-0.075, 0);
    finShape.lineTo(0.065, 0);
    finShape.quadraticCurveTo(0.015, 0.025, -0.048, 0.056);
    finShape.quadraticCurveTo(-0.07, 0.036, -0.075, 0);
    const finGeo = new THREE.ExtrudeGeometry(finShape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.005,
      bevelThickness: 0.005,
    });
    finGeo.rotateY(Math.PI / 2);
    finGeo.translate(-0.007, 0, 0);

    const finZ = contour.zRoofRear + 0.16;
    const tRoof = THREE.MathUtils.clamp(
      (finZ - contour.zRoofRear) / Math.max(0.2, contour.zRoofFront - contour.zRoofRear),
      0,
      1,
    );
    const roofYAtFin =
      contour.cantrailY(finZ) + p.roofCrown + Math.sin(tRoof * Math.PI) * p.roofCrown * 0.4;
    const fin = new THREE.Mesh(finGeo, roofMat);
    fin.name = `${spec.id}_Roof_Shark_Fin`;
    fin.position.set(0, roofYAtFin - 0.004, finZ);
    bodyGroup.add(fin);
  }

  return {
    bodyGroup,
    hoodGroup,
    trunkGroup,
    doors,
    mirrors,
    wipers,
    trunkStruts,
    luggageSlots,
    contour,
  };
}
