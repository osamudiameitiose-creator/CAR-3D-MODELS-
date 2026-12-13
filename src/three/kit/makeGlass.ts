import * as THREE from 'three';
import type { VehicleMaterialBank } from '../materials';
import type { ArticulatedWiper, VehicleSpec } from '../types';
import {
  createCentroidSortedMesh,
  createParametricSurfaceGrid,
  createRoundedSectionGeo,
  type VehicleContourHelper,
} from './contour';

export interface DoorWindowBuildResult {
  windowSlider: THREE.Group;
  windowMaxDrop: number;
}

/**
 * Shared Kit helper: builds the curved door window glass inside a sliding WindowSlider group,
 * beltline chrome/black moulding, rubber scraper seal, and upper/side window frames matched 1:1 to door curvature.
 */
export function createDoorWindowAssembly(
  doorPivot: THREE.Group,
  doorName: string,
  spec: VehicleSpec,
  contour: VehicleContourHelper,
  mats: VehicleMaterialBank,
  sillTrimMat: THREE.Material,
  side: 1 | -1,
  zFrontEdge: number,
  zRearEdge: number,
  hingeZ: number,
  hingeX: number,
  doorBottomY: number,
  isRearDoor: boolean,
  isFrontDoor: boolean,
): DoorWindowBuildResult {
  const createDoorCurveBar = (yOffset: number, radius: number, mat: THREE.Material, barName: string) => {
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 6; k++) {
      const u = k / 6;
      const wz = THREE.MathUtils.lerp(zRearEdge + 0.006, zFrontEdge - 0.006, u);
      pts.push(
        new THREE.Vector3(
          contour.beltX(side, wz) - side * hingeX + side * 0.008,
          contour.beltYAtZ(wz) - doorBottomY + yOffset,
          wz - hingeZ,
        ),
      );
    }
    const bar = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, radius, 6, false), mat);
    bar.name = barName;
    return bar;
  };
  doorPivot.add(createDoorCurveBar(0.002, 0.012, sillTrimMat, `${doorName}_Belt_Moulding`));
  doorPivot.add(createDoorCurveBar(0.012, 0.009, mats.rubberSeal, `${doorName}_Belt_Seal`));

  const isPhantom = spec.id === 'rolls-royce-phantom';
  const winBotRearZ = zRearEdge + 0.008;
  const winBotFrontZ = zFrontEdge - 0.008;
  const winTopFrontZ = isFrontDoor
    ? Math.max(winBotRearZ + 0.18, Math.min(winBotFrontZ - 0.02, contour.zRoofFront + 0.04))
    : winBotFrontZ - 0.018;
  const winTopRearZ =
    isRearDoor && spec.bodyType !== 'suv'
      ? isPhantom
        ? winBotRearZ + 0.028
        : Math.min(winTopFrontZ - 0.12, Math.max(winBotRearZ + 0.08, contour.zRoofRear + 0.06))
      : winBotRearZ + 0.018;

  const evalWindowPoint = (u: number, v: number): [number, number, number] => {
    const zBot = THREE.MathUtils.lerp(winBotRearZ, winBotFrontZ, u);
    const zTop = THREE.MathUtils.lerp(winTopRearZ, winTopFrontZ, u);
    const zW = THREE.MathUtils.lerp(zBot, zTop, v);
    const xW = THREE.MathUtils.lerp(contour.beltX(side, zBot), contour.cantrailX(side, zTop), v);
    const yW = THREE.MathUtils.lerp(contour.beltYAtZ(zBot), contour.cantrailY(zTop) - (isPhantom ? 0.012 : 0.006), v);
    const glassBow = Math.sin(v * Math.PI) * 0.018 * side;
    return [xW + glassBow - side * hingeX, yW - doorBottomY, zW - hingeZ];
  };

  // Sliding glass container so WindowsDown/WindowsUp lowers glass cleanly into the door shell
  const windowSlider = new THREE.Group();
  windowSlider.name = `${doorName}_WindowSlider`;

  const winGeo = createParametricSurfaceGrid(6, 8, (tx, tz) => {
    const [wx, wy, wz] = evalWindowPoint(tz, tx);
    return [wx, wy, wz];
  });
  const winMesh = createCentroidSortedMesh(
    winGeo,
    isRearDoor ? mats.privacyGlass : mats.glass,
    `${doorName}_Glass`,
    5,
  );
  windowSlider.add(winMesh);

  const isFrameless = spec.id === 'ferrari-roma' || spec.id === 'porsche-911' || spec.id === 'aston-martin-dbx';
  const topPts: THREE.Vector3[] = [];
  for (let k = 0; k <= 6; k++) {
    const [px, py, pz] = evalWindowPoint(k / 6, 1.0);
    topPts.push(new THREE.Vector3(px, py, pz));
  }
  const topFrame = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(topPts), 8, 0.009, 6, false),
    isFrameless ? mats.rubberSeal : sillTrimMat,
  );
  topFrame.name = `${doorName}_Window_Top_Frame`;
  if (isFrameless) {
    windowSlider.add(topFrame);
  } else {
    doorPivot.add(topFrame);
  }

  doorPivot.add(windowSlider);

  if (!isFrameless) {
    for (const [idx, uEdge] of [0, 1].entries()) {
      const edgePts: THREE.Vector3[] = [];
      for (let iv = 0; iv <= 4; iv++) {
        const [px, py, pz] = evalWindowPoint(uEdge, iv / 4);
        edgePts.push(new THREE.Vector3(px, py, pz));
      }
      const edgeSeal = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edgePts), 6, 0.009, 6, false),
        mats.rubberSeal,
      );
      edgeSeal.name = `${doorName}_Window_Edge_Seal_${idx}`;
      doorPivot.add(edgeSeal);
    }
  }

  // Clamp drop safely to door belt height minus clearance so lowered glass stays concealed inside door shell
  const midZ = (winBotRearZ + winBotFrontZ) * 0.5;
  const glassHeight = Math.max(0.18, contour.cantrailY(midZ) - contour.beltYAtZ(midZ));
  const doorShellHeight = Math.max(0.24, contour.beltYAtZ(midZ) - doorBottomY);
  const windowMaxDrop = Math.min(glassHeight * 0.88, doorShellHeight - 0.06);

  return { windowSlider, windowMaxDrop };
}

