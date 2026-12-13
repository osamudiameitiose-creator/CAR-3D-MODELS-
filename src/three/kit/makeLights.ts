import * as THREE from 'three';
import type { VehicleMaterialBank } from '../materials';
import type { VehicleSpec } from '../types';
import {
  bendGeoToSurface,
  createRoundedSectionGeo,
  type VehicleContourHelper,
} from './contour';

export interface LightsAndFasciaResult {
  frontFasciaGroup: THREE.Group;
  hoodDecorGroup: THREE.Group;
  rearFasciaGroup: THREE.Group;
  trunkDecorGroup: THREE.Group;
  headlightsGroup: THREE.Group;
  taillightsGroup: THREE.Group;
  headlightGlowGroups: THREE.Group[];
  taillightGlowGroups: THREE.Group[];
  highBeamGlowGroups: THREE.Group[];
  drlGlowGroups: THREE.Group[];
  mascotPivot: THREE.Group | null;
  mascotLid: THREE.Mesh | null;
  headlightEmissives: THREE.MeshStandardMaterial[];
  highBeamEmissives: THREE.MeshStandardMaterial[];
  drlEmissives: THREE.MeshStandardMaterial[];
  taillightEmissives: THREE.MeshStandardMaterial[];
  brakelightEmissives: THREE.MeshStandardMaterial[];
  reverselightEmissives: THREE.MeshStandardMaterial[];
  leftIndicatorEmissives: THREE.MeshStandardMaterial[];
  rightIndicatorEmissives: THREE.MeshStandardMaterial[];
}

function createCurvedFasciaBar(
  width: number,
  height: number,
  depth: number,
  contour: VehicleContourHelper,
  isFront: boolean,
  yCenter: number,
  yNorm: number,
  zOffset = 0,
  xSegments = 16,
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(width, height, depth, xSegments, 1, 1);
  bendGeoToSurface(geo, contour, isFront, yNorm, 0, zOffset);
  geo.translate(0, yCenter, 0);
  return geo;
}

/**
 * Shared Kit: makeLights()
 * Builds marque-accurate flush-mounted grilles, contoured headlights/DRLs/indicators,
 * sculpted hood ornaments, flush hood badges, wraparound taillights/brake/reverse/indicators,
 * rear wordmarks, curved diffusers, oval/quad exhaust tips, and pylon-attached aero wings.
 * Separates Headlights and Taillights into dedicated rig nodes with scalable Glow sub-groups for glTF.
 */
