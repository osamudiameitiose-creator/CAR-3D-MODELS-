import * as THREE from 'three';
import type { VehicleSpec } from '../types';

export interface VehicleContourHelper {
  frontWrap: number;
  rearWrap: number;
  frontSurfaceZ: (x: number, yNorm?: number) => number;
  rearSurfaceZ: (x: number, yNorm?: number) => number;
  sideHalfWAtZ: (z: number) => number;
  beltYAtZ: (z: number) => number;
  hoodSurfaceY: (x: number, z: number) => number;
  hoodPitchAt: (x: number, z: number) => number;
  rearDeckSurfaceY: (x: number, z: number) => number;
  cantrailX: (side: 1 | -1, z: number) => number;
  cantrailY: (z: number) => number;
  beltX: (side: 1 | -1, z: number) => number;
  sailPointAt: (side: 1 | -1, u: number, v: number) => {
    pos: THREE.Vector3;
    yaw: number;
  };
  zFrontArchRear: number;
  zRearArchFront: number;
  zDoorFront: number;
  zDoorRear: number;
  zWindshieldBase: number;
  zRoofFront: number;
  zRoofRear: number;
  zRearGlassEnd: number;
  yRoofFront: number;
  yRoofRear: number;
  roofWidth: number;
  frontAxleZ: number;
  rearAxleZ: number;
  archR: number;
}

export interface CrossSectionStation {
  zBase: number;
  yBot: number;
  yLowerCrease: number;
  yBelt: number;
  yShoulder: number;
  yDeckCenter: number;
  halfWBot: number;
  halfWCrease: number;
  halfWBelt: number;
  halfWShoulder: number;
  halfWDeck: number;
  wrapSign: -1 | 0 | 1;
  wrapDepth: number;
  wrapStrength: number;
  endRoundDrop: number;
}

/**
 * Computes shared 3D mathematical body & greenhouse contours so the body shell,
 * wraparound bumpers, curved doors, windows, pillars, grilles, lights, and badges fit 100% flush.
 */
