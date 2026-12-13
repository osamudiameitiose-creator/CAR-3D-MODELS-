import * as THREE from 'three';
import type { VehicleMaterialBank } from '../materials';
import type { RimStyle, VehicleSpec } from '../types';
import type { VehicleContourHelper } from './contour';

export interface WheelAssemblyResult {
  knuckleGroup: THREE.Group | null;
  spinGroup: THREE.Group;
  caliperMesh: THREE.Mesh;
}

/**
 * Shared Kit: makeWheel()
 * Builds a realistic, concave-dished alloy wheel + treaded rubber tyre + cross-drilled rotor
 * + stationary contoured brake caliper. Bottom of tyre sits flush on ground y = 0.
 * Front wheels sit inside SteerPivot_FL/FR; rear Wheel_RL/RR sit directly at axle center.
 */
export function makeWheel(
  wheelPosKey: 'FL' | 'FR' | 'RL' | 'RR',
  wheelRadius: number,
  wheelWidth: number,
  rimRatio: number,
  rimStyle: RimStyle,
  sideSign: 1 | -1,
  isFront: boolean,
  mats: VehicleMaterialBank,
): WheelAssemblyResult {
  const wheelName = `Wheel_${wheelPosKey}`;
  const knuckleGroup = isFront ? new THREE.Group() : null;
  if (knuckleGroup) {
    knuckleGroup.name = `SteerPivot_${wheelPosKey}`;
  }

  const spinGroup = new THREE.Group();
  spinGroup.name = wheelName;
  if (knuckleGroup) {
    knuckleGroup.add(spinGroup);
  }

  const rimRadius = wheelRadius * rimRatio;
  const halfW = wheelWidth / 2;

  // 1. High-resolution Lathe Tyre Profile with sidewall bulge, rim-protector bead & tread grooves
  const tyreProfile: THREE.Vector2[] = [
    new THREE.Vector2(rimRadius * 0.94, -halfW * 0.84),
    new THREE.Vector2(rimRadius * 1.038, -halfW * 0.97),
    new THREE.Vector2((rimRadius + wheelRadius) * 0.52, -halfW * 1.028),
    new THREE.Vector2(wheelRadius * 0.955, -halfW * 0.96),
    new THREE.Vector2(wheelRadius * 0.996, -halfW * 0.78),
    new THREE.Vector2(wheelRadius, -halfW * 0.55),
    new THREE.Vector2(wheelRadius * 0.992, -halfW * 0.48),
    new THREE.Vector2(wheelRadius, -halfW * 0.4),
    new THREE.Vector2(wheelRadius, -halfW * 0.14),
    new THREE.Vector2(wheelRadius * 0.992, -halfW * 0.08),
    new THREE.Vector2(wheelRadius, 0),
    new THREE.Vector2(wheelRadius * 0.992, halfW * 0.08),
    new THREE.Vector2(wheelRadius, halfW * 0.14),
    new THREE.Vector2(wheelRadius, halfW * 0.4),
    new THREE.Vector2(wheelRadius * 0.992, halfW * 0.48),
    new THREE.Vector2(wheelRadius, halfW * 0.55),
    new THREE.Vector2(wheelRadius * 0.996, halfW * 0.78),
    new THREE.Vector2(wheelRadius * 0.955, halfW * 0.96),
    new THREE.Vector2((rimRadius + wheelRadius) * 0.52, halfW * 1.028),
    new THREE.Vector2(rimRadius * 1.038, halfW * 0.97),
    new THREE.Vector2(rimRadius * 0.94, halfW * 0.84),
  ];

  const tyreGeo = new THREE.LatheGeometry(tyreProfile, 52);
  tyreGeo.rotateZ(Math.PI / 2);
  const tyreMesh = new THREE.Mesh(tyreGeo, mats.tyre);
  tyreMesh.name = `${wheelName}_Tyre`;
  tyreMesh.castShadow = true;
  tyreMesh.receiveShadow = true;
  spinGroup.add(tyreMesh);

  // Sidewall bead ring + valve stem
  const beadRingGeo = new THREE.TorusGeometry((rimRadius + wheelRadius) * 0.5, 0.005, 8, 48);
  beadRingGeo.rotateY(Math.PI / 2);
  const beadRing = new THREE.Mesh(beadRingGeo, mats.rubberSeal);
  beadRing.name = `${wheelName}_Sidewall_Bead`;
  beadRing.position.x = sideSign * (halfW * 0.99);
  spinGroup.add(beadRing);

  const valveStem = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.02, 8), mats.chrome);
  valveStem.name = `${wheelName}_Valve_Stem`;
  valveStem.rotation.z = sideSign * -0.4;
  valveStem.position.set(sideSign * (halfW * 0.78), rimRadius * 0.84, 0);
  spinGroup.add(valveStem);

  // 2. Inner Barrel + Outer Machined Rim Lip Flange
  const barrelGeo = new THREE.CylinderGeometry(rimRadius * 0.95, rimRadius * 0.95, wheelWidth * 0.86, 44, 1, true);
  barrelGeo.rotateZ(Math.PI / 2);
  const barrelMesh = new THREE.Mesh(barrelGeo, mats.darkTrim);
  barrelMesh.name = `${wheelName}_Rim_Barrel`;
  spinGroup.add(barrelMesh);

  const lipGeo = new THREE.TorusGeometry(rimRadius * 0.955, 0.013, 12, 48);
  lipGeo.rotateY(Math.PI / 2);
  const lipMesh = new THREE.Mesh(lipGeo, mats.chrome);
  lipMesh.name = `${wheelName}_Rim_Lip`;
  lipMesh.position.x = sideSign * (halfW * 0.83);
  spinGroup.add(lipMesh);

  // 3. Concave Rim Spokes & Center Hub Assembly
  const spokesGroup = new THREE.Group();
  spokesGroup.name = `${wheelName}_Spokes`;
  const faceX = sideSign * (halfW * 0.72);

  const hubGeo = new THREE.CylinderGeometry(rimRadius * 0.23, rimRadius * 0.27, wheelWidth * 0.28, 28);
  hubGeo.rotateZ(Math.PI / 2);
  const hubMesh = new THREE.Mesh(hubGeo, mats.wheelAlloy);
  hubMesh.name = `${wheelName}_Hub`;
  hubMesh.position.x = faceX - sideSign * 0.024;
  spokesGroup.add(hubMesh);

  const capRadius = rimRadius * 0.145;
  const capGeo = new THREE.CylinderGeometry(capRadius, capRadius, 0.018, 28);
  capGeo.rotateZ(Math.PI / 2);
  const capMesh = new THREE.Mesh(capGeo, mats.chrome);
  capMesh.name = `${wheelName}_CenterCap`;
  capMesh.position.x = faceX + sideSign * 0.006;
  spokesGroup.add(capMesh);

  const emblemDiscGeo = new THREE.CircleGeometry(capRadius * 0.86, 24);
  emblemDiscGeo.rotateY(sideSign > 0 ? Math.PI / 2 : -Math.PI / 2);
  const emblemDisc = new THREE.Mesh(emblemDiscGeo, mats.badgeMat);
  emblemDisc.name = `${wheelName}_CenterBadge`;
  emblemDisc.position.x = faceX + sideSign * 0.016;
  spokesGroup.add(emblemDisc);

  if (rimStyle === 'porsche-y-spoke') {
    const lockNut = new THREE.Mesh(new THREE.CylinderGeometry(capRadius * 1.15, capRadius * 1.25, 0.022, 6), mats.glossBlack);
    lockNut.name = `${wheelName}_CenterLock`;
    lockNut.rotation.z = Math.PI / 2;
    lockNut.position.x = faceX + sideSign * 0.003;
    spokesGroup.add(lockNut);
  } else {
    const lugGeo = new THREE.CylinderGeometry(0.0085, 0.0085, 0.024, 6);
    lugGeo.rotateZ(Math.PI / 2);
    const lugRingR = rimRadius * 0.195;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const lug = new THREE.Mesh(lugGeo, mats.chrome);
      lug.name = `${wheelName}_Lug_${i}`;
      lug.position.set(faceX + sideSign * 0.003, Math.sin(a) * lugRingR, Math.cos(a) * lugRingR);
      spokesGroup.add(lug);
    }
  }

  let spokeCounter = 0;
  const addSculptedSpoke = (
    angle: number,
    rStart: number,
    rEnd: number,
    wInner: number,
    wOuter: number,
    depth: number,
    dishX = 0.015,
    mat: THREE.Material = mats.wheelAlloy,
  ) => {
    const len = rEnd - rStart;
    const shape = new THREE.Shape();
    shape.moveTo(-wInner * 0.5, 0);
    shape.lineTo(wInner * 0.5, 0);
    shape.lineTo(wOuter * 0.5, len);
    shape.lineTo(-wOuter * 0.5, len);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.003,
      bevelThickness: 0.003,
    });
    geo.rotateY(Math.PI / 2);
    const pos = geo.getAttribute('position');
    for (let k = 0; k < pos.count; k++) {
      const tSpan = THREE.MathUtils.clamp(pos.getY(k) / Math.max(0.02, len), 0, 1);
      pos.setX(k, pos.getX(k) - depth * 0.5 + sideSign * (tSpan * 0.024));
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    geo.translate(0, rStart, 0);

    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = `${wheelName}_Spoke_${spokeCounter++}`;
    mesh.position.x = faceX - sideSign * dishX;
    mesh.rotation.x = -angle;
    mesh.castShadow = true;
    spokesGroup.add(mesh);
  };

  const rIn = rimRadius * 0.22;
  const rOut = rimRadius * 0.94;

  switch (rimStyle) {
    case 'maybach-monoblock': {
      const dishGeo = new THREE.CylinderGeometry(rimRadius * 0.88, rimRadius * 0.93, 0.026, 44);
      dishGeo.rotateZ(Math.PI / 2);
      const dish = new THREE.Mesh(dishGeo, mats.chrome);
      dish.name = `${wheelName}_Monoblock_Dish`;
      dish.position.x = faceX - sideSign * 0.004;
      spokesGroup.add(dish);

      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2;
        addSculptedSpoke(a, rimRadius * 0.72, rOut * 0.97, 0.016, 0.02, 0.028, 0.012, mats.darkTrim);
      }
      break;
    }

    case 'rr-dish': {
      const centerDisc = new THREE.Mesh(new THREE.CylinderGeometry(rimRadius * 0.36, rimRadius * 0.38, 0.022, 36), mats.chrome);
      centerDisc.name = `${wheelName}_RR_Disc`;
      centerDisc.rotation.z = Math.PI / 2;
      centerDisc.position.x = faceX - sideSign * 0.008;
      spokesGroup.add(centerDisc);

      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        addSculptedSpoke(a - 0.1, rimRadius * 0.3, rOut, 0.022, 0.016, 0.024, 0.016, mats.chrome);
        addSculptedSpoke(a + 0.1, rimRadius * 0.3, rOut, 0.022, 0.016, 0.024, 0.016, mats.chrome);
      }
      break;
    }

    case 'bentley-ten-spoke': {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        addSculptedSpoke(a + 0.06, rIn, rOut, 0.032, 0.02, 0.024, 0.022, mats.glossBlack);
        addSculptedSpoke(a + 0.06, rIn * 1.08, rOut * 0.98, 0.018, 0.012, 0.026, 0.015, mats.chrome);
      }
      break;
    }

    case 'porsche-y-spoke':
    case 'urus-taigete':
    case 'aston-split-spoke': {
      const arms = rimStyle === 'aston-split-spoke' ? 6 : 5;
      for (let i = 0; i < arms; i++) {
        const a = (i / arms) * Math.PI * 2;
        addSculptedSpoke(a, rIn, rimRadius * 0.45, 0.028, 0.022, 0.024, 0.018, mats.wheelAlloy);
        addSculptedSpoke(a - 0.17, rimRadius * 0.41, rOut, 0.02, 0.014, 0.022, 0.014, mats.wheelAlloy);
        addSculptedSpoke(a + 0.17, rimRadius * 0.41, rOut, 0.02, 0.014, 0.022, 0.014, mats.wheelAlloy);
        if (rimStyle === 'urus-taigete') {
          addSculptedSpoke(a - 0.17, rimRadius * 0.46, rOut * 0.98, 0.008, 0.007, 0.025, 0.01, mats.satinAlu);
          addSculptedSpoke(a + 0.17, rimRadius * 0.46, rOut * 0.98, 0.008, 0.007, 0.025, 0.01, mats.satinAlu);
        }
      }
      break;
    }

    case 'ferrari-twin-five': {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        addSculptedSpoke(a - 0.11, rIn, rOut, 0.026, 0.018, 0.024, 0.018, mats.wheelAlloy);
        addSculptedSpoke(a + 0.11, rIn, rOut, 0.026, 0.018, 0.024, 0.018, mats.wheelAlloy);
      }
      break;
    }

    case 'bmw-aero-star': {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        addSculptedSpoke(a, rIn, rOut, 0.056, 0.036, 0.02, 0.018, mats.glossBlack);
        addSculptedSpoke(a + 0.314, rIn * 1.15, rOut, 0.022, 0.015, 0.024, 0.012, mats.satinAlu);
      }
      break;
    }

    case 'amg-multispoke':
    case 'rr-autobiography':
    default: {
      const count = rimStyle === 'amg-multispoke' ? 15 : 12;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        addSculptedSpoke(a, rIn, rOut, 0.018, 0.012, 0.022, 0.016, mats.wheelAlloy);
        if (i % 2 === 0 || rimStyle === 'amg-multispoke') {
          addSculptedSpoke(a, rIn * 1.15, rOut * 0.97, 0.009, 0.007, 0.025, 0.012, mats.chrome);
        }
      }
      break;
    }
  }

  spinGroup.add(spokesGroup);

  // 4. Cross-Drilled Ventilated Brake Rotor + Inner Hat Bell
  const rotorRadius = rimRadius * 0.78;
  const rotorX = faceX - sideSign * 0.095;

  const rotorEdge = new THREE.Mesh(
    new THREE.CylinderGeometry(rotorRadius, rotorRadius, 0.024, 40),
    mats.satinAlu,
  );
  rotorEdge.name = `${wheelName}_Brake_Rotor`;
  rotorEdge.rotation.z = Math.PI / 2;
  rotorEdge.position.x = rotorX;
  spinGroup.add(rotorEdge);

  const rotorHat = new THREE.Mesh(
    new THREE.CylinderGeometry(rotorRadius * 0.42, rotorRadius * 0.46, 0.04, 24),
    mats.darkTrim,
  );
  rotorHat.name = `${wheelName}_Rotor_Hat`;
  rotorHat.rotation.z = Math.PI / 2;
  rotorHat.position.x = rotorX + sideSign * 0.01;
  spinGroup.add(rotorHat);

  const rotorFaceGeo = new THREE.CircleGeometry(rotorRadius * 0.98, 40);
  rotorFaceGeo.rotateY(sideSign > 0 ? Math.PI / 2 : -Math.PI / 2);
  const rotorFace = new THREE.Mesh(rotorFaceGeo, mats.brakeDisc);
  rotorFace.name = `${wheelName}_Rotor_Face`;
  rotorFace.position.x = rotorX + sideSign * 0.013;
  spinGroup.add(rotorFace);

  // 5. Stationary Multi-Piston Sculpted Brake Caliper
  const calShape = new THREE.Shape();
  const rInnerC = rotorRadius * 0.67;
  const rOuterC = rotorRadius * 1.05;
  calShape.absarc(0, 0, rOuterC, -0.46, 0.46, false);
  calShape.absarc(0, 0, rInnerC, 0.46, -0.46, true);
  calShape.closePath();

  const calGeo = new THREE.ExtrudeGeometry(calShape, {
    depth: 0.064,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.007,
    bevelThickness: 0.007,
  });
  calGeo.rotateY(Math.PI / 2);
  calGeo.translate(-0.032, 0, 0);

  const caliperMesh = new THREE.Mesh(calGeo, mats.brakeCaliper);
  caliperMesh.position.x = rotorX + sideSign * 0.004;
  caliperMesh.rotation.x = isFront ? 0.42 : -0.42;
  caliperMesh.name = `${wheelName}_BrakeCaliper`;
  if (knuckleGroup) {
    knuckleGroup.add(caliperMesh);
  }

  return { knuckleGroup, spinGroup, caliperMesh };
}