export function makeLights(
  spec: VehicleSpec,
  contour: VehicleContourHelper,
  mats: VehicleMaterialBank,
): LightsAndFasciaResult {
  const frontGroup = new THREE.Group();
  frontGroup.name = `${spec.id}_Front_Fascia`;

  const hoodDecorGroup = new THREE.Group();
  hoodDecorGroup.name = `${spec.id}_Hood_Decor`;

  const rearGroup = new THREE.Group();
  rearGroup.name = `${spec.id}_Rear_Fascia`;

  const trunkDecorGroup = new THREE.Group();
  trunkDecorGroup.name = `${spec.id}_Trunk_Decor`;

  const headlightsGroup = new THREE.Group();
  headlightsGroup.name = 'Headlights';

  const taillightsGroup = new THREE.Group();
  taillightsGroup.name = 'Taillights';

  const headlightGlowGroups: THREE.Group[] = [];
  const taillightGlowGroups: THREE.Group[] = [];
  const highBeamGlowGroups: THREE.Group[] = [];
  const drlGlowGroups: THREE.Group[] = [];
  let mascotPivot: THREE.Group | null = null;
  let mascotLid: THREE.Mesh | null = null;

  const d = spec.dimensions;
  const halfW = d.width * 0.5;
  const halfL = d.length * 0.5;
  const ground = d.groundClearance;
  const noseY = d.hoodHeightY;
  const isPhantom = spec.id === 'rolls-royce-phantom';

  // =========================================================================
  // 1. CURVED MARQUE GRILLES, LOWER INTAKES & CONTOURED FRONT SPLITTER
  // =========================================================================
  const grilleY = ground + (noseY - ground) * 0.54;

  switch (spec.grilleStyle) {
    case 'pantheon': {
      const gW = 0.7;
      const gH = (noseY - ground) * 0.78;
      const gy = grilleY + 0.04;

      const frameGeo = createRoundedSectionGeo(gW + 0.06, gH + 0.06, 0.055, 0.028, 0.008);
      bendGeoToSurface(frameGeo, contour, true, 0.54, 0, -0.004);
      const frame = new THREE.Mesh(frameGeo, mats.chrome);
      frame.name = `${spec.id}_Grille_Frame`;
      frame.position.y = gy;
      frontGroup.add(frame);

      const coreGeo = createRoundedSectionGeo(gW - 0.01, gH - 0.01, 0.052, 0.02, 0);
      bendGeoToSurface(coreGeo, contour, true, 0.54, 0, -0.001);
      const core = new THREE.Mesh(coreGeo, mats.darkTrim);
      core.name = `${spec.id}_Grille_Core`;
      core.position.y = gy;
      frontGroup.add(core);

      for (let i = -10; i <= 10; i++) {
        const sx = (i / 10) * (gW * 0.45);
        const slat = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, gH * 0.95, 8), mats.chrome);
        slat.name = `${spec.id}_Grille_Vane_${i + 10}`;
        slat.position.set(sx, gy, contour.frontSurfaceZ(sx, 0.54) + 0.024);
        frontGroup.add(slat);
      }

      const pediment = new THREE.Mesh(
        createCurvedFasciaBar(gW + 0.1, 0.042, 0.068, contour, true, gy + gH * 0.5 + 0.024, 0.86, 0.006, 14),
        mats.chrome,
      );
      pediment.name = `${spec.id}_Grille_Pediment`;
      frontGroup.add(pediment);

      const lowerChromeBlade = new THREE.Mesh(
        createCurvedFasciaBar(d.width * 0.78, 0.022, 0.048, contour, true, ground + 0.105, 0.18, 0.004, 16),
        mats.chrome,
      );
      lowerChromeBlade.name = 'Phantom_Lower_Bumper_Blade';
      frontGroup.add(lowerChromeBlade);

      // Subtle Illuminated Pantheon Grille Uplight Bar under pediment
      const grilleUplight = new THREE.Mesh(
        createCurvedFasciaBar(gW * 0.9, 0.014, 0.026, contour, true, gy + gH * 0.45, 0.78, 0.022, 12),
        mats.drlLed,
      );
      grilleUplight.name = 'Phantom_Pantheon_Uplight';
      frontGroup.add(grilleUplight);
      break;
    }

    case 'maybach-pinstripe': {
      const gW = 0.88;
      const gH = (noseY - ground) * 0.52;
      const gy = grilleY + 0.045;

      const frameGeo = createRoundedSectionGeo(gW + 0.06, gH + 0.06, 0.05, 0.12, 0.008);
      bendGeoToSurface(frameGeo, contour, true, 0.58, 0, -0.004);
      const frame = new THREE.Mesh(frameGeo, mats.chrome);
      frame.position.y = gy;
      frontGroup.add(frame);

      const innerGeo = createRoundedSectionGeo(gW, gH, 0.048, 0.1, 0);
      bendGeoToSurface(innerGeo, contour, true, 0.58, 0, 0.001);
      const inner = new THREE.Mesh(innerGeo, mats.glossBlack);
      inner.position.y = gy;
      frontGroup.add(inner);

      for (let i = -11; i <= 11; i++) {
        const sx = (i / 11) * (gW * 0.45);
        const slat = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, gH * 0.88, 6), mats.chrome);
        slat.position.set(sx, gy, contour.frontSurfaceZ(sx, 0.58) + 0.022);
        frontGroup.add(slat);
      }

      const lowerApron = new THREE.Mesh(
        createCurvedFasciaBar(d.width * 0.8, 0.13, 0.04, contour, true, ground + 0.13, 0.22, -0.005, 16),
        mats.chrome,
      );
      frontGroup.add(lowerApron);
      break;
    }

    case 'bmw-kidney': {
      const kW = 0.34;
      const kH = (noseY - ground) * 0.56;
      const gy = grilleY + 0.015;
      for (const side of [-1, 1] as const) {
        const kx = side * (kW * 0.56);

        const frameGeo = createRoundedSectionGeo(kW + 0.04, kH + 0.04, 0.045, 0.08, 0.007);
        bendGeoToSurface(frameGeo, contour, true, 0.54, kx, -0.005);
        const frame = new THREE.Mesh(frameGeo, mats.chrome);
        frame.position.set(kx, gy, 0);
        frontGroup.add(frame);

        const glowGeo = createRoundedSectionGeo(kW + 0.018, kH + 0.018, 0.046, 0.07, 0.003);
        bendGeoToSurface(glowGeo, contour, true, 0.54, kx, -0.002);
        const glowRim = new THREE.Mesh(glowGeo, mats.headlightLed);
        glowRim.position.set(kx, gy, 0);
        const kGlow = new THREE.Group();
        kGlow.name = `${spec.id}_Kidney_Glow_${side > 0 ? 'L' : 'R'}`;
        kGlow.add(glowRim);
        headlightsGroup.add(kGlow);
        headlightGlowGroups.push(kGlow);

        const coreGeo = createRoundedSectionGeo(kW - 0.014, kH - 0.014, 0.05, 0.06, 0);
        bendGeoToSurface(coreGeo, contour, true, 0.54, kx, 0.002);
        const core = new THREE.Mesh(coreGeo, mats.glossBlack);
        core.position.set(kx, gy, 0);
        frontGroup.add(core);

        for (let i = -3; i <= 3; i++) {
          const sx = kx + (i / 3) * (kW * 0.36);
          const slat = new THREE.Mesh(
            createRoundedSectionGeo(0.012, kH * 0.88, 0.028, 0.004, 0.002),
            mats.glossBlack,
          );
          slat.position.set(sx, gy, contour.frontSurfaceZ(sx, 0.54) + 0.02);
          frontGroup.add(slat);
        }
      }
      break;
    }

    case 'matrix-mesh': {
      const gW = 0.94;
      const gH = (noseY - ground) * 0.54;
      const gy = grilleY - 0.01;

      const frameGeo = createRoundedSectionGeo(gW + 0.05, gH + 0.05, 0.048, 0.11, 0.007);
      bendGeoToSurface(frameGeo, contour, true, 0.5, 0, -0.004);
      const frame = new THREE.Mesh(frameGeo, mats.chrome);
      frame.position.y = gy;
      frontGroup.add(frame);

      const coreGeo = createRoundedSectionGeo(gW, gH, 0.05, 0.09, 0);
      bendGeoToSurface(coreGeo, contour, true, 0.5, 0, 0.002);
      const core = new THREE.Mesh(coreGeo, mats.darkTrim);
      core.position.y = gy;
      frontGroup.add(core);

      for (let i = -8; i <= 8; i++) {
        const bx = (i / 8) * (gW * 0.44);
        const bz = contour.frontSurfaceZ(bx, 0.5) + 0.022;
        const bar = new THREE.Mesh(createRoundedSectionGeo(0.008, gH * 0.9, 0.022, 0.003, 0.001), mats.chrome);
        bar.position.set(bx, gy, bz);
        bar.rotation.z = 0.34;
        frontGroup.add(bar);
        const bar2 = bar.clone();
        bar2.rotation.z = -0.34;
        frontGroup.add(bar2);
      }
      break;
    }

    case 'sclass-bars': {
      const gW = 0.9;
      const gH = (noseY - ground) * 0.54;
      const gy = grilleY + 0.015;

      const frameGeo = createRoundedSectionGeo(gW + 0.05, gH + 0.05, 0.048, 0.14, 0.007);
      bendGeoToSurface(frameGeo, contour, true, 0.54, 0, -0.005);
      const frame = new THREE.Mesh(frameGeo, mats.chrome);
      frame.position.y = gy;
      frontGroup.add(frame);

      const coreGeo = createRoundedSectionGeo(gW, gH, 0.05, 0.12, 0);
      bendGeoToSurface(coreGeo, contour, true, 0.54, 0, 0.002);
      const core = new THREE.Mesh(coreGeo, mats.glossBlack);
      core.position.y = gy;
      frontGroup.add(core);

      for (let i = -1; i <= 1; i++) {
        frontGroup.add(
          new THREE.Mesh(
            createCurvedFasciaBar(gW * 0.92, 0.014, 0.028, contour, true, gy + i * (gH * 0.25), 0.54, 0.022, 12),
            mats.chrome,
          ),
        );
      }
      const vSpine = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, gH * 0.92, 8), mats.chrome);
      vSpine.position.set(0, gy, contour.frontSurfaceZ(0, 0.54) + 0.024);
      frontGroup.add(vSpine);
      break;
    }

    case 'aston-vanes': {
      const gW = 1.08;
      const gH = (noseY - ground) * 0.44;
      const gy = grilleY - 0.035;

      const dbShape = new THREE.Shape();
      dbShape.moveTo(-gW * 0.5, -gH * 0.44);
      dbShape.lineTo(gW * 0.5, -gH * 0.44);
      dbShape.quadraticCurveTo(gW * 0.48, gH * 0.46, 0, gH * 0.52);
      dbShape.quadraticCurveTo(-gW * 0.48, gH * 0.46, -gW * 0.5, -gH * 0.44);

      const frameGeo = new THREE.ExtrudeGeometry(dbShape, {
        depth: 0.048,
        bevelEnabled: true,
        bevelSegments: 2,
        bevelSize: 0.014,
        bevelThickness: 0.008,
      });
      frameGeo.translate(0, 0, -0.024);
      bendGeoToSurface(frameGeo, contour, true, 0.46, 0, -0.005);
      const frame = new THREE.Mesh(frameGeo, mats.satinAlu);
      frame.position.y = gy;
      frontGroup.add(frame);

      const coreGeo = new THREE.ExtrudeGeometry(dbShape, { depth: 0.052, bevelEnabled: false });
      coreGeo.translate(0, 0, -0.026);
      bendGeoToSurface(coreGeo, contour, true, 0.46, 0, 0.002);
      const core = new THREE.Mesh(coreGeo, mats.glossBlack);
      core.position.y = gy;
      frontGroup.add(core);

      for (let i = -2; i <= 2; i++) {
        const wScale = 0.94 - Math.max(0, i) * 0.08;
        frontGroup.add(
          new THREE.Mesh(
            createCurvedFasciaBar(gW * wScale, 0.012, 0.028, contour, true, gy + i * (gH * 0.16), 0.46, 0.022, 14),
            mats.satinAlu,
          ),
        );
      }
      break;
    }

    case 'roma-perforated': {
      const gW = 0.92;
      const gH = (noseY - ground) * 0.34;
      const gy = grilleY - 0.03;

      const panel = new THREE.Mesh(
        createCurvedFasciaBar(gW, gH, 0.036, contour, true, gy, 0.45, 0.002, 14),
        mats.paintPrimary,
      );
      frontGroup.add(panel);

      for (let row = -1; row <= 1; row++) {
        for (let col = -8; col <= 8; col++) {
          const hx = col * 0.048;
          const hz = contour.frontSurfaceZ(hx, 0.45) + 0.022;
          const hole = new THREE.Mesh(
            createRoundedSectionGeo(0.026, 0.016, 0.014, 0.006, 0.002),
            mats.glossBlack,
          );
          hole.position.set(hx, gy + row * 0.036, hz);
          hole.rotation.y = Math.atan2(-hx * 0.16, 0.5);
          frontGroup.add(hole);
        }
      }
      break;
    }

    case 'urus-hex': {
      const gW = d.width * 0.84;
      const gH = (noseY - ground) * 0.44;
      const gy = grilleY - 0.055;

      const intake = new THREE.Mesh(
        createCurvedFasciaBar(gW, gH, 0.045, contour, true, gy, 0.38, -0.008, 16),
        mats.glossBlack,
      );
      frontGroup.add(intake);

      const centerBar = new THREE.Mesh(
        createCurvedFasciaBar(gW * 0.92, 0.022, 0.048, contour, true, gy, 0.38, 0.012, 16),
        mats.carbon,
      );
      frontGroup.add(centerBar);

      for (const side of [-1, 1] as const) {
        const yx = side * (gW * 0.31);
        const yBlade = new THREE.Mesh(
          createRoundedSectionGeo(0.32, 0.026, 0.055, 0.008, 0.003),
          mats.paintPrimary,
        );
        yBlade.position.set(yx, gy, contour.frontSurfaceZ(yx, 0.38) + 0.012);
        yBlade.rotation.z = side * 0.42;
        yBlade.rotation.y = side * -0.22;
        frontGroup.add(yBlade);
      }
      break;
    }

    case 'porsche-intake': {
      const gW = d.width * 0.8;
      const intakeY = ground + 0.15;

      frontGroup.add(
        new THREE.Mesh(createCurvedFasciaBar(gW, 0.15, 0.045, contour, true, intakeY, 0.25, -0.01, 16), mats.glossBlack),
      );
      for (let i = -1; i <= 1; i++) {
        frontGroup.add(
          new THREE.Mesh(
            createCurvedFasciaBar(gW * 0.95, 0.012, 0.032, contour, true, intakeY + i * 0.038, 0.25, 0.008, 16),
            mats.darkTrim,
          ),
        );
      }
      for (const sx of [-gW * 0.22, gW * 0.22]) {
        const div = new THREE.Mesh(
          createRoundedSectionGeo(0.045, 0.155, 0.048, 0.01, 0.004),
          mats.paintPrimary,
        );
        div.position.set(sx, intakeY, contour.frontSurfaceZ(sx, 0.25) + 0.004);
        frontGroup.add(div);
      }
      break;
    }

    case 'range-atlas':
    default: {
      const gW = 0.98;
      const gH = (noseY - ground) * 0.34;
      const gy = grilleY + 0.065;

      const frameGeo = createRoundedSectionGeo(gW + 0.035, gH + 0.035, 0.04, 0.05, 0.006);
      bendGeoToSurface(frameGeo, contour, true, 0.65, 0, -0.004);
      const frame = new THREE.Mesh(frameGeo, mats.satinAlu);
      frame.position.y = gy;
      frontGroup.add(frame);

      const coreGeo = createRoundedSectionGeo(gW, gH, 0.042, 0.04, 0);
      bendGeoToSurface(coreGeo, contour, true, 0.65, 0, 0.002);
      const core = new THREE.Mesh(coreGeo, mats.darkTrim);
      core.position.y = gy;
      frontGroup.add(core);

      for (let i = -1; i <= 1; i++) {
        frontGroup.add(
          new THREE.Mesh(
            createCurvedFasciaBar(gW * 0.95, 0.014, 0.025, contour, true, gy + i * (gH * 0.28), 0.65, 0.018, 12),
            mats.satinAlu,
          ),
        );
      }
      frontGroup.add(
        new THREE.Mesh(
          createCurvedFasciaBar(d.width * 0.78, 0.095, 0.038, contour, true, ground + 0.16, 0.22, -0.006, 16),
          mats.glossBlack,
        ),
      );
      break;
    }
  }

  const splitterMat = spec.bodyType === 'sports' || spec.id === 'lamborghini-urus' ? mats.carbon : mats.glossBlack;
  const splitter = new THREE.Mesh(
    createCurvedFasciaBar(d.width * 0.92, 0.034, 0.11, contour, true, ground + 0.032, 0.1, -0.018, 18),
    splitterMat,
  );
  splitter.name = `${spec.id}_Front_Splitter`;
  frontGroup.add(splitter);

  // =========================================================================
  // 2. CONTOURED WRAPAROUND 3D HEADLIGHTS & DRL TUBE SIGNATURES
  // =========================================================================
  const hlY = ground + (noseY - ground) * (spec.headlightStyle === 'porsche-oval' ? 0.74 : isPhantom ? 0.72 : 0.68);
  const hlX = halfW * (isPhantom ? 0.67 : 0.68);

  for (const side of [-1, 1] as const) {
    const tag = side > 0 ? 'L' : 'R';
    const xCenter = side * hlX;
    const zCenter = isPhantom ? contour.frontSurfaceZ(xCenter, 0.72) - 0.026 : contour.frontSurfaceZ(xCenter, 0.68) - 0.022;
    const cornerYaw = Math.atan2(xCenter * contour.frontWrap * 2.1, halfW * halfW) * 1.15;
    const indMat = side > 0 ? mats.indicatorLeftLed : mats.indicatorRightLed;

    const hlGroup = new THREE.Group();
    hlGroup.name = `${spec.id}_Headlight_${tag}`;
    hlGroup.position.set(xCenter, hlY, zCenter);
    hlGroup.rotation.y = cornerYaw;

    const hlGlow = new THREE.Group();
    hlGlow.name = `Headlight_Glow_${tag}`;
    hlGroup.add(hlGlow);
    headlightGlowGroups.push(hlGlow);

    const hbGlow = new THREE.Group();
    hbGlow.name = `HighBeam_Glow_${tag}`;
    hlGroup.add(hbGlow);
    highBeamGlowGroups.push(hbGlow);

    const drlGlow = new THREE.Group();
    drlGlow.name = `DRL_Glow_${tag}`;
    hlGroup.add(drlGlow);
    drlGlowGroups.push(drlGlow);

    if (spec.headlightStyle === 'quad-crystal') {
      for (let idx = 0; idx < 2; idx++) {
        const r = idx === 0 ? 0.094 : 0.066;
        const ox = idx === 0 ? 0 : -side * 0.168;
        const oy = idx === 0 ? 0 : -0.014;
        const oz = idx === 0 ? 0 : 0.016;
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.78, 0.075, 28), mats.glossBlack);
        bowl.rotation.x = Math.PI / 2;
        bowl.position.set(ox, oy, oz);
        hlGroup.add(bowl);

        const opticBezel = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.42, r * 0.42, 0.02, 16), mats.satinAlu);
        opticBezel.rotation.x = Math.PI / 2;
        opticBezel.position.set(ox, oy, oz + 0.01);
        hlGroup.add(opticBezel);

        const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.88, 0.0085, 10, 32), mats.drlLed);
        ring.position.set(ox, oy, oz + 0.034);
        drlGlow.add(ring);

        const proj = new THREE.Mesh(
          new THREE.SphereGeometry(r * 0.44, 16, 12),
          idx === 0 ? mats.headlightLed : mats.highBeamLed,
        );
        proj.position.set(ox, oy, oz + 0.02);
        (idx === 0 ? hlGlow : hbGlow).add(proj);
      }
      const cornerAmber = new THREE.Mesh(createRoundedSectionGeo(0.056, 0.012, 0.016, 0.004, 0.002), indMat);
      cornerAmber.position.set(side * 0.088, -0.068, 0.026);
      hlGroup.add(cornerAmber);
    } else if (spec.headlightStyle === 'porsche-oval') {
      const hGeo = new THREE.CylinderGeometry(0.105, 0.115, 0.09, 28);
      hGeo.rotateX(Math.PI / 2);
      hGeo.scale(0.86, 1.0, 1.2);
      const housing = new THREE.Mesh(hGeo, mats.glossBlack);
      hlGroup.rotation.x = -0.38;
      hlGroup.add(housing);

      const cRingGeo = new THREE.TorusGeometry(0.096, 0.007, 10, 28);
      cRingGeo.scale(0.86, 1.0, 1.0);
      const chromeRing = new THREE.Mesh(cRingGeo, mats.chrome);
      chromeRing.position.z = 0.04;
      hlGroup.add(chromeRing);

      const mainProj = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), mats.headlightLed);
      mainProj.position.z = 0.026;
      hlGlow.add(mainProj);

      const hbCore = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), mats.highBeamLed);
      hbCore.position.set(0, 0, 0.04);
      hbGlow.add(hbCore);

      for (const [dx, dy] of [
        [-0.046, 0.042],
        [0.046, 0.042],
        [-0.046, -0.042],
        [0.046, -0.042],
      ]) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), mats.drlLed);
        dot.position.set(dx, dy, 0.044);
        drlGlow.add(dot);
      }

      const barX = side * (halfW * 0.65);
      const barY = ground + 0.25;
      const barZ = contour.frontSurfaceZ(barX, 0.3) + 0.006;
      const bumperPod = new THREE.Group();
      bumperPod.name = `${spec.id}_Headlight_Bumper_Glow_${tag}`;
      bumperPod.position.set(barX, barY, barZ);
      const bumperBar = new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(-side * 0.12, 0, contour.frontSurfaceZ(barX - side * 0.12, 0.3) + 0.006 - barZ),
            new THREE.Vector3(side * 0.12, 0, contour.frontSurfaceZ(barX + side * 0.12, 0.3) + 0.006 - barZ),
          ]),
          8,
          0.008,
          6,
          false,
        ),
        mats.drlLed,
      );
      bumperPod.add(bumperBar);
      headlightsGroup.add(bumperPod);
      drlGlowGroups.push(bumperPod);

      const bumperAmber = new THREE.Mesh(createRoundedSectionGeo(0.11, 0.011, 0.014, 0.004, 0.002), indMat);
      bumperAmber.position.set(barX, ground + 0.232, contour.frontSurfaceZ(barX, 0.3) + 0.008);
      bumperAmber.rotation.y = cornerYaw;
      headlightsGroup.add(bumperAmber);
    } else if (spec.headlightStyle === 'bmw-split') {
      const browBacking = new THREE.Mesh(createRoundedSectionGeo(0.32, 0.026, 0.036, 0.01, 0.003), mats.glossBlack);
      browBacking.position.set(0, 0.075, 0.004);
      hlGroup.add(browBacking);

      const browCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-side * 0.15, 0.075, 0.012),
        new THREE.Vector3(0, 0.082, 0.028),
        new THREE.Vector3(side * 0.16, 0.075, -0.015),
      ]);
      drlGlow.add(new THREE.Mesh(new THREE.TubeGeometry(browCurve, 12, 0.012, 8, false), mats.drlLed));

      const amberStrip = new THREE.Mesh(createRoundedSectionGeo(0.11, 0.011, 0.016, 0.004, 0.002), indMat);
      amberStrip.position.set(side * 0.075, 0.056, 0.018);
      hlGroup.add(amberStrip);

      const lowerGeo = createRoundedSectionGeo(0.26, 0.085, 0.07, 0.025, 0.006);
      const lowerPod = new THREE.Mesh(lowerGeo, mats.glossBlack);
      lowerPod.position.set(0, -0.048, -0.008);
      hlGroup.add(lowerPod);

      const lowProj = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), mats.headlightLed);
      lowProj.position.set(side * 0.055, -0.048, 0.028);
      hlGlow.add(lowProj);

      const hiProj = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 10), mats.highBeamLed);
      hiProj.position.set(-side * 0.055, -0.048, 0.028);
      hbGlow.add(hiProj);
    } else if (spec.headlightStyle === 'urus-y-blade') {
      const hGeo = createRoundedSectionGeo(0.32, 0.095, 0.08, 0.02, 0.006);
      hlGroup.add(new THREE.Mesh(hGeo, mats.glossBlack));

      const yStem = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.14, 0, 0.042),
        new THREE.Vector3(-side * 0.02, 0, 0.042),
      ]);
      const yTop = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-side * 0.02, 0, 0.042),
        new THREE.Vector3(-side * 0.14, 0.034, 0.042),
      ]);
      const yBot = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-side * 0.02, 0, 0.042),
        new THREE.Vector3(-side * 0.14, -0.034, 0.042),
      ]);
      for (const c of [yStem, yTop, yBot]) {
        drlGlow.add(new THREE.Mesh(new THREE.TubeGeometry(c, 8, 0.008, 6, false), mats.drlLed));
      }

      const lowProj = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), mats.headlightLed);
      lowProj.position.set(side * 0.04, 0.015, 0.036);
      hlGlow.add(lowProj);

      const hiProj = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), mats.highBeamLed);
      hiProj.position.set(-side * 0.06, 0.015, 0.036);
      hbGlow.add(hiProj);

      const cornerAmber = new THREE.Mesh(createRoundedSectionGeo(0.068, 0.012, 0.014, 0.004, 0.002), indMat);
      cornerAmber.position.set(side * 0.095, -0.032, 0.04);
      hlGroup.add(cornerAmber);

      const lens = new THREE.Mesh(createRoundedSectionGeo(0.33, 0.102, 0.01, 0.02, 0), mats.headlightLens);
      lens.position.z = 0.048;
      lens.renderOrder = 6;
      hlGroup.add(lens);
    } else if (spec.headlightStyle === 'aston-oval-sculpt') {
      const hGeo = new THREE.CylinderGeometry(0.084, 0.094, 0.078, 24);
      hGeo.rotateX(Math.PI / 2);
      hGeo.scale(1.85, 0.72, 1.0);
      hlGroup.add(new THREE.Mesh(hGeo, mats.glossBlack));

      const drlHook = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-side * 0.135, 0.02, 0.042),
        new THREE.Vector3(0, -0.046, 0.044),
        new THREE.Vector3(side * 0.135, -0.012, 0.036),
      ]);
      drlGlow.add(new THREE.Mesh(new THREE.TubeGeometry(drlHook, 14, 0.008, 8, false), mats.drlLed));

      const cornerAmber = new THREE.Mesh(createRoundedSectionGeo(0.064, 0.011, 0.014, 0.004, 0.002), indMat);
      cornerAmber.position.set(side * 0.082, 0.028, 0.038);
      hlGroup.add(cornerAmber);

      const proj = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 10), mats.headlightLed);
      proj.position.set(side * 0.03, 0, 0.028);
      hlGlow.add(proj);

      const hiProj = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), mats.highBeamLed);
      hiProj.position.set(-side * 0.05, 0, 0.028);
      hbGlow.add(hiProj);
    } else {
      const w = isPhantom ? 0.34 : spec.headlightStyle === 'rectangular-laser' ? 0.3 : 0.32;
      const h = isPhantom
        ? 0.066
        : spec.headlightStyle === 'roma-slash' || spec.headlightStyle === 'slim-digital'
          ? 0.078
          : 0.118;

      const podGeo = createRoundedSectionGeo(w, h, isPhantom ? 0.068 : 0.075, isPhantom ? 0.012 : 0.028, 0.005);
      hlGroup.add(new THREE.Mesh(podGeo, mats.glossBlack));

      if (isPhantom) {
        const chromeTrim = new THREE.Mesh(
          createRoundedSectionGeo(w + 0.016, h + 0.014, 0.022, 0.014, 0.003),
          mats.chrome,
        );
        chromeTrim.position.z = 0.012;
        hlGroup.add(chromeTrim);
      }

      // Outer projector = Low Beam, Inner projector = High Beam laser optic
      const outerX = side * (w * 0.21);
      const innerX = -side * (w * 0.19);
      for (const [isHigh, px] of [
        [false, outerX],
        [true, innerX],
      ] as const) {
        const opticBowl = new THREE.Mesh(new THREE.SphereGeometry(h * 0.24, 10, 8), mats.satinAlu);
        opticBowl.position.set(px, 0.002, 0.022);
        hlGroup.add(opticBowl);

        const cube = new THREE.Mesh(
          new THREE.SphereGeometry(h * (isHigh ? 0.24 : 0.26), 12, 10),
          isHigh ? mats.highBeamLed : mats.headlightLed,
        );
        cube.position.set(px, 0.002, 0.03);
        (isHigh ? hbGlow : hlGlow).add(cube);
      }

      const drlY = spec.headlightStyle === 'roma-slash' ? 0 : h * 0.34;
      const drlCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-w * 0.45, drlY, 0.036),
        new THREE.Vector3(0, drlY + (isPhantom ? 0.003 : 0.008), 0.04),
        new THREE.Vector3(w * 0.45, drlY - (isPhantom ? 0.002 : 0.006), 0.034),
      ]);
      drlGlow.add(new THREE.Mesh(new THREE.TubeGeometry(drlCurve, 10, isPhantom ? 0.0065 : 0.008, 6, false), mats.drlLed));

      const amber = new THREE.Mesh(createRoundedSectionGeo(0.062, 0.01, 0.014, 0.004, 0.002), indMat);
      amber.position.set(side * (w * 0.32), -h * 0.3, 0.035);
      hlGroup.add(amber);

      const clearCover = new THREE.Mesh(
        createRoundedSectionGeo(w + 0.008, h + 0.008, 0.01, isPhantom ? 0.012 : 0.028, 0),
        mats.headlightLens,
      );
      clearCover.position.z = isPhantom ? 0.04 : 0.046;
      clearCover.renderOrder = 6;
      hlGroup.add(clearCover);
    }

    headlightsGroup.add(hlGroup);
  }

  // =========================================================================
  // 3. FLUSH HOOD ORNAMENTS (RETRACTABLE PHANTOM MASCOT), FRONT BADGE & PLATE
  // =========================================================================
  const ornamentZ = isPhantom ? contour.frontSurfaceZ(0, 0.92) - 0.05 : contour.frontSurfaceZ(0, 0.92) - 0.045;
  const ornamentHoodY = contour.hoodSurfaceY(0, ornamentZ);
  const zHoodFrontCut = halfL - (spec.hasHoodOrnament && spec.hasHoodOrnament !== 'none' ? 0.17 : 0.13);

  if (spec.hasHoodOrnament === 'ecstasy') {
    const pocket = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.012, 20), mats.wheelWellMat);
    pocket.name = 'Phantom_Mascot_Housing';
    pocket.position.set(0, ornamentHoodY + 0.001, ornamentZ);
    frontGroup.add(pocket);

    mascotLid = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.004, 20), mats.chrome);
    mascotLid.name = 'Phantom_Mascot_Lid';
    mascotLid.position.set(0, ornamentHoodY + 0.004, ornamentZ);
    mascotLid.scale.set(0.001, 1, 0.001);
    frontGroup.add(mascotLid);

    mascotPivot = new THREE.Group();
    mascotPivot.name = 'Phantom_Mascot_Pivot';
    mascotPivot.position.set(0, ornamentHoodY, ornamentZ);

    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.026, 16), mats.chrome);
    pedestal.name = `${spec.id}_Spirit_Of_Ecstasy_Base`;
    pedestal.position.set(0, 0.006, 0);
    mascotPivot.add(pedestal);

    const torso = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.084, 14), mats.chrome);
    torso.name = `${spec.id}_Spirit_Of_Ecstasy_Figure`;
    torso.position.set(0, 0.056, 0.006);
    torso.rotation.x = 0.28;
    mascotPivot.add(torso);

    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.quadraticCurveTo(0.026, 0.02, 0.054, 0.026);
    wingShape.quadraticCurveTo(0.034, 0.004, 0.005, -0.012);
    wingShape.closePath();

    for (const s of [-1, 1] as const) {
      const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
        depth: 0.004,
        bevelEnabled: true,
        bevelSegments: 2,
        bevelSize: 0.0015,
        bevelThickness: 0.0015,
      });
      wingGeo.translate(0, 0, -0.002);
      if (s < 0) {
        wingGeo.scale(-1, 1, 1);
      }
      const wing = new THREE.Mesh(wingGeo, mats.chrome);
      wing.name = `${spec.id}_Spirit_Of_Ecstasy_Wing_${s > 0 ? 'L' : 'R'}`;
      wing.position.set(s * 0.006, 0.072, -0.008);
      wing.rotation.y = s * -0.52;
      wing.rotation.z = s * 0.22;
      mascotPivot.add(wing);
    }
    frontGroup.add(mascotPivot);
  } else if (spec.hasHoodOrnament === 'star') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.021, 0.022, 16), mats.chrome);
    base.name = `${spec.id}_Hood_Star_Base`;
    base.position.set(0, ornamentHoodY + 0.006, ornamentZ);
    frontGroup.add(base);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.004, 8, 24), mats.chrome);
    ring.name = `${spec.id}_Hood_Star_Ring`;
    ring.position.set(0, ornamentHoodY + 0.048, ornamentZ);
    frontGroup.add(ring);

    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      const spoke = new THREE.Mesh(createRoundedSectionGeo(0.0045, 0.03, 0.0045, 0.0018, 0.001), mats.chrome);
      spoke.position.set(Math.sin(a) * 0.014, ornamentHoodY + 0.048 + Math.cos(a) * 0.014, ornamentZ);
      spoke.rotation.z = -a;
      frontGroup.add(spoke);
    }
  }

  const frontBadgeSize = spec.id === 'rolls-royce-phantom' ? 0.054 : 0.07;
  const fBadgeX = spec.id === 'range-rover-autobiography' ? halfW * 0.34 : 0;
  const fBadgeZ =
    spec.hasHoodOrnament && spec.hasHoodOrnament !== 'none'
      ? contour.frontSurfaceZ(fBadgeX, 0.92) - 0.095
      : Math.min(zHoodFrontCut - 0.06, contour.frontSurfaceZ(fBadgeX, 0.92) - (spec.bodyType === 'sports' ? 0.14 : 0.12));
  const fBadgeY = contour.hoodSurfaceY(fBadgeX, fBadgeZ) + 0.004;
  const frontBadge = new THREE.Mesh(new THREE.PlaneGeometry(frontBadgeSize, frontBadgeSize), mats.badgeMat);
  frontBadge.name = `${spec.id}_Front_Badge`;
  frontBadge.position.set(fBadgeX, fBadgeY, fBadgeZ);
  frontBadge.rotation.x = -Math.PI * 0.5 + contour.hoodPitchAt(fBadgeX, fBadgeZ) + 0.08;
  if (fBadgeZ <= zHoodFrontCut - 0.02) {
    hoodDecorGroup.add(frontBadge);
  } else {
    frontGroup.add(frontBadge);
  }

  if (spec.id === 'range-rover-autobiography') {
    const scriptZ = Math.min(zHoodFrontCut - 0.06, contour.frontSurfaceZ(0, 0.92) - 0.15);
    const scriptY = contour.hoodSurfaceY(0, scriptZ) + 0.005;
    const hoodScript = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.095), mats.wordmarkMat);
    hoodScript.name = `${spec.id}_Front_Hood_Script`;
    hoodScript.position.set(0, scriptY, scriptZ);
    hoodScript.rotation.x = -Math.PI * 0.5 + contour.hoodPitchAt(0, scriptZ) + 0.08;
    hoodDecorGroup.add(hoodScript);
  }

  if (spec.id === 'ferrari-roma') {
    for (const side of [-1, 1] as const) {
      const sz = d.wheelbase * 0.5 - 0.42;
      const shield = new THREE.Mesh(new THREE.PlaneGeometry(0.076, 0.092), mats.badgeMat);
      shield.name = `${spec.id}_Scuderia_Shield_${side > 0 ? 'L' : 'R'}`;
      shield.position.set(side * (contour.sideHalfWAtZ(sz) + 0.004), d.beltlineY - 0.14, sz);
      shield.rotation.y = side * (Math.PI / 2);
      frontGroup.add(shield);
    }
  }

  const fPlateZ = contour.frontSurfaceZ(0, 0.35);
  const frontPlateFrame = new THREE.Mesh(createRoundedSectionGeo(0.472, 0.128, 0.016, 0.012, 0.002), mats.glossBlack);
  frontPlateFrame.name = `${spec.id}_Front_Plate_Frame`;
  frontPlateFrame.position.set(0, ground + 0.18, fPlateZ + 0.012);
  frontGroup.add(frontPlateFrame);

  const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.456, 0.112), mats.plateMat);
  frontPlate.name = `${spec.id}_Front_Plate`;
  frontPlate.position.set(0, ground + 0.18, fPlateZ + 0.022);
  frontGroup.add(frontPlate);

  // =========================================================================
  // 4. CONTOURED REAR TAILLIGHTS, MARQUE WORDMARK, CURVED DIFFUSER & EXHAUSTS
  // =========================================================================
  const tlY = d.beltlineY - (spec.bodyType === 'suv' ? 0.135 : 0.115);

  if (spec.taillightStyle === 'porsche-lightbar') {
    const barW = d.width * 0.86;
    const backing = new THREE.Mesh(
      createCurvedFasciaBar(barW + 0.04, 0.062, 0.032, contour, false, tlY, 0.65, 0.01, 18),
      mats.glossBlack,
    );
    taillightsGroup.add(backing);

    const barCenterZ = contour.rearSurfaceZ(0, 0.65);
    const barGlow = new THREE.Group();
    barGlow.name = 'Taillight_Glow_Center';
    barGlow.position.set(0, tlY, barCenterZ);
    const barGeo = createCurvedFasciaBar(barW, 0.024, 0.034, contour, false, tlY, 0.65, 0.002, 18);
    barGeo.translate(0, -tlY, -barCenterZ);
    barGlow.add(new THREE.Mesh(barGeo, mats.taillightLed));
    taillightsGroup.add(barGlow);
    taillightGlowGroups.push(barGlow);

    for (const side of [-1, 1] as const) {
      const rx = side * halfW * 0.68;
      const rz = contour.rearSurfaceZ(rx, 0.65) + 0.004;
      const yaw = -Math.atan2(rx * contour.rearWrap * 2.1, halfW * halfW) * 1.15;
      const podIndMat = side > 0 ? mats.indicatorLeftLed : mats.indicatorRightLed;

      const ind = new THREE.Mesh(createRoundedSectionGeo(0.11, 0.011, 0.028, 0.004, 0.002), podIndMat);
      ind.position.set(rx, tlY - 0.018, rz);
      ind.rotation.y = yaw;
      taillightsGroup.add(ind);

      const brk = new THREE.Mesh(createRoundedSectionGeo(0.12, 0.012, 0.03, 0.004, 0.002), mats.brakeLightLed);
      brk.position.set(rx * 0.88, tlY + 0.016, contour.rearSurfaceZ(rx * 0.88, 0.65) + 0.003);
      brk.rotation.y = yaw;
      taillightsGroup.add(brk);

      const rev = new THREE.Mesh(createRoundedSectionGeo(0.068, 0.011, 0.028, 0.004, 0.002), mats.reverseLightLed);
      rev.position.set(side * halfW * 0.42, tlY - 0.018, contour.rearSurfaceZ(side * halfW * 0.42, 0.65) + 0.002);
      taillightsGroup.add(rev);
    }
  } else if (spec.taillightStyle === 'aston-ducktail-arc') {
    const arcCenterZ = contour.rearSurfaceZ(0, 0.65);
    const arcBackingPts: THREE.Vector3[] = [];
    const arcPts: THREE.Vector3[] = [];
    for (let k = 0; k <= 16; k++) {
      const nx = (k / 16) * 2 - 1;
      const ax = nx * halfW * 0.82;
      const ay = tlY + (1 - nx * nx) * 0.068 - 0.015;
      const az = contour.rearSurfaceZ(ax, 0.65) + 0.004;
      arcBackingPts.push(new THREE.Vector3(ax, ay, az + 0.006));
      arcPts.push(new THREE.Vector3(ax, ay - tlY, az - arcCenterZ));
    }
    taillightsGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arcBackingPts), 32, 0.022, 8, false), mats.glossBlack),
    );
    const arcGlow = new THREE.Group();
    arcGlow.name = 'Taillight_Glow_Center';
    arcGlow.position.set(0, tlY, arcCenterZ);
    arcGlow.add(
      new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arcPts), 32, 0.015, 8, false), mats.taillightLed),
    );
    taillightsGroup.add(arcGlow);
    taillightGlowGroups.push(arcGlow);

    for (const side of [-1, 1] as const) {
      const rx = side * halfW * 0.66;
      const rz = contour.rearSurfaceZ(rx, 0.65) + 0.004;
      const yaw = -Math.atan2(rx * contour.rearWrap * 2.1, halfW * halfW) * 1.15;
      const podIndMat = side > 0 ? mats.indicatorLeftLed : mats.indicatorRightLed;

      const brk = new THREE.Mesh(createRoundedSectionGeo(0.14, 0.014, 0.026, 0.004, 0.002), mats.brakeLightLed);
      brk.position.set(rx, tlY + 0.02, rz);
      brk.rotation.y = yaw;
      taillightsGroup.add(brk);

      const ind = new THREE.Mesh(createRoundedSectionGeo(0.1, 0.011, 0.024, 0.004, 0.002), podIndMat);
      ind.position.set(rx * 1.05, tlY - 0.01, rz);
      ind.rotation.y = yaw;
      taillightsGroup.add(ind);

      const rev = new THREE.Mesh(createRoundedSectionGeo(0.065, 0.011, 0.024, 0.004, 0.002), mats.reverseLightLed);
      rev.position.set(side * halfW * 0.44, tlY + 0.012, contour.rearSurfaceZ(side * halfW * 0.44, 0.65) + 0.002);
      taillightsGroup.add(rev);
    }
  } else {
    for (const side of [-1, 1] as const) {
      const tag = side > 0 ? 'L' : 'R';
      const tlX = side * halfW * 0.66;
      const tlZ = contour.rearSurfaceZ(tlX, 0.64) + 0.012;
      const yaw = -Math.atan2(tlX * contour.rearWrap * 2.1, halfW * halfW) * 1.15;
      const rearIndMat = side > 0 ? mats.indicatorLeftLed : mats.indicatorRightLed;

      const tlGroup = new THREE.Group();
      tlGroup.name = `${spec.id}_Taillight_${tag}`;
      tlGroup.position.set(tlX, tlY, tlZ);
      tlGroup.rotation.y = yaw;

      const tlGlow = new THREE.Group();
      tlGlow.name = `Taillight_Glow_${tag}`;
      tlGroup.add(tlGlow);
      taillightGlowGroups.push(tlGlow);

      if (spec.taillightStyle === 'vertical-hidden-blade') {
        const rx = side * (halfW * 0.8);
        const rz = contour.rearSurfaceZ(rx, 0.64) + 0.015;
        tlGroup.position.set(rx, tlY - 0.04, rz);
        const blade = new THREE.Mesh(createRoundedSectionGeo(0.072, 0.32, 0.036, 0.018, 0.004), mats.glossBlack);
        tlGroup.add(blade);
        const led = new THREE.Mesh(createRoundedSectionGeo(0.024, 0.27, 0.018, 0.008, 0.002), mats.taillightLed);
        led.position.z = -0.014;
        tlGlow.add(led);

        const brk = new THREE.Mesh(createRoundedSectionGeo(0.016, 0.11, 0.018, 0.005, 0.002), mats.brakeLightLed);
        brk.position.set(-side * 0.016, 0.05, -0.015);
        tlGroup.add(brk);

        const ind = new THREE.Mesh(createRoundedSectionGeo(0.014, 0.085, 0.018, 0.005, 0.002), rearIndMat);
        ind.position.set(side * 0.016, 0.02, -0.015);
        tlGroup.add(ind);

        const rev = new THREE.Mesh(createRoundedSectionGeo(0.018, 0.042, 0.018, 0.005, 0.002), mats.reverseLightLed);
        rev.position.set(0, -0.105, -0.015);
        tlGroup.add(rev);
      } else if (spec.taillightStyle === 'roma-quad-blade') {
        for (const offset of [-0.09, 0.09]) {
          const pocket = new THREE.Mesh(createRoundedSectionGeo(0.148, 0.044, 0.028, 0.014, 0.003), mats.glossBlack);
          pocket.position.set(side * offset, 0, 0.004);
          tlGroup.add(pocket);
          const blade = new THREE.Mesh(
            createRoundedSectionGeo(0.135, 0.022, 0.026, 0.008, 0.002),
            mats.taillightLed,
          );
          blade.position.set(side * offset, 0, -0.004);
          tlGlow.add(blade);
        }
        const brk = new THREE.Mesh(createRoundedSectionGeo(0.1, 0.012, 0.022, 0.004, 0.002), mats.brakeLightLed);
        brk.position.set(-side * 0.09, 0.012, -0.008);
        tlGroup.add(brk);

        const ind = new THREE.Mesh(createRoundedSectionGeo(0.09, 0.01, 0.022, 0.004, 0.002), rearIndMat);
        ind.position.set(side * 0.09, -0.014, -0.008);
        tlGroup.add(ind);

        const rev = new THREE.Mesh(createRoundedSectionGeo(0.05, 0.01, 0.022, 0.004, 0.002), mats.reverseLightLed);
        rev.position.set(-side * 0.09, -0.014, -0.008);
        tlGroup.add(rev);
      } else if (spec.taillightStyle === 'elliptical-ring') {
        const bezelGeo = new THREE.TorusGeometry(0.092, 0.017, 10, 32);
        bezelGeo.scale(1.75, 0.68, 1);
        tlGroup.add(new THREE.Mesh(bezelGeo, mats.chrome));

        const housingPlate = new THREE.Mesh(createRoundedSectionGeo(0.28, 0.11, 0.022, 0.04, 0.002), mats.glossBlack);
        housingPlate.position.z = 0.004;
        tlGroup.add(housingPlate);

        const ringGeo = new THREE.TorusGeometry(0.086, 0.012, 10, 32);
        ringGeo.scale(1.75, 0.68, 1);
        const ring = new THREE.Mesh(ringGeo, mats.taillightLed);
        ring.position.z = -0.01;
        tlGlow.add(ring);

        const brk = new THREE.Mesh(createRoundedSectionGeo(0.12, 0.024, 0.016, 0.008, 0.002), mats.brakeLightLed);
        brk.position.set(0, 0.014, -0.012);
        tlGroup.add(brk);

        const ind = new THREE.Mesh(createRoundedSectionGeo(0.08, 0.013, 0.016, 0.004, 0.002), rearIndMat);
        ind.position.set(side * 0.04, -0.022, -0.012);
        tlGroup.add(ind);

        const rev = new THREE.Mesh(createRoundedSectionGeo(0.055, 0.013, 0.016, 0.004, 0.002), mats.reverseLightLed);
        rev.position.set(-side * 0.045, -0.022, -0.012);
        tlGroup.add(rev);
      } else if (spec.taillightStyle === 'urus-y-bar') {
        const housing = new THREE.Mesh(createRoundedSectionGeo(0.35, 0.092, 0.04, 0.018, 0.004), mats.glossBlack);
        tlGroup.add(housing);
        const yStem = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.135, 0, -0.018),
          new THREE.Vector3(-side * 0.02, 0, -0.018),
        ]);
        const yUp = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-side * 0.02, 0, -0.018),
          new THREE.Vector3(-side * 0.135, 0.032, -0.018),
        ]);
        const yDn = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-side * 0.02, 0, -0.018),
          new THREE.Vector3(-side * 0.135, -0.032, -0.018),
        ]);
        for (const c of [yStem, yUp, yDn]) {
          tlGlow.add(new THREE.Mesh(new THREE.TubeGeometry(c, 8, 0.008, 6, false), mats.taillightLed));
        }

        const brk = new THREE.Mesh(createRoundedSectionGeo(0.11, 0.018, 0.018, 0.006, 0.002), mats.brakeLightLed);
        brk.position.set(0, 0.022, -0.016);
        tlGroup.add(brk);

        const ind = new THREE.Mesh(createRoundedSectionGeo(0.095, 0.012, 0.018, 0.004, 0.002), rearIndMat);
        ind.position.set(side * 0.06, -0.026, -0.016);
        tlGroup.add(ind);

        const rev = new THREE.Mesh(createRoundedSectionGeo(0.055, 0.012, 0.018, 0.004, 0.002), mats.reverseLightLed);
        rev.position.set(-side * 0.065, -0.026, -0.016);
        tlGroup.add(rev);
      } else if (spec.taillightStyle === 'sclass-triangular-prism') {
        const triShape = new THREE.Shape();
        triShape.moveTo(-side * 0.18, 0.048);
        triShape.lineTo(side * 0.18, 0.048);
        triShape.lineTo(side * 0.17, -0.048);
        triShape.lineTo(-side * 0.1, -0.018);
        triShape.closePath();

        const triGeo = new THREE.ExtrudeGeometry(triShape, {
          depth: 0.038,
          bevelEnabled: true,
          bevelSegments: 2,
          bevelSize: 0.004,
          bevelThickness: 0.004,
        });
        triGeo.translate(0, 0, -0.019);
        tlGroup.add(new THREE.Mesh(triGeo, mats.glossBlack));

        const triLed = new THREE.Mesh(
          new THREE.TubeGeometry(
            new THREE.CatmullRomCurve3([
              new THREE.Vector3(-side * 0.16, 0.032, -0.018),
              new THREE.Vector3(side * 0.16, 0.032, -0.018),
              new THREE.Vector3(side * 0.15, -0.034, -0.018),
              new THREE.Vector3(-side * 0.08, -0.008, -0.018),
            ]),
            12,
            0.0085,
            6,
            false,
          ),
          mats.taillightLed,
        );
        tlGlow.add(triLed);

        const brk = new THREE.Mesh(createRoundedSectionGeo(0.11, 0.016, 0.016, 0.005, 0.002), mats.brakeLightLed);
        brk.position.set(side * 0.05, 0.006, -0.018);
        tlGroup.add(brk);

        const ind = new THREE.Mesh(createRoundedSectionGeo(0.11, 0.011, 0.016, 0.004, 0.002), rearIndMat);
        ind.position.set(side * 0.04, -0.022, -0.018);
        tlGroup.add(ind);

        const rev = new THREE.Mesh(createRoundedSectionGeo(0.055, 0.011, 0.016, 0.004, 0.002), mats.reverseLightLed);
        rev.position.set(-side * 0.055, 0.004, -0.018);
        tlGroup.add(rev);
      } else if (spec.taillightStyle === 'bmw-l-blade') {
        const hGeo = createRoundedSectionGeo(0.36, 0.072, 0.04, 0.016, 0.004);
        tlGroup.add(new THREE.Mesh(hGeo, mats.glossBlack));
        const lCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-side * 0.16, 0.01, -0.02),
          new THREE.Vector3(side * 0.15, 0.01, -0.02),
          new THREE.Vector3(side * 0.16, -0.024, -0.014),
        ]);
        tlGlow.add(new THREE.Mesh(new THREE.TubeGeometry(lCurve, 12, 0.011, 8, false), mats.taillightLed));

        const brk = new THREE.Mesh(createRoundedSectionGeo(0.12, 0.015, 0.016, 0.005, 0.002), mats.brakeLightLed);
        brk.position.set(-side * 0.03, 0.018, -0.018);
        tlGroup.add(brk);

        const ind = new THREE.Mesh(createRoundedSectionGeo(0.11, 0.011, 0.016, 0.004, 0.002), rearIndMat);
        ind.position.set(side * 0.05, -0.018, -0.018);
        tlGroup.add(ind);

        const rev = new THREE.Mesh(createRoundedSectionGeo(0.065, 0.011, 0.016, 0.004, 0.002), mats.reverseLightLed);
        rev.position.set(-side * 0.08, -0.018, -0.018);
        tlGroup.add(rev);
      } else if (spec.taillightStyle === 'vertical-jewel') {
        const tlXJewel = side * halfW * 0.72;
        const tlZJewel = contour.rearSurfaceZ(tlXJewel, 0.64) + 0.012;
        tlGroup.position.set(tlXJewel, tlY - 0.01, tlZJewel);
        tlGroup.rotation.y = -Math.atan2(tlXJewel * contour.rearWrap * 2.1, halfW * halfW) * 1.15;

        const tlW = 0.165;
        const tlH = 0.235;
        const chromeBezel = new THREE.Mesh(
          createRoundedSectionGeo(tlW + 0.024, tlH + 0.024, 0.036, 0.028, 0.005),
          mats.chrome,
        );
        chromeBezel.name = `${spec.id}_Taillight_Bezel_${tag}`;
        tlGroup.add(chromeBezel);

        const housing = new THREE.Mesh(
          createRoundedSectionGeo(tlW, tlH, 0.042, 0.024, 0.003),
          mats.glossBlack,
        );
        housing.name = `${spec.id}_Taillight_Housing_${tag}`;
        housing.position.z = -0.004;
        tlGroup.add(housing);

        for (const [bIdx, bx] of [-0.046, 0.046].entries()) {
          const jewelBar = new THREE.Mesh(
            createRoundedSectionGeo(0.022, tlH * 0.78, 0.018, 0.008, 0.002),
            mats.taillightLed,
          );
          jewelBar.name = `${spec.id}_Taillight_JewelBlade_${tag}_${bIdx}`;
          jewelBar.position.set(bx, 0.004, -0.018);
          tlGlow.add(jewelBar);
        }

        const brk = new THREE.Mesh(
          createRoundedSectionGeo(0.046, tlH * 0.42, 0.018, 0.01, 0.002),
          mats.brakeLightLed,
        );
        brk.name = `${spec.id}_Taillight_Brake_${tag}`;
        brk.position.set(0, 0.036, -0.018);
        tlGroup.add(brk);

        const ind = new THREE.Mesh(
          createRoundedSectionGeo(0.048, 0.026, 0.018, 0.006, 0.002),
          rearIndMat,
        );
        ind.name = `${spec.id}_Taillight_Indicator_${tag}`;
        ind.position.set(0, -0.045, -0.018);
        tlGroup.add(ind);

        const rev = new THREE.Mesh(
          createRoundedSectionGeo(0.058, 0.02, 0.018, 0.005, 0.002),
          mats.reverseLightLed,
        );
        rev.name = `${spec.id}_Taillight_Reverse_${tag}`;
        rev.position.set(0, -0.082, -0.018);
        tlGroup.add(rev);
      } else {
        const tlW = 0.33;
        const tlH = 0.085;
        const housing = new THREE.Mesh(createRoundedSectionGeo(tlW, tlH, 0.04, 0.022, 0.004), mats.glossBlack);
        tlGroup.add(housing);
        const ledStrip = new THREE.Mesh(
          createRoundedSectionGeo(tlW * 0.88, tlH * 0.42, 0.02, 0.012, 0),
          mats.taillightLed,
        );
        ledStrip.position.z = -0.014;
        tlGlow.add(ledStrip);

        const brk = new THREE.Mesh(
          createRoundedSectionGeo(tlW * 0.42, tlH * 0.28, 0.018, 0.006, 0.002),
          mats.brakeLightLed,
        );
        brk.position.set(-side * tlW * 0.14, tlH * 0.24, -0.016);
        tlGroup.add(brk);

        const ind = new THREE.Mesh(createRoundedSectionGeo(tlW * 0.36, 0.012, 0.018, 0.004, 0.002), rearIndMat);
        ind.position.set(side * tlW * 0.2, -tlH * 0.28, -0.016);
        tlGroup.add(ind);

        const rev = new THREE.Mesh(
          createRoundedSectionGeo(tlW * 0.24, 0.012, 0.018, 0.004, 0.002),
          mats.reverseLightLed,
        );
        rev.position.set(-side * tlW * 0.24, -tlH * 0.28, -0.016);
        tlGroup.add(rev);
      }

      taillightsGroup.add(tlGroup);
    }

    if (spec.taillightStyle === 'sclass-triangular-prism') {
      rearGroup.add(
        new THREE.Mesh(
          createCurvedFasciaBar(d.width * 0.7, 0.015, 0.022, contour, false, tlY + 0.048, 0.65, -0.006, 16),
          mats.chrome,
        ),
      );
    }
  }

  const hatchHost = spec.bodyType === 'suv' ? trunkDecorGroup : rearGroup;

  const rCenterZ = contour.rearSurfaceZ(0, 0.6);
  const wordmark = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.09), mats.wordmarkMat);
  wordmark.name = `${spec.id}_Rear_Wordmark`;
  wordmark.rotation.y = Math.PI;
  wordmark.position.set(0, tlY - 0.052, rCenterZ - 0.008);
  hatchHost.add(wordmark);

  const modelX = -halfW * 0.48;
  const modelZ = contour.rearSurfaceZ(modelX, 0.56) - 0.01;
  const modelBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.058), mats.modelLetteringMat);
  modelBadge.name = `${spec.id}_Rear_Model_Badge`;
  modelBadge.rotation.y = Math.PI + Math.atan2(-modelX * contour.rearWrap * 1.4, halfW * halfW);
  modelBadge.position.set(modelX, tlY - 0.115, modelZ);
  (spec.bodyType === 'suv' && Math.abs(modelX) > halfW * 0.45 ? rearGroup : hatchHost).add(modelBadge);

  const diffMat = spec.bodyType === 'sports' || spec.id === 'lamborghini-urus' ? mats.carbon : mats.glossBlack;
  const diffuser = new THREE.Mesh(
    createCurvedFasciaBar(d.width * 0.86, 0.14, 0.1, contour, false, ground + 0.088, 0.16, 0.032, 18),
    diffMat,
  );
  diffuser.name = `${spec.id}_Rear_Diffuser`;
  rearGroup.add(diffuser);

  for (let i = -2; i <= 2; i++) {
    const fx = i * 0.16;
    const fin = new THREE.Mesh(createRoundedSectionGeo(0.018, 0.115, 0.1, 0.006, 0.002), diffMat);
    fin.position.set(fx, ground + 0.08, contour.rearSurfaceZ(fx, 0.16) + 0.02);
    rearGroup.add(fin);
  }

  for (const side of [-1, 1] as const) {
    const rx = side * (halfW * 0.72);
    const reflector = new THREE.Mesh(
      createRoundedSectionGeo(0.17, 0.016, 0.018, 0.006, 0.002),
      mats.taillightLed,
    );
    reflector.position.set(rx, ground + 0.19, contour.rearSurfaceZ(rx, 0.28) + 0.005);
    reflector.rotation.y = -Math.atan2(rx * contour.rearWrap * 2.1, halfW * halfW);
    rearGroup.add(reflector);
  }

  const exTipMat = spec.id === 'lamborghini-urus' ? mats.glossBlack : mats.chrome;
  const isOvalTip = spec.id === 'bentley-continental-gt' || spec.id === 'porsche-911';
  const exPositions = isOvalTip
    ? [-halfW * 0.56, halfW * 0.56]
    : [-halfW * 0.64, -halfW * 0.52, halfW * 0.52, halfW * 0.64];

  for (const [idx, ex] of exPositions.entries()) {
    const tipR = isOvalTip ? 0.055 : 0.038;
    const ez = contour.rearSurfaceZ(ex, 0.16) + 0.008;
    const tipGeo = new THREE.CylinderGeometry(tipR, tipR, 0.085, 20);
    tipGeo.rotateX(Math.PI / 2);
    if (isOvalTip) tipGeo.scale(1.45, 0.75, 1);
    const tip = new THREE.Mesh(tipGeo, exTipMat);
    tip.name = `${spec.id}_Exhaust_Tip_${idx}`;
    tip.position.set(ex, ground + 0.085, ez);
    rearGroup.add(tip);

    const holeGeo = new THREE.CylinderGeometry(tipR * 0.78, tipR * 0.78, 0.09, 16);
    holeGeo.rotateX(Math.PI / 2);
    if (isOvalTip) holeGeo.scale(1.45, 0.75, 1);
    const innerHole = new THREE.Mesh(holeGeo, mats.exhaustInner);
    innerHole.position.set(ex, ground + 0.085, ez - 0.002);
    rearGroup.add(innerHole);
  }

  const rearBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.074, 0.074), mats.badgeMat);
  rearBadge.name = `${spec.id}_Rear_Badge`;
  rearBadge.rotation.y = Math.PI;
  rearBadge.position.set(0, tlY + 0.025, rCenterZ - 0.01);
  hatchHost.add(rearBadge);

  const rPlateZ = contour.rearSurfaceZ(0, 0.42);
  const rearPlateFrame = new THREE.Mesh(createRoundedSectionGeo(0.472, 0.128, 0.016, 0.012, 0.002), mats.glossBlack);
  rearPlateFrame.name = `${spec.id}_Rear_Plate_Frame`;
  rearPlateFrame.position.set(0, tlY - 0.18, rPlateZ - 0.006);
  hatchHost.add(rearPlateFrame);

  const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.456, 0.112), mats.plateMat);
  rearPlate.name = `${spec.id}_Rear_Plate`;
  rearPlate.rotation.y = Math.PI;
  rearPlate.position.set(0, tlY - 0.18, rPlateZ - 0.016);
  hatchHost.add(rearPlate);

  // =========================================================================
  // 5. PYLON-MOUNTED / ROOF-INTEGRATED REAR SPOILERS (ZERO FLOATING WINGS!)
  // =========================================================================
  if (spec.id === 'porsche-911') {
    const wingW = d.width * 0.7;
    const wingZ = contour.rearSurfaceZ(0, 0.72) + 0.25;
    const deckY = contour.rearDeckSurfaceY(0, wingZ);
    const wingY = deckY + 0.056;
    const wing = new THREE.Mesh(createRoundedSectionGeo(wingW, 0.02, 0.145, 0.01, 0.004), diffMat);
    wing.name = `${spec.id}_Rear_Spoiler_Blade`;
    wing.position.set(0, wingY, wingZ);
    wing.rotation.x = 0.14;
    trunkDecorGroup.add(wing);

    // Sculpted Dual Supporting Pylons seated directly into Rear Decklid
    for (const px of [-wingW * 0.24, wingW * 0.24]) {
      const pylon = new THREE.Mesh(createRoundedSectionGeo(0.022, 0.072, 0.085, 0.008, 0.003), diffMat);
      pylon.name = `${spec.id}_Rear_Spoiler_Pylon_${px > 0 ? 'L' : 'R'}`;
      pylon.position.set(px, deckY + 0.025, wingZ + 0.01);
      trunkDecorGroup.add(pylon);
    }
  } else if (spec.id === 'aston-martin-dbx' || spec.id === 'lamborghini-urus') {
    // Integrated Roof-Edge Tailgate Wing attached cleanly to Tailgate top hinge edge
    const wingW = contour.roofWidth * 0.96;
    const wingZ = contour.zRoofRear - 0.065;
    const wingY = contour.yRoofRear + 0.018;
    const wing = new THREE.Mesh(
      createRoundedSectionGeo(wingW, 0.024, 0.18, 0.014, 0.004),
      spec.id === 'lamborghini-urus' ? mats.carbon : mats.paintPrimary,
    );
    wing.name = `${spec.id}_Roof_Tailgate_Spoiler`;
    wing.position.set(0, wingY, wingZ);
    wing.rotation.x = 0.1;
    trunkDecorGroup.add(wing);

    for (const side of [-1, 1] as const) {
      const endPlate = new THREE.Mesh(
        createRoundedSectionGeo(0.026, 0.048, 0.2, 0.01, 0.003),
        mats.glossBlack,
      );
      endPlate.name = `${spec.id}_Spoiler_Endplate_${side > 0 ? 'L' : 'R'}`;
      endPlate.position.set(side * (wingW * 0.48), wingY - 0.012, wingZ + 0.02);
      trunkDecorGroup.add(endPlate);
    }
  }

  return {
    frontFasciaGroup: frontGroup,
    hoodDecorGroup,
    rearFasciaGroup: rearGroup,
    trunkDecorGroup,
    headlightsGroup,
    taillightsGroup,
    headlightGlowGroups,
    taillightGlowGroups,
    highBeamGlowGroups,
    drlGlowGroups,
    mascotPivot,
    mascotLid,
    headlightEmissives: [mats.headlightLed],
    highBeamEmissives: [mats.highBeamLed],
    drlEmissives: [mats.drlLed],
    taillightEmissives: [mats.taillightLed],
    brakelightEmissives: [mats.brakeLightLed],
    reverselightEmissives: [mats.reverseLightLed],
    leftIndicatorEmissives: [mats.indicatorLeftLed],
    rightIndicatorEmissives: [mats.indicatorRightLed],
  };
}