export function createVehicleContour(spec: VehicleSpec): VehicleContourHelper {
  const d = spec.dimensions;
  const p = spec.bodyProfile;
  const halfL = d.length * 0.5;
  const halfW = d.width * 0.5;
  const frontAxleZ = halfL - d.frontOverhang;
  const rearAxleZ = frontAxleZ - d.wheelbase;
  const archR = d.wheelRadius * (spec.bodyType === 'sports' ? 1.11 : 1.15);

  const zFrontArchRear = frontAxleZ - archR * 0.98;
  const zRearArchFront = rearAxleZ + archR * 0.98;
  const zDoorFront = zFrontArchRear - 0.01;
  const zDoorRear = zRearArchFront + 0.01;

  const frontWrap =
    spec.id === 'rolls-royce-phantom'
      ? 0.095
      : spec.bodyType === 'suv'
        ? 0.13 + p.noseRake * 0.06
        : 0.125 + p.noseRake * 0.1;
  const rearWrap =
    spec.id === 'rolls-royce-phantom'
      ? 0.085
      : spec.bodyType === 'suv'
        ? 0.115 + p.fastbackFactor * 0.05
        : 0.11 + p.fastbackFactor * 0.085;

  const frontSurfaceZ = (x: number, yNorm = 0.5): number => {
    const nx = Math.min(1.05, Math.abs(x) / Math.max(0.2, halfW));
    const planCurve = frontWrap * Math.pow(nx, 2.05);
    const vFactor = Math.max(-0.2, Math.min(1, yNorm));
    const nosePull = vFactor > 0.55 ? (vFactor - 0.55) * (0.045 + p.noseRake * 0.085) : 0;
    const chinTuck = vFactor < 0.22 ? (0.22 - vFactor) * 0.06 : 0;
    return halfL - planCurve - nosePull - chinTuck;
  };

  const rearSurfaceZ = (x: number, yNorm = 0.5): number => {
    const nx = Math.min(1.05, Math.abs(x) / Math.max(0.2, halfW));
    const planCurve = rearWrap * Math.pow(nx, 2.05);
    const vFactor = Math.max(-0.2, Math.min(1, yNorm));
    const deckPull = vFactor > 0.65 ? (vFactor - 0.65) * (0.04 + p.fastbackFactor * 0.09) : 0;
    const diffuserTuck = vFactor < 0.25 ? (0.25 - vFactor) * 0.08 : 0;
    return -halfL + planCurve + deckPull + diffuserTuck;
  };

  const sideHalfWAtZ = (z: number): number => {
    let mult = 1.0;
    if (z > zFrontArchRear) {
      const df = Math.abs(z - frontAxleZ) / (archR * 1.15);
      if (df < 1) mult = Math.max(mult, 1 + 0.024 * (1 - df * df));
      if (z > frontAxleZ + archR * 0.35) {
        const tf = Math.min(
          1,
          (z - (frontAxleZ + archR * 0.35)) / Math.max(0.15, halfL - (frontAxleZ + archR * 0.35)),
        );
        mult *= 1 - tf * tf * (0.055 + 0.075 * p.noseRake);
      }
    }
    if (z < zRearArchFront + 0.25) {
      const haunchDist = Math.abs(z - rearAxleZ) / (archR * 1.45);
      const haunchBell = Math.max(0, 1 - haunchDist * haunchDist);
      mult = Math.max(mult, 1 + (p.rearHaunchFlare - 1) * (0.35 + 0.65 * haunchBell));
      if (z < rearAxleZ - archR * 0.3) {
        const tr = Math.min(1, (rearAxleZ - archR * 0.3 - z) / Math.max(0.15, rearAxleZ - archR * 0.3 + halfL));
        mult *= 1 - tr * tr * (0.055 + 0.055 * p.fastbackFactor);
      }
    }
    if (z >= zDoorRear && z <= zDoorFront && p.waistSculpt > 0.16) {
      const u = (z - zDoorRear) / Math.max(0.2, zDoorFront - zDoorRear);
      const pinch = Math.sin(u * Math.PI) * (p.waistSculpt - 0.14) * 0.12;
      mult *= 1 - pinch;
    }
    return halfW * mult;
  };

  const beltYAtZ = (z: number): number => {
    if (z >= zDoorFront) {
      const t = Math.min(1, (z - zDoorFront) / Math.max(0.1, halfL - zDoorFront));
      return d.beltlineY - Math.pow(t, 1.8) * (d.beltlineY - d.hoodHeightY) * 0.55;
    }
    if (z <= zDoorRear) {
      const t = Math.min(1, (zRearArchFront - z) / Math.max(0.1, zRearArchFront + halfL));
      return d.beltlineY + (spec.bodyType === 'suv' ? 0.01 : 0.025 * (1 - p.fastbackFactor)) * t;
    }
    const u = (z - zDoorRear) / Math.max(0.2, zDoorFront - zDoorRear);
    return d.beltlineY + (1 - u) * (spec.bodyType === 'sports' ? 0.018 : 0.008);
  };

  // Exact hood surface height matching Front_Clip cross-sections
  const fStart = zFrontArchRear - 0.035;
  const fEnd = halfL;
  const nosePow = THREE.MathUtils.lerp(2.7, 1.35, p.noseRake);

  const isPhantom = spec.id === 'rolls-royce-phantom';

  const hoodSurfaceY = (x: number, z: number): number => {
    const t = THREE.MathUtils.clamp((z - fStart) / Math.max(0.2, fEnd - fStart), 0, 1);
    const noseDrop = Math.pow(t, nosePow) * (d.beltlineY - d.hoodHeightY);
    const hoodArch = Math.sin(t * Math.PI) * p.hoodBulge;
    const endRound = t > 0.88 ? Math.pow((t - 0.88) / 0.12, 1.7) : 0;
    const yDeckCenter = d.beltlineY - noseDrop + hoodArch - endRound * (0.045 + 0.04 * p.noseRake);

    const noseTaper = t > 0.65 ? 1 - Math.pow((t - 0.65) / 0.35, 2) * (0.055 + 0.08 * p.noseRake) : 1.0;
    const tipSoftTuck = 1 - endRound * 0.045;
    const halfWDeck = halfW * 0.68 * noseTaper * tipSoftTuck;
    const halfWShoulder =
      halfW * 0.88 * noseTaper * (Math.abs(z - frontAxleZ) < archR * 1.14 ? 1.024 : 1.0) * tipSoftTuck;

    if (isPhantom) {
      const nx = THREE.MathUtils.clamp(Math.abs(x) / Math.max(0.1, halfWShoulder), 0, 1);
      const centerCrown = (1 - nx * nx) * 0.018 * Math.sin(Math.pow(t, 0.7) * Math.PI * 0.92 + 0.12);
      const shoulderRound = Math.pow(nx, 2.2) * 0.016;
      return yDeckCenter + centerCrown - shoulderRound;
    }

    const absX = Math.abs(x);
    const innerEdge = halfWDeck * 0.52;
    if (absX <= innerEdge) {
      const u = absX / Math.max(0.05, innerEdge);
      return THREE.MathUtils.lerp(yDeckCenter, yDeckCenter - 0.007, u * u);
    }
    const fenderWave = Math.sin(Math.pow(t, 0.78) * Math.PI);
    const yShoulder = yDeckCenter + p.frontFenderCrown * fenderWave - 0.011;
    const u = THREE.MathUtils.clamp((absX - innerEdge) / Math.max(0.05, halfWShoulder - innerEdge), 0, 1);
    return THREE.MathUtils.lerp(yDeckCenter - 0.007, yShoulder, u);
  };

  const hoodPitchAt = (x: number, z: number): number => {
    const dz = 0.04;
    const y1 = hoodSurfaceY(x, z - dz);
    const y2 = hoodSurfaceY(x, z + dz);
    return Math.atan2(y1 - y2, dz * 2);
  };

  // Exact rear deck height matching Rear_Clip cross-sections
  const rStart = -halfL;
  const rEnd = zRearArchFront + 0.035;
  const rearDeckSurfaceY = (x: number, z: number): number => {
    const t = THREE.MathUtils.clamp((z - rStart) / Math.max(0.2, rEnd - rStart), 0, 1);
    const endRound = t < 0.12 ? Math.pow((0.12 - t) / 0.12, 1.7) : 0;
    const tailSlope = Math.pow(1 - t, 1.65) * (spec.bodyType === 'suv' ? 0.075 : 0.06 + 0.14 * p.fastbackFactor);
    const yDeckCenter = d.beltlineY - tailSlope + (p.fastbackFactor > 0.6 ? 0.025 : 0.015) - endRound * 0.035;
    const nx = THREE.MathUtils.clamp(Math.abs(x) / Math.max(0.2, halfW * 0.72), 0, 1);
    return yDeckCenter - nx * nx * (isPhantom ? 0.024 : 0.014);
  };

  const roofWidth = d.width * d.cabinWidthRatio;
  const zWindshieldBase = zDoorFront + 0.02;
  const zRoofFront = zWindshieldBase - p.windshieldSpan;

  const rearEndMargin =
    spec.bodyType === 'suv'
      ? spec.id === 'lamborghini-urus'
        ? 0.24
        : spec.id === 'aston-martin-dbx'
          ? 0.21
          : 0.14
      : spec.bodyType === 'sedan'
        ? spec.id === 'rolls-royce-phantom'
          ? 0.86
          : 0.72
        : spec.id === 'bentley-continental-gt'
          ? 0.54
          : 0.46;

  const zRearGlassEnd = Math.min(zDoorRear - 0.16, -halfL + rearEndMargin);
  const zRoofRear = Math.min(zRoofFront - 0.48, zRearGlassEnd + p.rearGlassSpan);

  const yRoofFront = d.height - 0.032;
  const yRoofRear = d.height - (spec.bodyType === 'suv' ? 0.048 : 0.04 + p.fastbackFactor * 0.048);

  const cantrailY = (z: number): number => {
    const t = THREE.MathUtils.clamp((z - zRoofRear) / Math.max(0.2, zRoofFront - zRoofRear), 0, 1);
    return THREE.MathUtils.lerp(yRoofRear, yRoofFront, t) + Math.sin(t * Math.PI) * p.roofCrown * 0.24;
  };

  const cantrailX = (side: 1 | -1, z: number): number => {
    const t = THREE.MathUtils.clamp((z - zRoofRear) / Math.max(0.2, zRoofFront - zRoofRear), 0, 1);
    const planArch = 0.95 + Math.sin(t * Math.PI) * 0.05;
    const taperRear = t < 0.25 ? 1 - (0.25 - t) * 0.12 : 1;
    return side * roofWidth * 0.5 * planArch * taperRear;
  };

  const beltX = (side: 1 | -1, z: number): number => {
    return side * sideHalfWAtZ(z) * 0.975;
  };

  // Exact surface coordinates on the Rear C/D-Pillar Sail Panel
  const qFrontBotZ = zDoorRear + 0.008;
  const qBackBotZ = Math.min(qFrontBotZ - 0.08, zRearGlassEnd + (spec.bodyType === 'suv' ? 0.14 : 0.18));
  const qFrontTopZ = spec.bodyType === 'suv' ? qFrontBotZ - 0.02 : Math.min(qFrontBotZ - 0.02, zRoofRear + 0.34);
  const qBackTopZ = Math.min(qFrontTopZ - 0.06, zRoofRear + (spec.bodyType === 'suv' ? 0.14 : 0.12));

  const evalSail = (side: 1 | -1, u: number, v: number): THREE.Vector3 => {
    const zBot = THREE.MathUtils.lerp(zRearGlassEnd - 0.02, qBackBotZ, u);
    const zTop = THREE.MathUtils.lerp(zRoofRear - 0.01, qBackTopZ, u);
    const zW = THREE.MathUtils.lerp(zBot, zTop, v);

    const xRearEdgeBot = side * (sideHalfWAtZ(zRearGlassEnd) * 0.87);
    const xQuarterEdgeBot = beltX(side, qBackBotZ);
    const xBot = THREE.MathUtils.lerp(xRearEdgeBot, xQuarterEdgeBot, u);

    const xRearEdgeTop = cantrailX(side, zRoofRear);
    const xQuarterEdgeTop = cantrailX(side, qBackTopZ);
    const xTop = THREE.MathUtils.lerp(xRearEdgeTop, xQuarterEdgeTop, u);

    const yBot = beltYAtZ(zBot) - 0.024;
    const yTop = cantrailY(zTop) + 0.004;
    const xW = THREE.MathUtils.lerp(xBot, xTop, v);
    const yW = THREE.MathUtils.lerp(yBot, yTop, v);
    return new THREE.Vector3(xW + side * Math.sin(v * Math.PI) * 0.016, yW, zW);
  };

  const sailPointAt = (side: 1 | -1, u: number, v: number) => {
    const pos = evalSail(side, u, v);
    const du = evalSail(side, Math.min(1, u + 0.04), v).sub(evalSail(side, Math.max(0, u - 0.04), v));
    const yaw = Math.atan2(side * du.z, -Math.abs(du.x));
    return { pos, yaw };
  };

  return {
    frontWrap,
    rearWrap,
    frontSurfaceZ,
    rearSurfaceZ,
    sideHalfWAtZ,
    beltYAtZ,
    hoodSurfaceY,
    hoodPitchAt,
    rearDeckSurfaceY,
    cantrailX,
    cantrailY,
    beltX,
    sailPointAt,
    zFrontArchRear,
    zRearArchFront,
    zDoorFront,
    zDoorRear,
    zWindshieldBase,
    zRoofFront,
    zRoofRear,
    zRearGlassEnd,
    yRoofFront,
    yRoofRear,
    roofWidth,
    frontAxleZ,
    rearAxleZ,
    archR,
  };
}

