import * as THREE from 'three';
import { buildVehicleAnimations } from '../animations';
import { makeBody } from '../kit/makeBody';
import { makeInterior } from '../kit/makeInterior';
import { makeLights } from '../kit/makeLights';
import { makeWheel } from '../kit/makeWheel';
import { createVehicleMaterialBank } from '../materials';
import type { PaintSwatch, VehicleAssetHandle, VehicleSpec } from '../types';

export interface VehicleRigTargets {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  hoodGroup: THREE.Group;
  trunkGroup: THREE.Group;
}

export interface VehicleBuildOptions {
  swatch?: PaintSwatch;
  isSoftwareGl?: boolean;
  anisotropy?: number;
  addCustomAccents?: (
    targets: VehicleRigTargets,
    spec: VehicleSpec,
    mats: ReturnType<typeof createVehicleMaterialBank>,
  ) => void;
}

/**
 * Assembles a complete, articulated, watertight, bottom-center grounded 3D vehicle asset
 * (1 unit = 1 meter) with clean animation rig hierarchy:
 * Car_Root > Body (Door_FL/FR/RL/RR, Hood, Trunk/Tailgate, Headlights, Taillights, Interior),
 * SteerPivot_FL/FR > Wheel_FL/FR, Wheel_RL/RR.
 */