/**
 * Shared Kit helper: builds enclosed inner wheel-arch liner tubs, inner bulkheads,
 * lower aprons, and sculpted fender arch flares for zero see-through wheel wells.
 */
export function makeWheelArchLiners(
  spec: VehicleSpec,
  contour: VehicleContourHelper,
  mats: VehicleMaterialBank,
): THREE.Group {
  const linerGroup = new THREE.Group();
  linerGroup.name = `${spec.id}_Wheel_Arch_Liners`;

  const d = spec.dimensions;
  const p = spec.bodyProfile;
  const halfW = d.width * 0.5;
  const archR = contour.archR;
  const fenderLipMat = spec.id === 'lamborghini-urus' ? mats.carbon : mats.paintPrimary;

  for (const axleZ of [contour.frontAxleZ, contour.rearAxleZ]) {
    const isRear = axleZ === contour.rearAxleZ;
    const sideFlareMult = isRear ? p.rearHaunchFlare : 1.024;
    const trackHalf = (isRear ? d.trackRear : d.trackFront) * 0.5;
    const tubWidth = d.wheelWidth * 1.44;
    for (const side of [-1, 1] as const) {
      const tubGeo = new THREE.CylinderGeometry(archR * 0.99, archR * 0.99, tubWidth, 32, 1, true, 0, Math.PI);
      tubGeo.rotateZ(Math.PI / 2);
      const tub = new THREE.Mesh(tubGeo, mats.wheelWellMat);
      tub.name = `${spec.id}_Wheelhouse_Tub_${isRear ? 'R' : 'F'}${side > 0 ? 'L' : 'R'}`;
      tub.position.set(side * (halfW - tubWidth * 0.5), d.wheelRadius, axleZ);
      linerGroup.add(tub);

      const innerWallX = side * Math.min(halfW - tubWidth, trackHalf - d.wheelWidth * 0.62);
      const innerWallGeo = new THREE.CircleGeometry(archR * 0.995, 28, 0, Math.PI);
      innerWallGeo.rotateY(side > 0 ? Math.PI / 2 : -Math.PI / 2);
      const innerWall = new THREE.Mesh(innerWallGeo, mats.wheelWellMat);
      innerWall.name = `${spec.id}_Wheelhouse_Bulkhead_${isRear ? 'R' : 'F'}${side > 0 ? 'L' : 'R'}`;
      innerWall.position.set(innerWallX, d.wheelRadius, axleZ);
      linerGroup.add(innerWall);

      const lowerApronH = Math.max(0.08, d.wheelRadius - d.groundClearance);
      const lowerApron = new THREE.Mesh(new THREE.PlaneGeometry(archR * 1.98, lowerApronH), mats.wheelWellMat);
      lowerApron.name = `${spec.id}_Wheelhouse_Apron_${isRear ? 'R' : 'F'}${side > 0 ? 'L' : 'R'}`;
      lowerApron.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      lowerApron.position.set(innerWallX, d.groundClearance + lowerApronH * 0.5, axleZ);
      linerGroup.add(lowerApron);

      const flarePoints: THREE.Vector3[] = [];
      for (let k = 0; k <= 22; k++) {
        const a = (k / 22) * Math.PI;
        flarePoints.push(
          new THREE.Vector3(
            side * (halfW * sideFlareMult * 0.995),
            d.wheelRadius + Math.sin(a) * (archR * 1.005),
            axleZ + Math.cos(a) * (archR * 1.005),
          ),
        );
      }
      const flareCurve = new THREE.CatmullRomCurve3(flarePoints);
      const flareGeo = new THREE.TubeGeometry(
        flareCurve,
        24,
        p.angularFacets ? 0.026 : spec.bodyType === 'suv' ? 0.022 : 0.015,
        p.angularFacets ? 4 : 10,
        false,
      );
      const flare = new THREE.Mesh(flareGeo, fenderLipMat);
      flare.name = `${spec.id}_Wheel_Arch_Flare_${isRear ? 'R' : 'F'}${side > 0 ? 'L' : 'R'}`;
      flare.castShadow = true;
      linerGroup.add(flare);
    }
  }

  return linerGroup;
}
