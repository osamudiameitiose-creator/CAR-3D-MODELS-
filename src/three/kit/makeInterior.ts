import * as THREE from 'three';
import type { VehicleMaterialBank } from '../materials';
import type { VehicleSpec } from '../types';
import { createRoundedSectionGeo, type VehicleContourHelper } from './contour';

export interface InteriorBuildResult {
  group: THREE.Group;
  steeringWheel: THREE.Group;
}

/**
 * Shared Kit: makeInterior()
 * Builds an ergonomic, visibly detailed 3D luxury interior contoured inside
 * each vehicle's curved greenhouse and floorpan: seats, dash, steering wheel,
 * door sills, console, pedals, headliner, mirrors, visors, and Starlight ceiling.
 */
export function makeInterior(
  spec: VehicleSpec,
  contour: VehicleContourHelper,
  mats: VehicleMaterialBank,
): InteriorBuildResult {
  const cabin = new THREE.Group();
  cabin.name = 'Interior';

  const d = spec.dimensions;
  const floorY = d.groundClearance + 0.085;
  const beltY = d.beltlineY;
  const roofY = Math.min(contour.yRoofFront, contour.yRoofRear) - 0.038;
  const interiorW = d.width * 0.76;
  const halfW = interiorW / 2;

  const frontAxleZ = contour.frontAxleZ;
  const rearAxleZ = contour.rearAxleZ;

  const isPhantom = spec.id === 'rolls-royce-phantom';
  const dashZ = Math.min(contour.zWindshieldBase - 0.24, frontAxleZ - (spec.bodyType === 'sports' ? 0.36 : 0.42));
  const rearSeatZ = rearAxleZ + (spec.bodyType === 'sports' ? 0.34 : 0.14);
  const seatRowFrontZ = isPhantom ? dashZ - 0.8 : dashZ - 0.66;
  const rearZoneEndZ = isPhantom ? contour.zDoorRear + 0.02 : rearSeatZ;

  // =========================================================================
  // 1. CARPETED FLOOR PAN & SCULPTED CENTER CONSOLE TUNNEL
  // =========================================================================
  const floorLen = Math.max(1.1, dashZ - rearZoneEndZ + (isPhantom ? 0.44 : 0.56));
  const floorGeo = createRoundedSectionGeo(interiorW, 0.04, floorLen, 0.015, 0.008);
  const floorMesh = new THREE.Mesh(floorGeo, mats.carpet);
  floorMesh.name = `${spec.id}_Cabin_Floor`;
  floorMesh.position.set(0, floorY, (dashZ + rearZoneEndZ) * 0.5);
  floorMesh.receiveShadow = true;
  cabin.add(floorMesh);

  if (isPhantom) {
    const matSpots: Array<[string, number, number, number, number]> = [
      ['FL', halfW * 0.47, seatRowFrontZ + 0.44, 0.42, 0.44],
      ['FR', -halfW * 0.47, seatRowFrontZ + 0.44, 0.42, 0.44],
    ];
    for (const [mTag, mx, mz, mw, ml] of matSpots) {
      const matTrim = new THREE.Mesh(
        createRoundedSectionGeo(mw + 0.024, 0.008, ml + 0.024, 0.014, 0.003),
        mats.leatherPrimary,
      );
      matTrim.name = `Phantom_FloorMat_Border_${mTag}`;
      matTrim.position.set(mx, floorY + 0.023, mz);
      cabin.add(matTrim);

      const matPile = new THREE.Mesh(
        createRoundedSectionGeo(mw, 0.012, ml, 0.012, 0.004),
        mats.darkTrim,
      );
      matPile.name = `Phantom_FloorMat_${mTag}`;
      matPile.position.set(mx, floorY + 0.026, mz);
      cabin.add(matPile);
    }
  }

  const tunnelH = spec.bodyType === 'sports' ? 0.23 : 0.19;
  const tunnelW = spec.bodyType === 'sports' ? 0.25 : 0.27;
  const tunnelSpanLen = isPhantom ? Math.max(0.85, dashZ - (seatRowFrontZ - 0.44) + 0.12) : floorLen * 0.92;
  const tunnelMidZ = isPhantom ? (dashZ + (seatRowFrontZ - 0.44)) * 0.5 : (dashZ + rearSeatZ) * 0.5;
  const tunnelShape = new THREE.Shape();
  tunnelShape.moveTo(-tunnelW * 0.54, 0);
  tunnelShape.lineTo(tunnelW * 0.54, 0);
  tunnelShape.lineTo(tunnelW * 0.46, tunnelH * 0.85);
  tunnelShape.quadraticCurveTo(0, tunnelH * 1.05, -tunnelW * 0.46, tunnelH * 0.85);
  tunnelShape.closePath();

  const tunnelGeo = new THREE.ExtrudeGeometry(tunnelShape, {
    depth: tunnelSpanLen,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.01,
    bevelThickness: 0.01,
  });
  tunnelGeo.translate(0, 0, -tunnelSpanLen * 0.5);
  const tunnelMesh = new THREE.Mesh(tunnelGeo, mats.leatherSecondary);
  tunnelMesh.name = `${spec.id}_Center_Tunnel`;
  tunnelMesh.position.set(0, floorY, tunnelMidZ);
  cabin.add(tunnelMesh);

  if (isPhantom) {
    for (const side of [-1, 1] as const) {
      const bolster = new THREE.Mesh(
        createRoundedSectionGeo(0.055, tunnelH * 0.86, tunnelSpanLen * 0.88, 0.018, 0.006),
        mats.leatherPrimary,
      );
      bolster.name = `Phantom_Console_Bolster_${side > 0 ? 'L' : 'R'}`;
      bolster.position.set(side * (tunnelW * 0.52), floorY + tunnelH * 0.46, tunnelMidZ);
      cabin.add(bolster);
    }
  }

  const consoleTopGeo = createRoundedSectionGeo(
    tunnelW * 0.8,
    0.022,
    isPhantom ? tunnelSpanLen * 0.82 : floorLen * 0.62,
    0.008,
    0.004,
  );
  const consoleTop = new THREE.Mesh(consoleTopGeo, mats.woodOrTrim);
  consoleTop.name = `${spec.id}_Console_Deck`;
  consoleTop.position.set(0, floorY + tunnelH + 0.01, isPhantom ? tunnelMidZ - 0.02 : dashZ - floorLen * 0.35);
  cabin.add(consoleTop);

  const shifter = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 0.048, 20), mats.chrome);
  shifter.name = `${spec.id}_Drive_Selector`;
  shifter.position.set(0, floorY + tunnelH + 0.04, dashZ - 0.43);
  cabin.add(shifter);

  if (isPhantom) {
    const rotaryDial = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.022, 24), mats.chrome);
    rotaryDial.name = 'Phantom_Rotary_Controller';
    rotaryDial.position.set(0, floorY + tunnelH + 0.028, dashZ - 0.51);
    cabin.add(rotaryDial);
  }

  for (const cz of [-0.57, -0.67]) {
    const cupRing = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.005, 8, 20), mats.chrome);
    cupRing.rotation.x = Math.PI / 2;
    cupRing.position.set(0, floorY + tunnelH + 0.025, dashZ + cz);
    cabin.add(cupRing);
  }

  const armrest = new THREE.Mesh(
    createRoundedSectionGeo(tunnelW * 0.88, 0.062, 0.33, 0.022, 0.01),
    mats.leatherPrimary,
  );
  armrest.name = `${spec.id}_Center_Armrest`;
  armrest.position.set(0, floorY + tunnelH + 0.052, seatRowFrontZ - 0.03);
  cabin.add(armrest);

  for (const side of [-1, 1] as const) {
    const pipeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * tunnelW * 0.43, floorY + tunnelH + 0.005, dashZ - 0.14),
      new THREE.Vector3(side * tunnelW * 0.43, floorY + tunnelH + 0.005, isPhantom ? seatRowFrontZ - 0.32 : dashZ - floorLen * 0.62),
    ]);
    cabin.add(new THREE.Mesh(new THREE.TubeGeometry(pipeCurve, 8, 0.0045, 6, false), mats.ambientLed));
  }

  for (let b = 0; b < 5; b++) {
    const btn = new THREE.Mesh(createRoundedSectionGeo(0.022, 0.011, 0.014, 0.003, 0.001), mats.satinAlu);
    btn.position.set(-0.056 + b * 0.028, floorY + tunnelH + 0.024, dashZ - 0.34);
    cabin.add(btn);
  }
  const hazardSwitch = new THREE.Mesh(createRoundedSectionGeo(0.024, 0.011, 0.015, 0.003, 0.001), mats.taillightLed);
  hazardSwitch.position.set(0, floorY + tunnelH + 0.024, dashZ - 0.28);
  cabin.add(hazardSwitch);

  for (const side of [-1, 1] as const) {
    const sillPlate = new THREE.Mesh(
      createRoundedSectionGeo(0.052, 0.012, floorLen * 0.86, 0.004, 0.002),
      mats.satinAlu,
    );
    sillPlate.position.set(side * (halfW - 0.03), floorY + 0.024, (dashZ + rearZoneEndZ) * 0.5);
    cabin.add(sillPlate);

    const sillGlow = new THREE.Mesh(
      createRoundedSectionGeo(0.007, 0.004, floorLen * 0.56, 0.002, 0.001),
      mats.ambientLed,
    );
    sillGlow.position.set(side * (halfW - 0.03), floorY + 0.031, (dashZ + rearZoneEndZ) * 0.5 + 0.06);
    cabin.add(sillGlow);
  }

  // =========================================================================
  // 2. CONTOURED WRAPAROUND DASHBOARD, INSTRUMENT BINNACLE & TURBINE VENTS
  // =========================================================================
  const dashDepth = 0.38;
  const dashH = Math.max(0.22, beltY - floorY - 0.15);
  const dashY = floorY + dashH * 0.5 + 0.15;

  const dashShape = new THREE.Shape();
  dashShape.moveTo(-dashDepth * 0.48, -dashH * 0.36);
  dashShape.lineTo(dashDepth * 0.48, -dashH * 0.24);
  dashShape.quadraticCurveTo(dashDepth * 0.46, dashH * 0.46, 0, dashH * 0.52);
  dashShape.quadraticCurveTo(-dashDepth * 0.42, dashH * 0.44, -dashDepth * 0.48, -dashH * 0.06);
  dashShape.closePath();

  const dashGeo = new THREE.ExtrudeGeometry(dashShape, {
    depth: interiorW * 0.94,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.02,
    bevelThickness: 0.02,
  });
  dashGeo.rotateY(Math.PI / 2);
  dashGeo.center();
  const dPos = dashGeo.getAttribute('position');
  for (let i = 0; i < dPos.count; i++) {
    const dx = dPos.getX(i);
    const nx = dx / Math.max(0.2, halfW);
    dPos.setZ(i, dPos.getZ(i) - nx * nx * 0.055);
  }
  dPos.needsUpdate = true;
  dashGeo.computeVertexNormals();

  const dashMesh = new THREE.Mesh(dashGeo, mats.leatherSecondary);
  dashMesh.name = `${spec.id}_Dashboard`;
  dashMesh.position.set(0, dashY, dashZ - 0.03);
  dashMesh.castShadow = true;
  cabin.add(dashMesh);

  const fasciaPts: THREE.Vector3[] = [];
  const ambPts: THREE.Vector3[] = [];
  for (let k = 0; k <= 10; k++) {
    const nx = (k / 10) * 2 - 1;
    const fx = nx * halfW * 0.88;
    const fz = dashZ - dashDepth * 0.48 - nx * nx * 0.055;
    fasciaPts.push(new THREE.Vector3(fx, dashY + 0.02, fz));
    ambPts.push(new THREE.Vector3(fx, dashY - 0.022, fz - 0.012));
  }
  cabin.add(
    new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fasciaPts), 14, 0.028, 8, false), mats.woodOrTrim),
  );
  cabin.add(
    new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ambPts), 14, 0.0055, 6, false), mats.ambientLed),
  );

  const sideSign = spec.driveSide === 'RHD' ? -1 : 1;
  const driverX = sideSign * halfW * 0.45;
  const passengerX = -sideSign * halfW * 0.45;

  if (isPhantom) {
    const galleryBacking = new THREE.Mesh(
      createRoundedSectionGeo(interiorW * 0.88, 0.092, 0.022, 0.01, 0.003),
      mats.woodOrTrim,
    );
    galleryBacking.name = 'Phantom_Gallery_Fascia';
    galleryBacking.position.set(0, dashY + 0.045, dashZ - dashDepth * 0.49);
    cabin.add(galleryBacking);

    const galleryGlass = new THREE.Mesh(
      createRoundedSectionGeo(interiorW * 0.46, 0.078, 0.01, 0.008, 0.002),
      mats.crystalGlassMat,
    );
    galleryGlass.name = 'Phantom_Gallery_Glass';
    galleryGlass.position.set(passengerX * 0.65, dashY + 0.045, dashZ - dashDepth * 0.506);
    cabin.add(galleryGlass);

    const clockBezel = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.004, 8, 24), mats.chrome);
    clockBezel.name = 'Phantom_Clock_Bezel';
    clockBezel.position.set(0.04, dashY + 0.045, dashZ - dashDepth * 0.506);
    cabin.add(clockBezel);
  }

  for (const vx of [-halfW * 0.68, -0.09, 0.09, halfW * 0.68]) {
    const nx = vx / halfW;
    const vz = dashZ - dashDepth * 0.5 - nx * nx * 0.055;
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.0055, 8, 20), mats.chrome);
    bezel.position.set(vx, dashY + 0.032, vz);
    bezel.rotation.y = Math.PI;
    cabin.add(bezel);

    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.014, 16), mats.darkTrim);
    core.rotation.x = Math.PI / 2;
    core.position.set(vx, dashY + 0.032, vz + 0.004);
    cabin.add(core);
  }

  const cowlGeo = new THREE.CylinderGeometry(0.17, 0.19, 0.14, 20, 1, true, -Math.PI * 0.45, Math.PI * 0.9);
  cowlGeo.rotateX(Math.PI / 2);
  cowlGeo.scale(1.1, 0.55, 1.0);
  const cowlMesh = new THREE.Mesh(cowlGeo, mats.leatherSecondary);
  cowlMesh.name = `${spec.id}_Gauge_Binnacle`;
  cowlMesh.position.set(driverX, dashY + 0.085, dashZ - dashDepth * 0.44);
  cabin.add(cowlMesh);

  const clusterGeo = new THREE.PlaneGeometry(0.3, 0.12);
  clusterGeo.rotateY(Math.PI);
  const cluster = new THREE.Mesh(clusterGeo, mats.gaugeScreen);
  cluster.name = `${spec.id}_Instrument_Cluster`;
  cluster.position.set(driverX, dashY + 0.062, dashZ - dashDepth * 0.52);
  cabin.add(cluster);

  const isWaterfall = spec.id === 'mercedes-s-class-julian';
  const isWideDual = spec.id === 'bmw-7-series' || spec.id === 'mercedes-maybach-gls';
  const centerScreenW = isWideDual ? 0.4 : isWaterfall ? 0.23 : 0.27;
  const centerScreenH = isWaterfall ? 0.24 : 0.135;
  const centerScreenGeo = new THREE.PlaneGeometry(centerScreenW, centerScreenH);
  centerScreenGeo.rotateY(Math.PI);
  const centerScreen = new THREE.Mesh(centerScreenGeo, mats.gaugeScreen);
  centerScreen.name = `${spec.id}_Center_Display`;
  centerScreen.position.set(
    isWideDual ? driverX * 0.28 : 0,
    isWaterfall ? dashY - 0.025 : dashY + 0.058,
    dashZ - dashDepth * 0.525,
  );
  centerScreen.rotation.x = isWaterfall ? -0.35 : -0.1;
  cabin.add(centerScreen);

  const gloveboxDoor = new THREE.Mesh(createRoundedSectionGeo(0.32, 0.11, 0.016, 0.008, 0.004), mats.leatherPrimary);
  gloveboxDoor.position.set(passengerX, dashY - 0.075, dashZ - dashDepth * 0.48);
  cabin.add(gloveboxDoor);

  const gloveboxLatch = new THREE.Mesh(createRoundedSectionGeo(0.056, 0.014, 0.012, 0.004, 0.002), mats.chrome);
  gloveboxLatch.position.set(passengerX + 0.09, dashY - 0.035, dashZ - dashDepth * 0.49);
  cabin.add(gloveboxLatch);

  const dashStitchPts: THREE.Vector3[] = [];
  for (let k = 0; k <= 10; k++) {
    const nx = (k / 10) * 2 - 1;
    const fx = nx * halfW * 0.88;
    const fz = dashZ - dashDepth * 0.34 - nx * nx * 0.055;
    dashStitchPts.push(new THREE.Vector3(fx, dashY + dashH * 0.46, fz));
  }
  cabin.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(dashStitchPts), 14, 0.0038, 6, false),
      mats.leatherSecondary,
    ),
  );

  // Driver Footwell Pedals (automatically mirrored for LHD vs RHD)
  const pedalGroup = new THREE.Group();
  pedalGroup.name = `${spec.id}_Driver_Pedals`;
  const pedalZ = dashZ + 0.02;

  const deadPedal = new THREE.Mesh(createRoundedSectionGeo(0.068, 0.175, 0.014, 0.006, 0.003), mats.satinAlu);
  deadPedal.position.set(driverX + sideSign * 0.145, floorY + 0.095, pedalZ);
  deadPedal.rotation.x = -0.58;
  pedalGroup.add(deadPedal);

  const brakeArm = new THREE.Mesh(createRoundedSectionGeo(0.016, 0.13, 0.014, 0.004, 0.002), mats.darkTrim);
  brakeArm.position.set(driverX + sideSign * 0.028, floorY + 0.175, pedalZ + 0.035);
  brakeArm.rotation.x = 0.28;
  pedalGroup.add(brakeArm);

  const brakePad = new THREE.Mesh(createRoundedSectionGeo(0.092, 0.068, 0.014, 0.007, 0.003), mats.satinAlu);
  brakePad.position.set(driverX + sideSign * 0.028, floorY + 0.12, pedalZ);
  brakePad.rotation.x = -0.35;
  pedalGroup.add(brakePad);

  const brakeGrip = new THREE.Mesh(createRoundedSectionGeo(0.072, 0.044, 0.006, 0.003, 0.001), mats.rubberSeal);
  brakeGrip.position.set(driverX + sideSign * 0.028, floorY + 0.12, pedalZ - 0.008);
  brakeGrip.rotation.x = -0.35;
  pedalGroup.add(brakeGrip);

  const accelPad = new THREE.Mesh(createRoundedSectionGeo(0.052, 0.165, 0.014, 0.007, 0.003), mats.satinAlu);
  accelPad.position.set(driverX - sideSign * 0.088, floorY + 0.095, pedalZ + 0.012);
  accelPad.rotation.x = -0.54;
  pedalGroup.add(accelPad);

  const accelGrip = new THREE.Mesh(createRoundedSectionGeo(0.036, 0.12, 0.006, 0.003, 0.001), mats.rubberSeal);
  accelGrip.position.set(driverX - sideSign * 0.088, floorY + 0.095, pedalZ + 0.003);
  accelGrip.rotation.x = -0.54;
  pedalGroup.add(accelGrip);

  cabin.add(pedalGroup);

  // =========================================================================
  // 3. MARQUE-TAILORED SCULPTED STEERING WHEEL & PADDLE SHIFTERS
  // =========================================================================
  const steeringColumnPivot = new THREE.Group();
  steeringColumnPivot.name = `${spec.id}_Steering_Column`;
  steeringColumnPivot.position.set(driverX, dashY + 0.016, dashZ - dashDepth * 0.57);
  steeringColumnPivot.rotation.x = -0.34;

  const columnShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.16, 16), mats.darkTrim);
  columnShaft.rotation.x = Math.PI / 2;
  columnShaft.position.z = 0.06;
  steeringColumnPivot.add(columnShaft);

  const steeringWheel = new THREE.Group();
  steeringWheel.name = 'SteeringWheel';
  steeringWheel.position.z = -0.025;

  const isSportWheel = spec.bodyType === 'sports' || spec.id === 'lamborghini-urus' || spec.id === 'aston-martin-dbx';
  const rimR = isPhantom ? 0.185 : isSportWheel ? 0.16 : 0.175;

  const rimPts: THREE.Vector3[] = [];
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const rx = Math.cos(a) * rimR;
    let ry = Math.sin(a) * rimR;
    if (isSportWheel && ry < -rimR * 0.72) {
      ry = -rimR * 0.76;
    }
    rimPts.push(new THREE.Vector3(rx, ry, 0));
  }
  const swRimGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPts, true), 40, 0.0165, 12, true);
  steeringWheel.add(new THREE.Mesh(swRimGeo, isPhantom ? mats.leatherPrimary : mats.leatherSecondary));

  if (isPhantom) {
    const hornRing = new THREE.Mesh(new THREE.TorusGeometry(rimR * 0.82, 0.0045, 8, 32), mats.chrome);
    hornRing.name = 'Phantom_Wheel_Horn_Ring';
    hornRing.position.z = -0.006;
    steeringWheel.add(hornRing);
  }

  const swAccent = new THREE.Mesh(
    new THREE.TorusGeometry(rimR, 0.0174, 10, 16, isSportWheel ? 0.16 : Math.PI * 0.34),
    isSportWheel ? mats.brakeCaliper : mats.woodOrTrim,
  );
  swAccent.rotation.z = isSportWheel ? Math.PI * 0.5 - 0.08 : Math.PI * 0.33;
  steeringWheel.add(swAccent);

  const swHub = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.032, 24), mats.leatherPrimary);
  swHub.rotation.x = Math.PI / 2;
  steeringWheel.add(swHub);

  const swEmblemGeo = new THREE.CircleGeometry(0.023, 20);
  swEmblemGeo.rotateY(Math.PI);
  const swEmblem = new THREE.Mesh(swEmblemGeo, mats.badgeMat);
  swEmblem.position.z = -0.017;
  steeringWheel.add(swEmblem);

  if (isSportWheel) {
    const modeDial = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.016, 12), mats.brakeCaliper);
    modeDial.rotation.x = Math.PI / 2;
    modeDial.position.set(-0.072, -0.052, -0.015);
    steeringWheel.add(modeDial);
  }

  for (const a of [0, Math.PI, -Math.PI * 0.5]) {
    const spGeo = createRoundedSectionGeo(rimR * 0.8, 0.024, 0.014, 0.008, 0.003);
    const sp = new THREE.Mesh(spGeo, mats.satinAlu);
    sp.position.set(Math.cos(a) * rimR * 0.44, Math.sin(a) * rimR * 0.44, 0);
    sp.rotation.z = a;
    steeringWheel.add(sp);
  }
  for (const pSide of [-1, 1] as const) {
    const paddle = new THREE.Mesh(createRoundedSectionGeo(0.024, 0.075, 0.008, 0.006, 0.002), mats.satinAlu);
    paddle.position.set(pSide * 0.088, 0.015, 0.024);
    paddle.rotation.z = pSide * -0.14;
    steeringWheel.add(paddle);
  }

  steeringColumnPivot.add(steeringWheel);
  cabin.add(steeringColumnPivot);

  // =========================================================================
  // 4. ERGONOMIC SCULPTED LEATHER BUCKET SEATS + SEATBELTS + BULKHEAD / REAR FLOOR
  // =========================================================================
  const buildSeat = (xPos: number, zPos: number, scale = 1.0, isRearBenchPart = false, label = 'Seat') => {
    const seat = new THREE.Group();
    seat.name = isPhantom ? label : `${spec.id}_${label}`;
    const cushionW = 0.45 * scale;
    const cushionD = 0.47 * scale;
    const outerSide = xPos >= 0 ? 1 : -1;

    const cushShape = new THREE.Shape();
    cushShape.moveTo(-cushionD * 0.48, 0);
    cushShape.lineTo(cushionD * 0.48, 0);
    cushShape.quadraticCurveTo(cushionD * 0.5, 0.09 * scale, cushionD * 0.42, 0.095 * scale);
    cushShape.lineTo(-cushionD * 0.44, 0.085 * scale);
    cushShape.closePath();

    const cushGeo = new THREE.ExtrudeGeometry(cushShape, {
      depth: cushionW * 0.68,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.016,
      bevelThickness: 0.016,
    });
    cushGeo.rotateY(Math.PI / 2);
    cushGeo.center();
    const base = new THREE.Mesh(cushGeo, mats.leatherPrimary);
    base.name = `${label}_Cushion`;
    base.position.set(0, 0.08, 0);
    base.castShadow = true;
    seat.add(base);

    if (!isRearBenchPart) {
      const thighGeo = new THREE.CapsuleGeometry(0.044 * scale, cushionD * 0.72, 6, 12);
      thighGeo.rotateX(Math.PI / 2);
      for (const side of [-1, 1] as const) {
        const b = new THREE.Mesh(thighGeo, mats.leatherSecondary);
        b.name = `${label}_ThighBolster_${side > 0 ? 'L' : 'R'}`;
        b.position.set(side * (cushionW * 0.42), 0.1, 0.01);
        b.rotation.z = side * -0.14;
        seat.add(b);
      }
    }

    const backGroup = new THREE.Group();
    backGroup.name = `${label}_BackrestGroup`;
    backGroup.position.set(0, 0.115, -cushionD * 0.36);
    backGroup.rotation.x = -0.25;

    const backH = (spec.bodyType === 'sports' ? 0.55 : 0.61) * scale;
    const backProfile = new THREE.Shape();
    backProfile.moveTo(-0.052 * scale, 0);
    backProfile.lineTo(0.052 * scale, 0);
    backProfile.quadraticCurveTo(0.065 * scale, backH * 0.32, 0.046 * scale, backH);
    backProfile.lineTo(-0.044 * scale, backH);
    backProfile.quadraticCurveTo(-0.032 * scale, backH * 0.45, -0.052 * scale, 0);

    const backGeo = new THREE.ExtrudeGeometry(backProfile, {
      depth: cushionW * 0.7,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.016,
      bevelThickness: 0.016,
    });
    backGeo.rotateY(Math.PI / 2);
    backGeo.translate(-cushionW * 0.35, 0, 0);
    const back = new THREE.Mesh(backGeo, mats.leatherPrimary);
    back.name = `${label}_Backrest`;
    back.castShadow = true;
    backGroup.add(back);

    if (!isRearBenchPart) {
      const bBolGeo = new THREE.CapsuleGeometry(0.04 * scale, backH * 0.68, 6, 12);
      for (const side of [-1, 1] as const) {
        const bb = new THREE.Mesh(bBolGeo, mats.leatherSecondary);
        bb.name = `${label}_BackBolster_${side > 0 ? 'L' : 'R'}`;
        bb.position.set(side * (cushionW * 0.42), backH * 0.46, 0.025);
        bb.rotation.z = side * 0.06;
        backGroup.add(bb);
      }
    }

    for (const [pIdx, px] of [-0.054, 0.054].entries()) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.078 * scale, 8), mats.chrome);
      post.name = `${label}_HeadrestPost_${pIdx}`;
      post.position.set(px * scale, backH + 0.024 * scale, 0.008);
      backGroup.add(post);
    }
    const headGeo = createRoundedSectionGeo(0.21 * scale, 0.15 * scale, 0.075 * scale, 0.035 * scale, 0.012 * scale);
    const head = new THREE.Mesh(headGeo, mats.leatherPrimary);
    head.name = `${label}_Headrest`;
    head.position.set(0, backH + 0.1 * scale, 0.014);
    backGroup.add(head);

    const stitchLoop = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-cushionW * 0.34, 0.05 * scale, 0.036 * scale),
      new THREE.Vector3(-cushionW * 0.33, backH * 0.94, 0.036 * scale),
      new THREE.Vector3(cushionW * 0.33, backH * 0.94, 0.036 * scale),
      new THREE.Vector3(cushionW * 0.34, 0.05 * scale, 0.036 * scale),
    ]);
    const stitchMesh = new THREE.Mesh(
      new THREE.TubeGeometry(stitchLoop, 14, 0.0038 * scale, 6, false),
      mats.leatherSecondary,
    );
    stitchMesh.name = `${label}_BackStitch`;
    backGroup.add(stitchMesh);

    // 3-Point Seatbelt Webbing, Shoulder Guide, Buckle Stalk & Tongue
    if (isPhantom) {
      const beltGuide = new THREE.Mesh(
        createRoundedSectionGeo(0.034, 0.024, 0.018, 0.006, 0.002),
        mats.chrome,
      );
      beltGuide.name = `${label}_BeltGuide`;
      beltGuide.position.set(outerSide * cushionW * 0.34, backH * 0.95, 0.028);
      backGroup.add(beltGuide);

      const shoulderBeltCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(outerSide * cushionW * 0.33, backH * 0.94, 0.042),
        new THREE.Vector3(outerSide * cushionW * 0.08, backH * 0.52, 0.068),
        new THREE.Vector3(-outerSide * cushionW * 0.33, 0.075, 0.054),
      ]);
      const shoulderBelt = new THREE.Mesh(
        new THREE.TubeGeometry(shoulderBeltCurve, 12, 0.011 * scale, 6, false),
        mats.darkTrim,
      );
      shoulderBelt.name = `${label}_Seatbelt_Shoulder`;
      shoulderBelt.scale.z = 0.35;
      backGroup.add(shoulderBelt);

      const lapBeltCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(outerSide * cushionW * 0.44, 0.13, -cushionD * 0.16),
        new THREE.Vector3(0, 0.145, -cushionD * 0.06),
        new THREE.Vector3(-outerSide * cushionW * 0.42, 0.13, -cushionD * 0.16),
      ]);
      const lapBelt = new THREE.Mesh(
        new THREE.TubeGeometry(lapBeltCurve, 10, 0.011 * scale, 6, false),
        mats.darkTrim,
      );
      lapBelt.name = `${label}_Seatbelt_Lap`;
      lapBelt.scale.y = 0.4;
      seat.add(lapBelt);

      const buckleStalk = new THREE.Mesh(
        createRoundedSectionGeo(0.026, 0.075, 0.018, 0.006, 0.002),
        mats.darkTrim,
      );
      buckleStalk.name = `${label}_Seatbelt_Buckle`;
      buckleStalk.position.set(-outerSide * cushionW * 0.45, 0.14, -cushionD * 0.16);
      seat.add(buckleStalk);

      const buckleLatch = new THREE.Mesh(
        createRoundedSectionGeo(0.028, 0.022, 0.022, 0.005, 0.002),
        mats.chrome,
      );
      buckleLatch.name = `${label}_Seatbelt_Latch`;
      buckleLatch.position.set(-outerSide * cushionW * 0.45, 0.185, -cushionD * 0.16);
      seat.add(buckleLatch);

      const buckleBtn = new THREE.Mesh(
        createRoundedSectionGeo(0.016, 0.012, 0.01, 0.003, 0.001),
        mats.taillightLed,
      );
      buckleBtn.name = `${label}_Seatbelt_Release`;
      buckleBtn.position.set(-outerSide * cushionW * 0.45, 0.194, -cushionD * 0.153);
      seat.add(buckleBtn);
    }

    const cushStitch = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-cushionW * 0.33, 0.095 * scale, cushionD * 0.42),
      new THREE.Vector3(0, 0.102 * scale, cushionD * 0.45),
      new THREE.Vector3(cushionW * 0.33, 0.095 * scale, cushionD * 0.42),
    ]);
    const cushStitchMesh = new THREE.Mesh(
      new THREE.TubeGeometry(cushStitch, 8, 0.0038 * scale, 6, false),
      mats.leatherSecondary,
    );
    cushStitchMesh.name = `${label}_CushionStitch`;
    seat.add(cushStitchMesh);

    seat.add(backGroup);
    seat.position.set(xPos, floorY + 0.042, zPos);
    return seat;
  };

  cabin.add(buildSeat(halfW * 0.45, seatRowFrontZ, 1.0, false, 'Seat_FL'));
  cabin.add(buildSeat(-halfW * 0.45, seatRowFrontZ, 1.0, false, 'Seat_FR'));

  if (isPhantom) {
    // Fixed Walnut & Leather Bulkhead directly behind Seat_FL and Seat_FR (clear of interior camera sightline)
    const bulkheadZ = seatRowFrontZ - 0.47;
    const bulkheadH = Math.min(0.7, beltY - floorY - 0.16);
    const bulkheadY = floorY + bulkheadH * 0.5 + 0.02;

    const bulkheadMain = new THREE.Mesh(
      createRoundedSectionGeo(interiorW * 0.96, bulkheadH, 0.072, 0.022, 0.008),
      mats.leatherSecondary,
    );
    bulkheadMain.name = 'Phantom_Fixed_Bulkhead';
    bulkheadMain.position.set(0, bulkheadY, bulkheadZ);
    bulkheadMain.castShadow = true;
    bulkheadMain.receiveShadow = true;
    cabin.add(bulkheadMain);

    for (const [faceTag, fOff] of [
      ['Front', 0.036],
      ['Rear', -0.036],
    ] as const) {
      const insert = new THREE.Mesh(
        createRoundedSectionGeo(interiorW * 0.84, bulkheadH * 0.72, 0.014, 0.016, 0.004),
        mats.leatherPrimary,
      );
      insert.name = `Phantom_Bulkhead_Quilt_${faceTag}`;
      insert.position.set(0, bulkheadY - 0.02, bulkheadZ + fOff);
      cabin.add(insert);

      const chromeBar = new THREE.Mesh(
        createRoundedSectionGeo(interiorW * 0.86, 0.018, 0.014, 0.005, 0.002),
        mats.chrome,
      );
      chromeBar.name = `Phantom_Bulkhead_Chrome_${faceTag}`;
      chromeBar.position.set(0, bulkheadY + bulkheadH * 0.34, bulkheadZ + fOff);
      cabin.add(chromeBar);

      const emblem = new THREE.Mesh(new THREE.PlaneGeometry(0.056, 0.056), mats.badgeMat);
      emblem.name = `Phantom_Bulkhead_Emblem_${faceTag}`;
      if (faceTag === 'Rear') emblem.rotation.y = Math.PI;
      emblem.position.set(0, bulkheadY + bulkheadH * 0.2, bulkheadZ + fOff + (faceTag === 'Front' ? 0.01 : -0.01));
      cabin.add(emblem);
    }

    const bulkheadRail = new THREE.Mesh(
      createRoundedSectionGeo(interiorW * 0.94, 0.032, 0.082, 0.014, 0.005),
      mats.woodOrTrim,
    );
    bulkheadRail.name = 'Phantom_Bulkhead_Walnut_Rail';
    bulkheadRail.position.set(0, bulkheadY + bulkheadH * 0.5, bulkheadZ);
    cabin.add(bulkheadRail);

    // Flat Carpeted Rear Load Floor + Side Trim behind Bulkhead (Zero Rear Seats)
    const rearDeckFrontZ = bulkheadZ - 0.04;
    const rearDeckBackZ = contour.zDoorRear - 0.02;
    const rearDeckLen = Math.max(0.6, rearDeckFrontZ - rearDeckBackZ);
    const rearDeckMidZ = (rearDeckFrontZ + rearDeckBackZ) * 0.5;

    const rearLoadFloor = new THREE.Mesh(
      createRoundedSectionGeo(interiorW * 0.96, 0.036, rearDeckLen, 0.018, 0.006),
      mats.carpet,
    );
    rearLoadFloor.name = 'Phantom_Rear_Load_Floor';
    rearLoadFloor.position.set(0, floorY + 0.024, rearDeckMidZ);
    rearLoadFloor.receiveShadow = true;
    cabin.add(rearLoadFloor);

    for (const side of [-1, 1] as const) {
      const tag = side > 0 ? 'L' : 'R';
      const skidRail = new THREE.Mesh(
        createRoundedSectionGeo(0.024, 0.008, rearDeckLen * 0.86, 0.004, 0.002),
        mats.satinAlu,
      );
      skidRail.name = `Phantom_Rear_Load_Rail_${tag}`;
      skidRail.position.set(side * halfW * 0.44, floorY + 0.044, rearDeckMidZ);
      cabin.add(skidRail);

      const sideCarpetTrim = new THREE.Mesh(
        createRoundedSectionGeo(0.055, 0.24, rearDeckLen * 0.96, 0.014, 0.005),
        mats.carpet,
      );
      sideCarpetTrim.name = `Phantom_Rear_Side_Trim_${tag}`;
      sideCarpetTrim.position.set(side * (halfW - 0.025), floorY + 0.14, rearDeckMidZ);
      cabin.add(sideCarpetTrim);

      const sideCapping = new THREE.Mesh(
        createRoundedSectionGeo(0.058, 0.026, rearDeckLen * 0.94, 0.01, 0.004),
        mats.leatherSecondary,
      );
      sideCapping.name = `Phantom_Rear_Side_Capping_${tag}`;
      sideCapping.position.set(side * (halfW - 0.025), floorY + 0.265, rearDeckMidZ);
      cabin.add(sideCapping);
    }
  } else if (spec.id !== 'ferrari-roma') {
    const rearScale = spec.bodyType === 'coupe' || spec.bodyType === 'sports' ? 0.8 : 1.0;
    const rearSpread =
      spec.id === 'mercedes-maybach-gls' || spec.id === 'mercedes-s-class-julian'
        ? halfW * 0.46
        : halfW * 0.44;
    cabin.add(buildSeat(rearSpread, rearSeatZ, rearScale, spec.bodyType === 'suv' || spec.bodyType === 'sedan', 'Seat_RL'));
    cabin.add(buildSeat(-rearSpread, rearSeatZ, rearScale, spec.bodyType === 'suv' || spec.bodyType === 'sedan', 'Seat_RR'));

    if (spec.bodyType === 'sedan' || spec.bodyType === 'suv') {
      const rearConsole = new THREE.Mesh(
        createRoundedSectionGeo(0.26, 0.22, 0.45, 0.03, 0.01),
        mats.leatherSecondary,
      );
      rearConsole.position.set(0, floorY + 0.19, rearSeatZ);
      cabin.add(rearConsole);

      const rearWood = new THREE.Mesh(createRoundedSectionGeo(0.2, 0.018, 0.34, 0.01, 0.004), mats.woodOrTrim);
      rearWood.position.set(0, floorY + 0.308, rearSeatZ + 0.02);
      cabin.add(rearWood);
    }
  }

  // =========================================================================
  // 5. CONTOUR-FITTED PARCEL SHELF, HEADLINER, REAR-VIEW MIRROR & VISORS
  // =========================================================================
  if (spec.bodyType === 'sedan' || spec.bodyType === 'coupe') {
    const shelfZ = isPhantom ? contour.zDoorRear - 0.06 : rearSeatZ - 0.32;
    const shelf = new THREE.Mesh(createRoundedSectionGeo(interiorW * 0.9, 0.028, 0.34, 0.01, 0.004), mats.carpet);
    shelf.name = `${spec.id}_Parcel_Shelf`;
    shelf.position.set(0, beltY - 0.032, shelfZ);
    cabin.add(shelf);
  }

  const headlinerZMid = (contour.zRoofFront + contour.zRoofRear) * 0.5;
  const headlinerLen = Math.max(0.45, (contour.zRoofFront - contour.zRoofRear) * (isPhantom ? 0.94 : 0.86));
  const headlinerW = contour.cantrailX(1, headlinerZMid) * (isPhantom ? 1.84 : 1.72);
  const headliner = new THREE.Mesh(
    createRoundedSectionGeo(headlinerW, 0.018, headlinerLen, 0.01, 0.004),
    mats.carpet,
  );
  headliner.name = `${spec.id}_Cabin_Headliner`;
  headliner.position.set(0, roofY, headlinerZMid);
  cabin.add(headliner);

  const mirrorStem = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.075, 8), mats.darkTrim);
  mirrorStem.position.set(0, contour.yRoofFront - 0.055, contour.zRoofFront - 0.06);
  cabin.add(mirrorStem);

  const rvMirror = new THREE.Mesh(createRoundedSectionGeo(0.19, 0.05, 0.02, 0.012, 0.004), mats.glossBlack);
  rvMirror.name = `${spec.id}_Rearview_Mirror`;
  rvMirror.position.set(0, contour.yRoofFront - 0.09, contour.zRoofFront - 0.08);
  cabin.add(rvMirror);

  for (const vx of [-headlinerW * 0.27, headlinerW * 0.27]) {
    const visor = new THREE.Mesh(createRoundedSectionGeo(0.28, 0.018, 0.12, 0.008, 0.003), mats.carpet);
    visor.position.set(vx, contour.yRoofFront - 0.042, contour.zRoofFront - 0.08);
    visor.rotation.x = 0.24;
    cabin.add(visor);
  }

  // Rolls-Royce Starlight Headliner (96 warm champagne & cool crystal fibre-optic micro-stars)
  if (spec.id === 'rolls-royce-phantom') {
    const starGeo = new THREE.SphereGeometry(0.0045, 6, 6);
    const starPrimary = new THREE.InstancedMesh(starGeo, mats.ambientLed, 68);
    starPrimary.name = 'Phantom_Starlight_Headliner_Warm';
    const starAccent = new THREE.InstancedMesh(starGeo, mats.drlLed, 28);
    starAccent.name = 'Phantom_Starlight_Headliner_Crystal';
    const dummy = new THREE.Object3D();

    for (let i = 0; i < 68; i++) {
      const sx = ((Math.sin(i * 12.9898) * 43758.5453) % 1) * (headlinerW * 0.43);
      const sz = ((Math.sin(i * 78.233) * 19341.123) % 1) * (headlinerLen * 0.43);
      const sc = 0.75 + ((i * 7) % 5) * 0.14;
      dummy.position.set(sx, roofY - 0.013, headlinerZMid + sz);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      starPrimary.setMatrixAt(i, dummy.matrix);
    }
    starPrimary.instanceMatrix.needsUpdate = true;
    starPrimary.computeBoundingSphere();
    cabin.add(starPrimary);

    for (let i = 0; i < 28; i++) {
      const idx = i + 100;
      const sx = ((Math.sin(idx * 24.13) * 31942.7) % 1) * (headlinerW * 0.41);
      const sz = ((Math.sin(idx * 91.77) * 14821.9) % 1) * (headlinerLen * 0.41);
      const sc = 0.65 + ((i * 3) % 4) * 0.15;
      dummy.position.set(sx, roofY - 0.013, headlinerZMid + sz);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      starAccent.setMatrixAt(i, dummy.matrix);
    }
    starAccent.instanceMatrix.needsUpdate = true;
    starAccent.computeBoundingSphere();
    cabin.add(starAccent);
  }

  return { group: cabin, steeringWheel };
}