/**
 * Generates a smooth, wraparound, outward-facing 17-point lofted BufferGeometry.
 */
export function createWraparoundLoftedGeometry(
  stations: CrossSectionStation[],
  halfWRef: number,
  capFront: boolean,
  capRear: boolean,
): THREE.BufferGeometry {
  const ringPoints = 17;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const zMin = stations[0].zBase;
  const zMax = stations[stations.length - 1].zBase;
  const zSpan = Math.max(0.001, zMax - zMin);

  for (let i = 0; i < stations.length; i++) {
    const s = stations[i];
    const vCoord = (s.zBase - zMin) / zSpan;

    const pts: [number, number][] = [
      [0, s.yDeckCenter],
      [s.halfWDeck * 0.52, s.yDeckCenter - 0.007],
      [s.halfWShoulder, s.yShoulder],
      [s.halfWBelt, s.yBelt],
      [s.halfWCrease, s.yLowerCrease],
      [s.halfWBot * 1.01, s.yBot + (s.yLowerCrease - s.yBot) * 0.45],
      [s.halfWBot * 0.94, s.yBot + (s.yLowerCrease - s.yBot) * 0.14],
      [s.halfWBot * 0.78, s.yBot],
      [0, s.yBot],
      [-s.halfWBot * 0.78, s.yBot],
      [-s.halfWBot * 0.94, s.yBot + (s.yLowerCrease - s.yBot) * 0.14],
      [-s.halfWBot * 1.01, s.yBot + (s.yLowerCrease - s.yBot) * 0.45],
      [-s.halfWCrease, s.yLowerCrease],
      [-s.halfWBelt, s.yBelt],
      [-s.halfWShoulder, s.yShoulder],
      [-s.halfWDeck * 0.52, s.yDeckCenter - 0.007],
      [-s.halfWDeck * 0.16, s.yDeckCenter],
    ];

    const hSpan = Math.max(0.05, s.yDeckCenter - s.yBot);
    for (let j = 0; j < ringPoints; j++) {
      const [px, py] = pts[j];
      const nx = Math.min(1.05, Math.abs(px) / Math.max(0.2, halfWRef));
      const lateralWrap = s.wrapDepth * s.wrapStrength * Math.pow(nx, 2.05);
      const yNorm = (py - s.yBot) / hSpan;
      const verticalCurve =
        s.endRoundDrop * (yNorm > 0.62 ? (yNorm - 0.62) * 1.4 : yNorm < 0.24 ? (0.24 - yNorm) * 1.6 : 0);
      const zOut = s.zBase - s.wrapSign * (lateralWrap + verticalCurve);
      positions.push(px, py, zOut);
      uvs.push(j / (ringPoints - 1), vCoord);
    }
  }

  for (let i = 0; i < stations.length - 1; i++) {
    for (let j = 0; j < ringPoints; j++) {
      const nextJ = (j + 1) % ringPoints;
      const a = i * ringPoints + j;
      const b = (i + 1) * ringPoints + j;
      const c = (i + 1) * ringPoints + nextJ;
      const d = i * ringPoints + nextJ;
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  if (capRear) {
    const baseIdx = positions.length / 3;
    const s0 = stations[0];
    const centerZ = s0.zBase - s0.wrapSign * s0.endRoundDrop * 0.12;
    positions.push(0, (s0.yBot + s0.yDeckCenter) * 0.48, centerZ);
    uvs.push(0.5, 0);
    for (let j = 0; j < ringPoints; j++) {
      const nextJ = (j + 1) % ringPoints;
      indices.push(baseIdx, j, nextJ);
    }
  }

  if (capFront) {
    const baseIdx = positions.length / 3;
    const sn = stations[stations.length - 1];
    const startOff = (stations.length - 1) * ringPoints;
    const centerZ = sn.zBase - sn.wrapSign * sn.endRoundDrop * 0.12;
    positions.push(0, (sn.yBot + sn.yDeckCenter) * 0.48, centerZ);
    uvs.push(0.5, 1);
    for (let j = 0; j < ringPoints; j++) {
      const nextJ = (j + 1) % ringPoints;
      indices.push(baseIdx, startOff + nextJ, startOff + j);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates an outward-facing (+Y normal unless flipped) smooth quad grid from a parametric evaluator.
 */
export function createParametricSurfaceGrid(
  zSteps: number,
  xSteps: number,
  evalVertex: (tx: number, tz: number) => [number, number, number],
  flipNormal = false,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iz = 0; iz <= zSteps; iz++) {
    const tz = iz / zSteps;
    for (let ix = 0; ix <= xSteps; ix++) {
      const tx = ix / xSteps;
      const [x, y, z] = evalVertex(tx, tz);
      positions.push(x, y, z);
      uvs.push(tx, tz);
    }
  }

  const rowStride = xSteps + 1;
  for (let iz = 0; iz < zSteps; iz++) {
    for (let ix = 0; ix < xSteps; ix++) {
      const a = iz * rowStride + ix;
      const b = (iz + 1) * rowStride + ix;
      const c = (iz + 1) * rowStride + (ix + 1);
      const d = iz * rowStride + (ix + 1);
      if (flipNormal) {
        indices.push(a, d, b);
        indices.push(b, d, c);
      } else {
        indices.push(a, b, d);
        indices.push(b, c, d);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Centers a BufferGeometry on its bounding-box centroid and assigns mesh.position
 * so Three.js sorts transparent glass layers accurately by world distance from camera.
 */
export function createCentroidSortedMesh(
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  name: string,
  renderOrder = 5,
): THREE.Mesh {
  geo.computeBoundingBox();
  const center = new THREE.Vector3();
  if (geo.boundingBox) {
    geo.boundingBox.getCenter(center);
    geo.translate(-center.x, -center.y, -center.z);
  }
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(center);
  mesh.name = name;
  mesh.renderOrder = renderOrder;
  return mesh;
}

/**
 * Builds a closed, beveled 3D curved side panel (door skin or sail panel)
 * spanned between front/rear Z and bottom/top Y along exact body/greenhouse splines.
 */
export function createCurvedSidePanelGeometry(
  side: 1 | -1,
  uSteps: number,
  vSteps: number,
  thickness: number,
  evalOuter: (u: number, v: number) => [number, number, number],
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const stride = vSteps + 1;
  const gridVerts = (uSteps + 1) * (vSteps + 1);

  for (let layer = 0; layer < 2; layer++) {
    const offset = layer === 0 ? 0 : -side * thickness;
    for (let iu = 0; iu <= uSteps; iu++) {
      const u = iu / uSteps;
      for (let iv = 0; iv <= vSteps; iv++) {
        const v = iv / vSteps;
        const [x, y, z] = evalOuter(u, v);
        positions.push(x + offset, y, z);
        uvs.push(u, v);
      }
    }
  }

  const pushTri = (i0: number, i1: number, i2: number, outwardFlip: boolean) => {
    if (outwardFlip) {
      indices.push(i0, i2, i1);
    } else {
      indices.push(i0, i1, i2);
    }
  };

  const flipOuter = side > 0;
  for (let iu = 0; iu < uSteps; iu++) {
    for (let iv = 0; iv < vSteps; iv++) {
      const a = iu * stride + iv;
      const b = (iu + 1) * stride + iv;
      const c = (iu + 1) * stride + (iv + 1);
      const d = iu * stride + (iv + 1);
      pushTri(a, b, d, flipOuter);
      pushTri(b, c, d, flipOuter);

      const ia = gridVerts + a;
      const ib = gridVerts + b;
      const ic = gridVerts + c;
      const id = gridVerts + d;
      pushTri(ia, ib, id, !flipOuter);
      pushTri(ib, ic, id, !flipOuter);
    }
  }

  const stitchEdge = (ringA: number[], ringB: number[], flip: boolean) => {
    for (let k = 0; k < ringA.length - 1; k++) {
      const a = ringA[k];
      const b = ringA[k + 1];
      const c = ringB[k + 1];
      const d = ringB[k];
      pushTri(a, b, d, flip);
      pushTri(b, c, d, flip);
    }
  };

  const botOut: number[] = [];
  const botIn: number[] = [];
  const topOut: number[] = [];
  const topIn: number[] = [];
  for (let iu = 0; iu <= uSteps; iu++) {
    botOut.push(iu * stride);
    botIn.push(gridVerts + iu * stride);
    topOut.push(iu * stride + vSteps);
    topIn.push(gridVerts + iu * stride + vSteps);
  }
  stitchEdge(botOut, botIn, side < 0);
  stitchEdge(topOut, topIn, side > 0);

  const rearOut: number[] = [];
  const rearIn: number[] = [];
  const frontOut: number[] = [];
  const frontIn: number[] = [];
  for (let iv = 0; iv <= vSteps; iv++) {
    rearOut.push(iv);
    rearIn.push(gridVerts + iv);
    frontOut.push(uSteps * stride + iv);
    frontIn.push(gridVerts + uSteps * stride + iv);
  }
  stitchEdge(rearOut, rearIn, side > 0);
  stitchEdge(frontOut, frontIn, side < 0);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a rounded-rectangle ExtrudeGeometry (width W, height H, radius R, depth D) centered on (0,0,0).
 */
export function createRoundedSectionGeo(
  width: number,
  height: number,
  depth: number,
  radius: number,
  bevel = 0.005,
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const rr = Math.min(radius, hw * 0.46, hh * 0.46);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + rr, -hh);
  shape.lineTo(hw - rr, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + rr);
  shape.lineTo(hw, hh - rr);
  shape.quadraticCurveTo(hw, hh, hw - rr, hh);
  shape.lineTo(-hw + rr, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - rr);
  shape.lineTo(-hw, -hh + rr);
  shape.quadraticCurveTo(-hw, -hh, -hw + rr, -hh);

  const bSize = Math.min(bevel, rr * 0.55);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bSize > 0.0005,
    bevelSegments: 2,
    bevelSize: bSize,
    bevelThickness: bSize,
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

/**
 * Bends any BufferGeometry along X so it seats flush onto the vehicle's curved front or rear bumper arc.
 */
export function bendGeoToSurface(
  geo: THREE.BufferGeometry,
  contour: VehicleContourHelper,
  isFront: boolean,
  yNorm: number,
  xWorldOffset = 0,
  zOffset = 0,
): THREE.BufferGeometry {
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vz = pos.getZ(i);
    const surfZ = isFront
      ? contour.frontSurfaceZ(vx + xWorldOffset, yNorm)
      : contour.rearSurfaceZ(vx + xWorldOffset, yNorm);
    pos.setZ(i, surfZ + vz + zOffset);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}
