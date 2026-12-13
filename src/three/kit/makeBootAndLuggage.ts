import * as THREE from 'three';
import type { VehicleMaterialBank } from '../materials';
import type { ArticulatedStrut, LuggagePropSlot, VehicleSpec } from '../types';
import { createRoundedSectionGeo, type VehicleContourHelper } from './contour';

export interface BootAndLuggageResult {
  trunkStruts: ArticulatedStrut[];
  luggageSlots: LuggagePropSlot[];
}

/**
 * Shared Kit: makeBootAndLuggage()
 * Builds a complete, carpeted, watertight rear cargo bay inside Body with:
 * - Deep cargo floor + embossed ribs + spare-wheel well recess + pull-tab cover
 * - Side carpet quarter trim, rear seat back / front bulkhead, parcel shelf / cargo cover
 * - Rear sill lip, brushed aluminum scuff plate, latch striker U-loop, & Trunk_Lock_Claw
 * - Warm Boot_Light_LED bar (illuminated automatically when Trunk/Tailgate opens)
 * - Dual articulated gas struts (Trunk_Strut_L / Trunk_Strut_R)
 * - 6 named, realistically scaled luggage props fitted cleanly into each car's cargo envelope
 */
export function makeBootAndLuggage(
  spec: VehicleSpec,
  contour: VehicleContourHelper,
  mats: VehicleMaterialBank,
  bodyGroup: THREE.Group,
  trunkGroup: THREE.Group,
  zTrunkRear: number,
  zTrunkFront: number,
): BootAndLuggageResult {
  const d = spec.dimensions;
  const halfL = d.length * 0.5;
  const halfW = d.width * 0.5;
  const isSuv = spec.bodyType === 'suv';
  const isSports = spec.bodyType === 'sports';

  const isPhantom = spec.id === 'rolls-royce-phantom';

  // Compute real cargo bay bounds inside the rear clip without clipping wheel wells or bumpers
  const zRearInner = isSuv ? -halfL + 0.16 : zTrunkRear + (isPhantom ? 0.055 : 0.04);
  const zFrontInner = isSuv
    ? contour.zDoorRear + 0.08
    : isPhantom
      ? Math.max(zRearInner + 0.36, zTrunkFront - 0.03)
      : Math.max(zRearInner + 0.34, zTrunkFront + (isSports ? 0.02 : 0.18));

  const cargoLen = Math.max(0.32, zFrontInner - zRearInner);
  const cargoZMid = (zRearInner + zFrontInner) * 0.5;
  const cargoW = isSuv ? d.width * 0.64 : isSports ? d.width * 0.48 : d.width * 0.54;

  const rearDeckY = contour.rearDeckSurfaceY(0, zRearInner);
  const floorY = isSuv
    ? d.groundClearance + 0.24
    : isPhantom
      ? d.groundClearance + 0.39
      : Math.max(d.groundClearance + 0.17, rearDeckY - (isSports ? 0.24 : 0.32));
  const bayCeilingY = isSuv ? contour.yRoofRear - 0.12 : rearDeckY - 0.035;
  const bayH = Math.max(0.2, bayCeilingY - floorY);
  const sillTopY = isSuv ? floorY + 0.045 : isPhantom ? rearDeckY - 0.12 : rearDeckY - 0.04;

  const bootGroup = new THREE.Group();
  bootGroup.name = `${spec.id}_Boot_Interior`;

  // 1. Carpeted Load Floor + Spare-Wheel Well Floor Flap + Recessed Spare Tyre
  const cargoFloor = new THREE.Mesh(
    createRoundedSectionGeo(cargoW, 0.034, cargoLen, 0.02, 0.005),
    mats.carpet,
  );
  cargoFloor.name = 'Boot_Cargo_Floor';
  cargoFloor.position.set(0, floorY - 0.017, cargoZMid);
  cargoFloor.receiveShadow = true;
  bootGroup.add(cargoFloor);

  const wellR = Math.min(cargoW * 0.34, cargoLen * 0.34, 0.26);
  if (wellR >= 0.13) {
    const spareWell = new THREE.Mesh(
      new THREE.CylinderGeometry(wellR, wellR * 0.92, 0.045, 24),
      mats.wheelWellMat,
    );
    spareWell.name = 'Boot_Spare_Wheel_Well';
    spareWell.position.set(0, floorY - 0.022, cargoZMid - cargoLen * 0.06);
    bootGroup.add(spareWell);

    const spareTyre = new THREE.Mesh(
      new THREE.TorusGeometry(wellR * 0.66, wellR * 0.22, 10, 22),
      mats.tyre,
    );
    spareTyre.name = 'Boot_Spare_Tyre';
    spareTyre.rotation.x = Math.PI / 2;
    spareTyre.position.set(0, floorY - 0.012, cargoZMid - cargoLen * 0.06);
    bootGroup.add(spareTyre);

    const flap = new THREE.Mesh(
      new THREE.CylinderGeometry(wellR * 0.98, wellR * 0.98, 0.012, 24),
      mats.carpet,
    );
    flap.name = 'Boot_Spare_Cover_Flap';
    flap.position.set(0, floorY + 0.004, cargoZMid - cargoLen * 0.06);
    bootGroup.add(flap);

    const pullStrap = new THREE.Mesh(
      createRoundedSectionGeo(0.055, 0.008, 0.024, 0.004, 0.002),
      mats.satinAlu,
    );
    pullStrap.name = 'Boot_Spare_Pull_Handle';
    pullStrap.position.set(0, floorY + 0.011, cargoZMid - cargoLen * 0.06 - wellR * 0.65);
    bootGroup.add(pullStrap);
  }

  // 2. Carpeted Side Trim Walls (masking inner wheelhouses cleanly)
  for (const side of [-1, 1] as const) {
    const tag = side > 0 ? 'L' : 'R';
    const sideWall = new THREE.Mesh(
      createRoundedSectionGeo(0.036, bayH, cargoLen * 0.96, 0.012, 0.004),
      mats.carpet,
    );
    sideWall.name = `Boot_Side_Trim_${tag}`;
    sideWall.position.set(side * (cargoW * 0.5 + 0.01), floorY + bayH * 0.5, cargoZMid);
    bootGroup.add(sideWall);
  }

  // 3. Front Bulkhead (or SUV rear seat backs visible behind tailgate) & Rear Inner Valance
  const frontBulkhead = new THREE.Mesh(
    createRoundedSectionGeo(cargoW + 0.04, bayH + 0.02, 0.04, 0.014, 0.004),
    isSuv ? mats.leatherSecondary : mats.carpet,
  );
  frontBulkhead.name = 'Boot_Front_Bulkhead';
  frontBulkhead.position.set(0, floorY + bayH * 0.5, zFrontInner - 0.01);
  bootGroup.add(frontBulkhead);

  const rearWallH = Math.max(0.08, sillTopY - floorY);
  const rearValance = new THREE.Mesh(
    createRoundedSectionGeo(cargoW + 0.04, rearWallH, 0.036, 0.012, 0.004),
    mats.carpet,
  );
  rearValance.name = 'Boot_Rear_Valance';
  rearValance.position.set(0, floorY + rearWallH * 0.5, zRearInner + 0.01);
  bootGroup.add(rearValance);

  // 4. Parcel Shelf / Retractable Cargo Cover
  if (isSuv) {
    const coverLen = Math.min(0.42, cargoLen * 0.48);
    const cargoCover = new THREE.Mesh(
      createRoundedSectionGeo(cargoW * 0.96, 0.018, coverLen, 0.008, 0.003),
      mats.darkTrim,
    );
    cargoCover.name = 'Boot_Parcel_Shelf';
    cargoCover.position.set(0, d.beltlineY - 0.04, zFrontInner - coverLen * 0.52);
    bootGroup.add(cargoCover);
  } else if (!isSports) {
    const shelf = new THREE.Mesh(
      createRoundedSectionGeo(cargoW * 0.96, 0.022, 0.24, 0.01, 0.003),
      mats.carpet,
    );
    shelf.name = 'Boot_Parcel_Shelf';
    shelf.position.set(0, floorY + bayH - 0.015, zFrontInner - 0.13);
    bootGroup.add(shelf);
  }

  // 5. Rear Sill Lip, Brushed Aluminum Scuff Plate & Chromed Latch Striker
  const sillLip = new THREE.Mesh(
    createRoundedSectionGeo(cargoW * 0.98, 0.028, 0.068, 0.01, 0.004),
    mats.darkTrim,
  );
  sillLip.name = 'Boot_Sill_Lip';
  sillLip.position.set(0, sillTopY - 0.005, zRearInner + 0.018);
  bootGroup.add(sillLip);

  const scuffPlate = new THREE.Mesh(
    createRoundedSectionGeo(cargoW * 0.82, 0.01, 0.042, 0.004, 0.002),
    mats.satinAlu,
  );
  scuffPlate.name = 'Boot_Scuff_Plate';
  scuffPlate.position.set(0, sillTopY + 0.008, zRearInner + 0.018);
  bootGroup.add(scuffPlate);

  const striker = new THREE.Mesh(
    new THREE.TorusGeometry(0.014, 0.0035, 8, 16, Math.PI),
    mats.chrome,
  );
  striker.name = 'Boot_Latch_Striker';
  striker.position.set(0, sillTopY + 0.014, zRearInner + 0.018);
  bootGroup.add(striker);

  // 6. Boot Interior LED Strip Light (automatically lights up when Trunk/Tailgate opens)
  const bootLightHousing = new THREE.Mesh(
    createRoundedSectionGeo(0.18, 0.014, 0.026, 0.006, 0.002),
    mats.darkTrim,
  );
  bootLightHousing.name = 'Boot_Light_Housing';
  bootLightHousing.position.set(0, floorY + bayH - 0.02, zRearInner + 0.12);
  bootGroup.add(bootLightHousing);

  const bootLightBar = new THREE.Mesh(
    createRoundedSectionGeo(0.15, 0.008, 0.016, 0.003, 0.002),
    mats.bootLightLed,
  );
  bootLightBar.name = 'Boot_Light_LED';
  bootLightBar.position.set(0, floorY + bayH - 0.025, zRearInner + 0.12);
  bootGroup.add(bootLightBar);

  // Rolls-Royce Phantom Bespoke Walnut Hamper Side Ledge + Twin Crystal Flutes (elevated on right wall clear of luggage)
  if (isPhantom) {
    const trayY = floorY + Math.min(0.27, bayH * 0.62);
    const trayZ = cargoZMid + cargoLen * 0.21;
    const trayX = -cargoW * 0.43;
    const tray = new THREE.Mesh(
      createRoundedSectionGeo(0.11, 0.016, cargoLen * 0.34, 0.008, 0.004),
      mats.woodOrTrim,
    );
    tray.name = 'Phantom_Boot_Picnic_Tray';
    tray.position.set(trayX, trayY, trayZ);
    bootGroup.add(tray);

    for (const [fIdx, fz] of [-0.048, 0.048].entries()) {
      const flute = new THREE.Mesh(
        new THREE.CylinderGeometry(0.015, 0.008, 0.064, 14),
        mats.crystalGlassMat,
      );
      flute.name = `Phantom_Boot_Crystal_Flute_${fIdx + 1}`;
      flute.rotation.z = Math.PI / 2;
      flute.position.set(trayX, trayY + 0.024, trayZ + fz);
      bootGroup.add(flute);
    }

    // Finished rear boot opening lip seal framing the recessed cavity
    for (const side of [-1, 1] as const) {
      const sideLip = new THREE.Mesh(
        createRoundedSectionGeo(0.035, 0.024, cargoLen, 0.008, 0.003),
        mats.rubberSeal,
      );
      sideLip.name = `Boot_Opening_Channel_${side > 0 ? 'L' : 'R'}`;
      sideLip.position.set(side * (cargoW * 0.5 + 0.018), bayCeilingY - 0.006, cargoZMid);
      bootGroup.add(sideLip);
    }
  }

  // 7. Trunk Lid Lock Claw on Trunk/Tailgate underside
  const lockClaw = new THREE.Mesh(
    createRoundedSectionGeo(0.042, 0.022, 0.026, 0.006, 0.003),
    mats.satinAlu,
  );
  lockClaw.name = 'Trunk_Lock_Claw';
  const clawWorldZ = isSuv ? zRearInner + 0.02 : zTrunkRear + 0.03;
  const clawWorldY = isSuv ? sillTopY + 0.02 : contour.rearDeckSurfaceY(0, clawWorldZ) - (isPhantom ? 0.036 : 0.016);
  lockClaw.position.set(
    0,
    clawWorldY - trunkGroup.position.y,
    clawWorldZ - trunkGroup.position.z,
  );
  trunkGroup.add(lockClaw);

  // 8. Dual Articulated Gas Struts inside Boot Channel
  const trunkStruts: ArticulatedStrut[] = [];
  const strutBaseZ = isSuv ? zRearInner + 0.14 : zTrunkFront - 0.16;
  const strutBaseY = isSuv ? d.beltlineY - 0.06 : floorY + bayH * 0.72;
  const strutRestRotX = isSuv ? -0.42 : -1.28;
  const strutOpenRotX = isSuv ? 0.18 : -0.45;
  const strutLen = isSuv ? 0.32 : 0.26;

  for (const side of [-1, 1] as const) {
    const tag = side > 0 ? 'L' : 'R';
    const strutPivot = new THREE.Group();
    strutPivot.name = `Trunk_Strut_${tag}`;
    strutPivot.position.set(side * (cargoW * 0.46), strutBaseY, strutBaseZ);
    strutPivot.rotation.x = strutRestRotX;

    const cylinderTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.009, 0.009, strutLen * 0.56, 10),
      mats.glossBlack,
    );
    cylinderTube.name = `Trunk_Strut_Barrel_${tag}`;
    cylinderTube.position.y = strutLen * 0.28;
    strutPivot.add(cylinderTube);

    const pistonRod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.005, 0.005, strutLen * 0.46, 10),
      mats.chrome,
    );
    pistonRod.name = `Trunk_Strut_Rod_${tag}`;
    pistonRod.position.y = strutLen * 0.75;
    strutPivot.add(pistonRod);

    bootGroup.add(strutPivot);
    trunkStruts.push({
      pivot: strutPivot,
      restRotX: strutRestRotX,
      openRotX: strutOpenRotX,
    });
  }

  bodyGroup.add(bootGroup);

  // =========================================================================
  // 9. SIX NAMED LOADABLE LUGGAGE PROPS (Rest scale = 0.001, LoadBoot -> 1.0)
  // =========================================================================
  const buildHardSuitcase = (
    name: string,
    w: number,
    h: number,
    depth: number,
    shellMat: THREE.Material,
  ): THREE.Group => {
    const g = new THREE.Group();
    g.name = name;

    const body = new THREE.Mesh(
      createRoundedSectionGeo(w, h, depth, 0.025, 0.008),
      shellMat,
    );
    body.name = `${name}_Shell`;
    body.position.y = h * 0.5 + 0.018;
    body.castShadow = true;
    g.add(body);

    const claspBand = new THREE.Mesh(
      createRoundedSectionGeo(w + 0.006, 0.014, depth + 0.006, 0.022, 0.003),
      mats.luggageBrassMat,
    );
    claspBand.name = `${name}_Trim_Band`;
    claspBand.position.y = h * 0.5 + 0.018;
    g.add(claspBand);

    const handle = new THREE.Mesh(
      createRoundedSectionGeo(w * 0.34, 0.018, 0.022, 0.006, 0.003),
      mats.satinAlu,
    );
    handle.name = `${name}_Handle`;
    handle.position.set(0, h + 0.028, 0);
    g.add(handle);

    for (const [idx, [cx, cz]] of [
      [-w * 0.36, -depth * 0.34],
      [w * 0.36, -depth * 0.34],
      [-w * 0.36, depth * 0.34],
      [w * 0.36, depth * 0.34],
    ].entries()) {
      const caster = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 10), mats.darkTrim);
      caster.name = `${name}_Caster_${idx + 1}`;
      caster.rotation.z = Math.PI / 2;
      caster.position.set(cx, 0.012, cz);
      g.add(caster);
    }
    return g;
  };

  const buildDuffel = (name: string, len: number, r: number): THREE.Group => {
    const g = new THREE.Group();
    g.name = name;

    const drum = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 8, 16), mats.luggageLeatherMat);
    drum.name = `${name}_Body`;
    drum.rotation.z = Math.PI / 2;
    drum.position.y = r;
    drum.castShadow = true;
    g.add(drum);

    for (const sx of [-len * 0.28, len * 0.28]) {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(r * 1.03, 0.007, 8, 20), mats.darkTrim);
      strap.name = `${name}_Strap_${sx > 0 ? 'L' : 'R'}`;
      strap.rotation.y = Math.PI / 2;
      strap.position.set(sx, r, 0);
      g.add(strap);
    }

    const brassTag = new THREE.Mesh(
      createRoundedSectionGeo(0.032, 0.018, 0.008, 0.003, 0.001),
      mats.luggageBrassMat,
    );
    brassTag.name = `${name}_Plaque`;
    brassTag.position.set(0, r * 1.52, r * 0.72);
    g.add(brassTag);
    return g;
  };

  const buildGolfBag = (name: string, bagLen: number, r: number): THREE.Group => {
    const g = new THREE.Group();
    g.name = name;

    const tube = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r, bagLen, 16), mats.luggageLeatherMat);
    tube.name = `${name}_Cylinder`;
    tube.rotation.z = Math.PI / 2;
    tube.position.y = r;
    tube.castShadow = true;
    g.add(tube);

    const pocket = new THREE.Mesh(
      createRoundedSectionGeo(bagLen * 0.54, r * 0.75, r * 0.55, 0.015, 0.005),
      mats.darkTrim,
    );
    pocket.name = `${name}_Pocket`;
    pocket.position.set(-bagLen * 0.08, r * 1.4, r * 0.45);
    g.add(pocket);

    for (let c = 0; c < 3; c++) {
      const club = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.11, 8), mats.chrome);
      club.name = `${name}_Club_${c + 1}`;
      club.rotation.z = Math.PI / 2 + (c - 1) * 0.06;
      club.position.set(bagLen * 0.5 + 0.04, r + (c - 1) * 0.022, (c - 1) * 0.018);
      g.add(club);

      const clubHead = new THREE.Mesh(
        createRoundedSectionGeo(0.028, 0.016, 0.02, 0.005, 0.002),
        mats.satinAlu,
      );
      clubHead.name = `${name}_ClubHead_${c + 1}`;
      clubHead.position.set(bagLen * 0.5 + 0.095, r + (c - 1) * 0.022, (c - 1) * 0.018);
      g.add(clubHead);
    }
    return g;
  };

  const buildBriefcase = (name: string, w: number, h: number, depth: number): THREE.Group => {
    const g = new THREE.Group();
    g.name = name;

    const caseMesh = new THREE.Mesh(
      createRoundedSectionGeo(w, h, depth, 0.018, 0.006),
      mats.luggageLeatherMat,
    );
    caseMesh.name = `${name}_Case`;
    caseMesh.position.y = h * 0.5;
    caseMesh.castShadow = true;
    g.add(caseMesh);

    const handle = new THREE.Mesh(
      createRoundedSectionGeo(w * 0.28, 0.016, 0.018, 0.005, 0.002),
      mats.darkTrim,
    );
    handle.name = `${name}_Grip`;
    handle.position.set(0, h + 0.01, 0);
    g.add(handle);

    for (const lx of [-w * 0.26, w * 0.26]) {
      const latch = new THREE.Mesh(
        createRoundedSectionGeo(0.018, 0.022, 0.01, 0.003, 0.001),
        mats.luggageBrassMat,
      );
      latch.name = `${name}_Lock_${lx > 0 ? 'L' : 'R'}`;
      latch.position.set(lx, h * 0.84, -depth * 0.51);
      g.add(latch);
    }
    return g;
  };

  const buildShoppingBags = (name: string, scaleFactor: number): THREE.Group => {
    const g = new THREE.Group();
    g.name = name;

    const specs = [
      { ox: -0.055 * scaleFactor, oz: 0.02, w: 0.14 * scaleFactor, h: 0.17 * scaleFactor, d: 0.075 * scaleFactor, mat: mats.luggageNavyMat, rot: 0.12 },
      { ox: 0.065 * scaleFactor, oz: -0.02, w: 0.125 * scaleFactor, h: 0.15 * scaleFactor, d: 0.068 * scaleFactor, mat: mats.luggageBrassMat, rot: -0.18 },
    ];
    for (const [idx, s] of specs.entries()) {
      const bag = new THREE.Group();
      bag.name = `${name}_Bag_${idx + 1}`;
      bag.position.set(s.ox, 0, s.oz);
      bag.rotation.y = s.rot;

      const body = new THREE.Mesh(createRoundedSectionGeo(s.w, s.h, s.d, 0.008, 0.003), s.mat);
      body.name = `${name}_Bag_${idx + 1}_Body`;
      body.position.y = s.h * 0.5;
      body.castShadow = true;
      bag.add(body);

      const handleLoop = new THREE.Mesh(
        new THREE.TorusGeometry(s.w * 0.22, 0.0035, 6, 12, Math.PI),
        mats.darkTrim,
      );
      handleLoop.name = `${name}_Bag_${idx + 1}_Handle`;
      handleLoop.position.set(0, s.h, 0);
      bag.add(handleLoop);

      g.add(bag);
    }
    return g;
  };

  // Scale luggage smoothly to fit inside each vehicle's actual usable boot volume
  const volScale = THREE.MathUtils.clamp(
    Math.min(cargoW / 0.96, cargoLen / 0.52, bayH / 0.24),
    0.58,
    1.15,
  );
  const luggageFloorY = floorY + 0.01;
  const sillClear = Math.max(sillTopY + 0.2, luggageFloorY + 0.24);
  const stageZ = -halfL - 0.55;

  const s1 = buildHardSuitcase('Luggage_Suitcase_1', 0.3 * volScale, 0.14 * volScale, 0.22 * volScale, mats.luggageShellMat);
  const s2 = buildHardSuitcase('Luggage_Suitcase_2', 0.27 * volScale, 0.13 * volScale, 0.2 * volScale, mats.satinAlu);
  const duffel = buildDuffel('Luggage_Duffel_Bag', 0.24 * volScale, 0.068 * volScale);
  const golf = buildGolfBag('Luggage_Golf_Bag', 0.42 * volScale, 0.056 * volScale);
  const brief = buildBriefcase('Luggage_Briefcase', 0.22 * volScale, 0.15 * volScale, 0.065 * volScale);
  const bags = buildShoppingBags('Luggage_Shopping_Bags', volScale);

  const slotsConfig: Array<{
    group: THREE.Group;
    parkedPos: THREE.Vector3;
    loadedPos: THREE.Vector3;
    loadedRotY: number;
    delay: number;
  }> = [
    {
      group: s1,
      parkedPos: new THREE.Vector3(-0.34, d.groundClearance + 0.02, stageZ),
      loadedPos: new THREE.Vector3(cargoW * 0.22, luggageFloorY, cargoZMid + cargoLen * 0.1),
      loadedRotY: 0.08,
      delay: 0.0,
    },
    {
      group: s2,
      parkedPos: new THREE.Vector3(-0.08, d.groundClearance + 0.02, stageZ - 0.12),
      loadedPos: new THREE.Vector3(-cargoW * 0.1, luggageFloorY, cargoZMid + cargoLen * 0.12),
      loadedRotY: -0.06,
      delay: 0.12,
    },
    {
      group: duffel,
      parkedPos: new THREE.Vector3(0.24, d.groundClearance + 0.02, stageZ - 0.08),
      loadedPos: new THREE.Vector3(cargoW * 0.2, luggageFloorY, cargoZMid - cargoLen * 0.18),
      loadedRotY: -0.15,
      delay: 0.22,
    },
    {
      group: golf,
      parkedPos: new THREE.Vector3(-0.46, d.groundClearance + 0.02, stageZ - 0.28),
      loadedPos: new THREE.Vector3(-0.02, luggageFloorY, cargoZMid - cargoLen * 0.25),
      loadedRotY: 0.04,
      delay: 0.3,
    },
    {
      group: brief,
      parkedPos: new THREE.Vector3(0.42, d.groundClearance + 0.02, stageZ - 0.18),
      loadedPos: new THREE.Vector3(-cargoW * 0.26, luggageFloorY, cargoZMid - cargoLen * 0.06),
      loadedRotY: 0.35,
      delay: 0.38,
    },
    {
      group: bags,
      parkedPos: new THREE.Vector3(0.16, d.groundClearance + 0.02, stageZ - 0.32),
      loadedPos: new THREE.Vector3(cargoW * 0.05, luggageFloorY, cargoZMid - cargoLen * 0.04),
      loadedRotY: 0.12,
      delay: 0.46,
    },
  ];

  const luggageSlots: LuggagePropSlot[] = [];
  for (const cfg of slotsConfig) {
    // At rest pose, keep luggage parked invisibly scaled down so showroom & GLB import start clean
    cfg.group.position.copy(cfg.parkedPos);
    cfg.group.scale.setScalar(0.001);
    bodyGroup.add(cfg.group);
    luggageSlots.push({
      group: cfg.group,
      parkedPos: cfg.parkedPos,
      loadedPos: cfg.loadedPos,
      loadedRotY: cfg.loadedRotY,
      sillClearY: sillClear,
      delay: cfg.delay,
    });
  }

  return { trunkStruts, luggageSlots };
}