export interface GlassBuildResult {
  glassGroup: THREE.Group;
  rearWindowGroup: THREE.Group;
  wipers: ArticulatedWiper[];
}

/**
 * Shared Kit: makeGlass()
 * Builds front windshield, rear window, panoramic sunroof, side quarter windows,
 * rubber window gaskets, structural A/B/C pillars, articulated sweeping wipers, 3rd brake light, and SUV roof rails.
 */
export function makeGlass(
  spec: VehicleSpec,
  contour: VehicleContourHelper,
  mats: VehicleMaterialBank,
  sillTrimMat: THREE.Material,
): GlassBuildResult {
  const glassGroup = new THREE.Group();
  glassGroup.name = `${spec.id}_Greenhouse_Glass`;

  const rearWindowGroup = new THREE.Group();
  rearWindowGroup.name = `${spec.id}_Rear_Window_Assembly`;

  const wipers: ArticulatedWiper[] = [];

  const p = spec.bodyProfile;
  const isPhantom = spec.id === 'rolls-royce-phantom';
  const isContrastBlackRoof = spec.id === 'range-rover-autobiography';
  const pillarMat = isContrastBlackRoof ? mats.glossBlack : mats.paintPrimary;

  // 1. Front Windshield sharing exact cantrail & cowl edges
  const wsGeo = createParametricSurfaceGrid(8, 12, (tx, tz) => {
    const nx = tx * 2 - 1;
    const zTop = contour.zRoofFront;
    const zBot = contour.zWindshieldBase;
    const z = THREE.MathUtils.lerp(zTop, zBot, tz);
    const xTop = nx * contour.cantrailX(1, zTop);
    const xBot = nx * contour.beltX(1, zBot);
    const x = THREE.MathUtils.lerp(xTop, xBot, tz);
    const yBase = THREE.MathUtils.lerp(contour.yRoofFront, contour.beltYAtZ(zBot) - 0.015, tz);
    const crown = (1 - nx * nx) * 0.044 + Math.sin(tz * Math.PI) * 0.022;
    const curveZ = Math.sin(tz * Math.PI) * (1 - nx * nx) * 0.028;
    return [x, yBase + crown, z + curveZ];
  });
  const wsMesh = createCentroidSortedMesh(wsGeo, mats.glass, `${spec.id}_Windshield_Glass`, 5);
  glassGroup.add(wsMesh);

  // Windshield Cowl & Header Rubber Perimeter Seals
  const cowlSealPts: THREE.Vector3[] = [];
  const headerSealPts: THREE.Vector3[] = [];
  for (let ix = 0; ix <= 10; ix++) {
    const nx = (ix / 10) * 2 - 1;
    cowlSealPts.push(
      new THREE.Vector3(
        nx * contour.beltX(1, contour.zWindshieldBase),
        contour.beltYAtZ(contour.zWindshieldBase) - 0.01 + (1 - nx * nx) * 0.04,
        contour.zWindshieldBase,
      ),
    );
    headerSealPts.push(
      new THREE.Vector3(
        nx * contour.cantrailX(1, contour.zRoofFront),
        contour.yRoofFront + (1 - nx * nx) * 0.04,
        contour.zRoofFront,
      ),
    );
  }
  const cowlSeal = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cowlSealPts), 12, 0.012, 6, false),
    mats.rubberSeal,
  );
  cowlSeal.name = `${spec.id}_Windshield_Cowl_Seal`;
  glassGroup.add(cowlSeal);

  const headerSeal = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(headerSealPts), 12, 0.011, 6, false),
    mats.rubberSeal,
  );
  headerSeal.name = `${spec.id}_Windshield_Header_Seal`;
  glassGroup.add(headerSeal);

  // Articulated Twin Windshield Wipers mounted on cowl spindle pivots tilted to windshield slope
  const wsBaseZ = contour.zWindshieldBase;
  const wsSlope = Math.atan2(
    contour.yRoofFront - (contour.beltYAtZ(wsBaseZ) - 0.015),
    wsBaseZ - contour.zRoofFront,
  );
  const wsHalfSpan = contour.beltX(1, wsBaseZ) * 0.48;

  for (const side of [-1, 1] as const) {
    const tag = side > 0 ? 'L' : 'R';
    const pivotX = side === 1 ? 0.06 : -wsHalfSpan * 0.85;
    const pivotY = contour.beltYAtZ(wsBaseZ) + 0.018;
    const pivotZ = wsBaseZ - 0.015;

    const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.02, 10), mats.darkTrim);
    spindle.name = `Wiper_Spindle_${tag}`;
    spindle.position.set(pivotX, pivotY - 0.008, pivotZ);
    glassGroup.add(spindle);

    // Tilted plane carrier matching windshield rake angle
    const rakePlane = new THREE.Group();
    rakePlane.name = `Wiper_RakePlane_${tag}`;
    rakePlane.position.set(pivotX, pivotY, pivotZ);
    rakePlane.rotation.x = -(Math.PI * 0.5 - wsSlope);

    const wiperPivot = new THREE.Group();
    wiperPivot.name = `Wiper_${tag}`;

    const armLen = Math.min(0.46, wsHalfSpan * 0.92);
    const armPts = [
      new THREE.Vector3(0, 0, 0.006),
      new THREE.Vector3(armLen * 0.55, 0.02, 0.014),
      new THREE.Vector3(armLen, 0.028, 0.006),
    ];
    const arm = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(armPts), 8, 0.0065, 6, false),
      mats.darkTrim,
    );
    arm.name = `Wiper_Arm_${tag}`;
    wiperPivot.add(arm);

    const bladePts = [
      new THREE.Vector3(armLen * 0.25, 0.024, 0.004),
      new THREE.Vector3(armLen * 0.65, 0.03, 0.008),
      new THREE.Vector3(armLen * 1.05, 0.025, 0.002),
    ];
    const blade = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bladePts), 8, 0.0055, 6, false),
      mats.rubberSeal,
    );
    blade.name = `Wiper_Blade_${tag}`;
    wiperPivot.add(blade);

    rakePlane.add(wiperPivot);
    glassGroup.add(rakePlane);
    wipers.push({ pivot: wiperPivot, side });
  }

  // 2. Rear Backlight / Fastback Glass
  const rwGeo = createParametricSurfaceGrid(8, 12, (tx, tz) => {
    const nx = tx * 2 - 1;
    const zBot = contour.zRearGlassEnd;
    const zTop = contour.zRoofRear;
    const z = THREE.MathUtils.lerp(zBot, zTop, tz);
    const xBot = nx * (contour.sideHalfWAtZ(zBot) * 0.87);
    const xTop = nx * contour.cantrailX(1, zTop);
    const x = THREE.MathUtils.lerp(xBot, xTop, tz);
    const yBase = THREE.MathUtils.lerp(contour.beltYAtZ(zBot) + 0.006, contour.yRoofRear, tz);
    const crown = (1 - nx * nx) * 0.038 + Math.sin(tz * Math.PI) * 0.018;
    return [x, yBase + crown, z];
  });
  const rwMesh = createCentroidSortedMesh(rwGeo, mats.privacyGlass, `${spec.id}_Rear_Window_Glass`, 5);
  rearWindowGroup.add(rwMesh);

  // Rear Window Perimeter Rubber Seal
  const rwBotPts: THREE.Vector3[] = [];
  const rwTopPts: THREE.Vector3[] = [];
  for (let ix = 0; ix <= 10; ix++) {
    const nx = (ix / 10) * 2 - 1;
    rwBotPts.push(
      new THREE.Vector3(
        nx * contour.sideHalfWAtZ(contour.zRearGlassEnd) * 0.87,
        contour.beltYAtZ(contour.zRearGlassEnd) + 0.006 + (1 - nx * nx) * 0.038,
        contour.zRearGlassEnd,
      ),
    );
    rwTopPts.push(
      new THREE.Vector3(
        nx * contour.cantrailX(1, contour.zRoofRear),
        contour.yRoofRear + (1 - nx * nx) * 0.038,
        contour.zRoofRear,
      ),
    );
  }
  const rwBotSeal = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rwBotPts), 12, 0.01, 6, false),
    mats.rubberSeal,
  );
  rwBotSeal.name = `${spec.id}_Rear_Window_Bottom_Seal`;
  rearWindowGroup.add(rwBotSeal);

  const rwTopSeal = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rwTopPts), 12, 0.01, 6, false),
    mats.rubberSeal,
  );
  rwTopSeal.name = `${spec.id}_Rear_Window_Top_Seal`;
  rearWindowGroup.add(rwTopSeal);

  if (spec.bodyType !== 'suv') {
    glassGroup.add(rearWindowGroup);
  }

  // High-Mount Third Brake Light cleanly integrated at rear roof header
  const thirdBrakePod = new THREE.Mesh(createRoundedSectionGeo(0.42, 0.022, 0.03, 0.008, 0.003), mats.glossBlack);
  thirdBrakePod.name = `${spec.id}_Third_Brake_Housing`;
  thirdBrakePod.position.set(0, contour.yRoofRear + 0.022, contour.zRoofRear + 0.012);
  glassGroup.add(thirdBrakePod);

  const thirdBrake = new THREE.Mesh(createRoundedSectionGeo(0.37, 0.011, 0.018, 0.004, 0.002), mats.brakeLightLed);
  thirdBrake.name = `${spec.id}_Third_Brake_LED`;
  thirdBrake.position.set(0, contour.yRoofRear + 0.021, contour.zRoofRear + 0.002);
  glassGroup.add(thirdBrake);

  // 3. Recessed Flush Panoramic Glass Sunroof + Rubber Gasket Surround (omitted on Phantom for sculpted full roof)
  const sunZStart = contour.zRoofRear + (contour.zRoofFront - contour.zRoofRear) * 0.14;
  const sunZEnd = contour.zRoofFront - (contour.zRoofFront - contour.zRoofRear) * 0.14;
  if (!isPhantom && sunZEnd - sunZStart > 0.28) {
    const sunGeo = createParametricSurfaceGrid(6, 8, (tx, tz) => {
      const nx = tx * 2 - 1;
      const z = THREE.MathUtils.lerp(sunZStart, sunZEnd, tz);
      const tRoof = THREE.MathUtils.clamp(
        (z - contour.zRoofRear) / Math.max(0.2, contour.zRoofFront - contour.zRoofRear),
        0,
        1,
      );
      const halfSpan = contour.cantrailX(1, z) * 0.74;
      const x = nx * halfSpan;
      const nxRoof = nx * (halfSpan / Math.max(0.1, contour.cantrailX(1, z)));
      const y =
        contour.cantrailY(z) +
        (1 - nxRoof * nxRoof) * p.roofCrown +
        Math.sin(tRoof * Math.PI) * p.roofCrown * 0.4 +
        0.005;
      return [x, y, z];
    });
    const sunroof = createCentroidSortedMesh(sunGeo, mats.sunroofGlass, `${spec.id}_Panoramic_Sunroof`, 5);
    glassGroup.add(sunroof);

    for (const sSide of [-1, 1] as const) {
      const sPts: THREE.Vector3[] = [];
      for (let k = 0; k <= 5; k++) {
        const z = THREE.MathUtils.lerp(sunZStart, sunZEnd, k / 5);
        const tRoof = THREE.MathUtils.clamp(
          (z - contour.zRoofRear) / Math.max(0.2, contour.zRoofFront - contour.zRoofRear),
          0,
          1,
        );
        const x = sSide * contour.cantrailX(1, z) * 0.745;
        const y =
          contour.cantrailY(z) +
          (1 - 0.745 * 0.745) * p.roofCrown +
          Math.sin(tRoof * Math.PI) * p.roofCrown * 0.4 +
          0.004;
        sPts.push(new THREE.Vector3(x, y, z));
      }
      const gasket = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sPts), 6, 0.008, 6, false),
        mats.rubberSeal,
      );
      gasket.name = `${spec.id}_Sunroof_Gasket_${sSide > 0 ? 'L' : 'R'}`;
      glassGroup.add(gasket);
    }
  }

  // 4. Side Quarter Windows (omitted on Phantom where solid thick C-pillars extend cleanly to the rear coach door)
  if (!isPhantom) {
    for (const side of [-1, 1] as const) {
      const qFrontBotZ = contour.zDoorRear + 0.008;
      const qBackBotZ = Math.min(qFrontBotZ - 0.08, contour.zRearGlassEnd + (spec.bodyType === 'suv' ? 0.14 : 0.18));
      const qFrontTopZ =
        spec.bodyType === 'suv' ? qFrontBotZ - 0.02 : Math.min(qFrontBotZ - 0.02, contour.zRoofRear + 0.34);
      const qBackTopZ = Math.min(qFrontTopZ - 0.06, contour.zRoofRear + (spec.bodyType === 'suv' ? 0.14 : 0.12));

      if (qFrontBotZ - qBackBotZ > 0.06) {
        const qGeo = createParametricSurfaceGrid(5, 6, (tx, tz) => {
          const zBot = THREE.MathUtils.lerp(qBackBotZ, qFrontBotZ, tz);
          const zTop = THREE.MathUtils.lerp(qBackTopZ, qFrontTopZ, tz);
          const zW = THREE.MathUtils.lerp(zBot, zTop, tx);
          const xW = THREE.MathUtils.lerp(contour.beltX(side, zBot), contour.cantrailX(side, zTop), tx);
          const yW = THREE.MathUtils.lerp(contour.beltYAtZ(zBot), contour.cantrailY(zTop) - 0.006, tx);
          return [xW + side * Math.sin(tx * Math.PI) * 0.015, yW, zW];
        });
        const qMesh = createCentroidSortedMesh(
          qGeo,
          mats.privacyGlass,
          `${spec.id}_Quarter_Glass_${side > 0 ? 'L' : 'R'}`,
          5,
        );
        glassGroup.add(qMesh);

        const sillPts: THREE.Vector3[] = [];
        for (let k = 0; k <= 4; k++) {
          const z = THREE.MathUtils.lerp(qBackBotZ, qFrontBotZ, k / 4);
          sillPts.push(new THREE.Vector3(contour.beltX(side, z) + side * 0.007, contour.beltYAtZ(z) + 0.003, z));
        }
        const qSill = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sillPts), 6, 0.01, 6, false),
          sillTrimMat,
        );
        qSill.name = `${spec.id}_Quarter_Sill_${side > 0 ? 'L' : 'R'}`;
        glassGroup.add(qSill);
      }
    }
  }

  // 5. Structural Curved A, B, C Pillars + Roof Cantrails + SUV Roof Rails
  const addCurvedPillar = (
    p0: THREE.Vector3,
    pMid: THREE.Vector3,
    p1: THREE.Vector3,
    radius: number,
    mat: THREE.Material,
    name: string,
  ) => {
    const curve = new THREE.CatmullRomCurve3([p0, pMid, p1]);
    const geo = new THREE.TubeGeometry(curve, 10, radius, 8, false);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.castShadow = true;
    glassGroup.add(mesh);
  };

  for (const side of [-1, 1] as const) {
    const tag = side > 0 ? 'L' : 'R';
    const railPts: THREE.Vector3[] = [];
    for (let k = 0; k <= 8; k++) {
      const z = THREE.MathUtils.lerp(contour.zRoofRear, contour.zRoofFront, k / 8);
      railPts.push(new THREE.Vector3(contour.cantrailX(side, z), contour.cantrailY(z) - (isPhantom ? 0.015 : 0.006), z));
    }
    const cantrailMesh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 10, isPhantom ? 0.024 : 0.022, 8, false),
      pillarMat,
    );
    cantrailMesh.name = `${spec.id}_Cantrail_${tag}`;
    glassGroup.add(cantrailMesh);

    const aBot = new THREE.Vector3(
      contour.beltX(side, contour.zWindshieldBase),
      contour.beltYAtZ(contour.zWindshieldBase) - 0.01,
      contour.zWindshieldBase,
    );
    const aTop = new THREE.Vector3(
      contour.cantrailX(side, contour.zRoofFront),
      contour.cantrailY(contour.zRoofFront) - (isPhantom ? 0.015 : 0.006),
      contour.zRoofFront,
    );
    const aMid = aBot.clone().lerp(aTop, 0.5).add(new THREE.Vector3(side * 0.012, 0.018, 0.016));
    addCurvedPillar(aBot, aMid, aTop, isPhantom ? 0.032 : 0.028, pillarMat, `${spec.id}_A_Pillar_${tag}`);

    if (spec.doorCount === 4) {
      const bZ = THREE.MathUtils.lerp(contour.zDoorRear, contour.zDoorFront, 0.5);
      const bBot = new THREE.Vector3(contour.beltX(side, bZ), contour.beltYAtZ(bZ) - 0.01, bZ);
      const bTop = new THREE.Vector3(
        contour.cantrailX(side, bZ - 0.02),
        contour.cantrailY(bZ - 0.02) - (isPhantom ? 0.014 : 0.008),
        bZ - 0.02,
      );
      const bMid = bBot.clone().lerp(bTop, 0.5).add(new THREE.Vector3(side * 0.015, 0.005, 0));
      addCurvedPillar(bBot, bMid, bTop, 0.032, mats.glossBlack, `${spec.id}_B_Pillar_${tag}`);
    }

    const cThick =
      isPhantom
        ? 0.064
        : spec.id === 'bmw-7-series' || spec.id === 'bentley-continental-gt'
          ? 0.044
          : 0.034;
    const cBotZ = contour.zRearGlassEnd + 0.035;
    const cBot = new THREE.Vector3(
      side * contour.sideHalfWAtZ(cBotZ) * 0.9,
      contour.beltYAtZ(cBotZ) - 0.008,
      cBotZ,
    );
    const cTop = new THREE.Vector3(
      contour.cantrailX(side, contour.zRoofRear),
      contour.cantrailY(contour.zRoofRear) - (isPhantom ? 0.015 : 0.01),
      contour.zRoofRear,
    );
    const cMid = cBot.clone().lerp(cTop, 0.5).add(new THREE.Vector3(side * 0.014, 0.014, -0.01));
    addCurvedPillar(cBot, cMid, cTop, cThick, pillarMat, `${spec.id}_C_Pillar_${tag}`);

    // Flush-stanchioned Roof Rails on SUVs (never floating!)
    if (spec.bodyType === 'suv') {
      const railMat = spec.id === 'mercedes-maybach-gls' ? mats.chrome : mats.glossBlack;
      const railCurvePts: THREE.Vector3[] = [];
      const zS = contour.zRoofRear + 0.1;
      const zE = contour.zRoofFront - 0.1;
      for (let k = 0; k <= 6; k++) {
        const rz = THREE.MathUtils.lerp(zS, zE, k / 6);
        const rx = contour.cantrailX(side, rz) * 0.88;
        const tRoof = THREE.MathUtils.clamp(
          (rz - contour.zRoofRear) / Math.max(0.2, contour.zRoofFront - contour.zRoofRear),
          0,
          1,
        );
        const roofBaseY =
          contour.cantrailY(rz) +
          (1 - 0.88 * 0.88) * p.roofCrown +
          Math.sin(tRoof * Math.PI) * p.roofCrown * 0.4;
        railCurvePts.push(new THREE.Vector3(rx, roofBaseY + 0.024, rz));
      }
      const roofRail = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railCurvePts), 10, 0.013, 8, false),
        railMat,
      );
      roofRail.name = `${spec.id}_Roof_Rail_${tag}`;
      glassGroup.add(roofRail);

      for (const [stIdx, frac] of [0.06, 0.5, 0.94].entries()) {
        const rz = THREE.MathUtils.lerp(zS, zE, frac);
        const rx = contour.cantrailX(side, rz) * 0.88;
        const tRoof = THREE.MathUtils.clamp(
          (rz - contour.zRoofRear) / Math.max(0.2, contour.zRoofFront - contour.zRoofRear),
          0,
          1,
        );
        const roofBaseY =
          contour.cantrailY(rz) +
          (1 - 0.88 * 0.88) * p.roofCrown +
          Math.sin(tRoof * Math.PI) * p.roofCrown * 0.4;
        const stanchion = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.014, 0.032, 8), railMat);
        stanchion.name = `${spec.id}_Roof_Rail_Stanchion_${tag}_${stIdx}`;
        stanchion.position.set(rx, roofBaseY + 0.01, rz);
        glassGroup.add(stanchion);
      }
    }
  }

  return { glassGroup, rearWindowGroup, wipers };
}