export function assembleVehicle(spec: VehicleSpec, options: VehicleBuildOptions = {}): VehicleAssetHandle {
  const swatch = options.swatch ?? spec.swatches[spec.defaultSwatchIndex] ?? spec.swatches[0];
  const isSoftwareGl = options.isSoftwareGl ?? false;
  const anisotropy = options.anisotropy ?? 8;

  const mats = createVehicleMaterialBank(spec, swatch, isSoftwareGl, anisotropy);
  const root = new THREE.Group();
  root.name = 'Car_Root';
  root.userData.vehicleId = spec.id;
  root.userData.marque = spec.marque;
  root.userData.modelName = spec.name;
  root.userData.role = spec.role;
  root.userData.scaleUnits = '1 unit = 1 meter';

  const d = spec.dimensions;
  const halfL = d.length * 0.5;
  const frontAxleZ = halfL - d.frontOverhang;
  const rearAxleZ = frontAxleZ - d.wheelbase;

  // 1. Sculpted Exterior Body, Doors, Hood, Trunk/Tailgate, Boot, Luggage, Greenhouse Glass & Pillars
  const {
    bodyGroup,
    hoodGroup,
    trunkGroup,
    doors,
    mirrors,
    wipers,
    trunkStruts,
    luggageSlots,
    contour,
  } = makeBody(spec, mats);
  root.add(bodyGroup);

  // 2. Detailed Luxury Cabin Interior & Articulated Steering Wheel (parented to Body)
  const { group: interiorGroup, steeringWheel } = makeInterior(spec, contour, mats);
  bodyGroup.add(interiorGroup);

  // 3. Marque-Specific Front & Rear Fascia, Headlights, Taillights & Badges
  const {
    frontFasciaGroup,
    hoodDecorGroup,
    rearFasciaGroup,
    trunkDecorGroup,
    headlightsGroup,
    taillightsGroup,
    headlightGlowGroups,
    taillightGlowGroups,
    highBeamGlowGroups,
    drlGlowGroups,
    mascotPivot,
    mascotLid,
    headlightEmissives,
    highBeamEmissives,
    drlEmissives,
    taillightEmissives,
    brakelightEmissives,
    reverselightEmissives,
    leftIndicatorEmissives,
    rightIndicatorEmissives,
  } = makeLights(spec, contour, mats);

  bodyGroup.add(frontFasciaGroup);
  bodyGroup.add(rearFasciaGroup);
  bodyGroup.add(headlightsGroup);
  bodyGroup.add(taillightsGroup);

  // Offset world-space hood & trunk/tailgate decals/spoilers into their hinge local space
  hoodDecorGroup.position.set(
    -hoodGroup.position.x,
    -hoodGroup.position.y,
    -hoodGroup.position.z,
  );
  hoodGroup.add(hoodDecorGroup);

  trunkDecorGroup.position.set(
    -trunkGroup.position.x,
    -trunkGroup.position.y,
    -trunkGroup.position.z,
  );
  trunkGroup.add(trunkDecorGroup);

  // 4. Four Articulated Wheel + Tyre + Rotor + Stationary Caliper Assemblies
  const frontSteerKnuckles: THREE.Group[] = [];
  const wheelsSpin: THREE.Group[] = [];

  const wheelSpecs: Array<{
    posKey: 'FL' | 'FR' | 'RL' | 'RR';
    x: number;
    z: number;
    side: 1 | -1;
    isFront: boolean;
  }> = [
    { posKey: 'FL', x: d.trackFront * 0.5, z: frontAxleZ, side: 1, isFront: true },
    { posKey: 'FR', x: -d.trackFront * 0.5, z: frontAxleZ, side: -1, isFront: true },
    { posKey: 'RL', x: d.trackRear * 0.5, z: rearAxleZ, side: 1, isFront: false },
    { posKey: 'RR', x: -d.trackRear * 0.5, z: rearAxleZ, side: -1, isFront: false },
  ];

  for (const w of wheelSpecs) {
    const { knuckleGroup, spinGroup, caliperMesh } = makeWheel(
      w.posKey,
      d.wheelRadius,
      d.wheelWidth,
      d.rimRatio,
      spec.rimStyle,
      w.side,
      w.isFront,
      mats,
    );

    if (knuckleGroup) {
      knuckleGroup.position.set(w.x, d.wheelRadius, w.z);
      root.add(knuckleGroup);
      frontSteerKnuckles.push(knuckleGroup);
    } else {
      spinGroup.position.set(w.x, d.wheelRadius, w.z);
      root.add(spinGroup);
      caliperMesh.position.set(w.x + caliperMesh.position.x, d.wheelRadius, w.z);
      root.add(caliperMesh);
    }
    wheelsSpin.push(spinGroup);
  }

  // 5. Vehicle-specific bespoke sculptural accents
  if (options.addCustomAccents) {
    options.addCustomAccents({ root, bodyGroup, hoodGroup, trunkGroup }, spec, mats);
  }

  const dispose = () => {
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        (obj as THREE.Mesh).geometry.dispose();
      }
    });
    for (const m of mats.materials) m.dispose();
    for (const t of mats.textures) t.dispose();
  };

  const handle: VehicleAssetHandle = {
    root,
    spec,
    bodyGroup,
    hoodGroup,
    trunkGroup,
    headlightsGroup,
    taillightsGroup,
    interiorGroup,
    headlightGlowGroups,
    taillightGlowGroups,
    highBeamGlowGroups,
    drlGlowGroups,
    mascotPivot,
    mascotLid,
    clips: [],
    paintMaterials: [mats.paintPrimary],
    secondaryPaintMaterials: [mats.paintSecondary],
    emissiveHeadlights: headlightEmissives,
    emissiveHighBeams: highBeamEmissives,
    emissiveDrl: drlEmissives,
    emissiveTaillights: taillightEmissives,
    emissiveBrakelights: brakelightEmissives,
    emissiveReverselights: reverselightEmissives,
    emissiveLeftIndicators: leftIndicatorEmissives,
    emissiveRightIndicators: rightIndicatorEmissives,
    emissiveAmbient: [mats.ambientLed],
    emissiveBootLight: [mats.bootLightLed],
    doors,
    mirrors,
    wipers,
    trunkStruts,
    luggageSlots,
    frontSteerKnuckles,
    wheelsSpin,
    steeringWheel,
    dispose,
  };

  handle.clips = buildVehicleAnimations(handle);
  return handle;
}
