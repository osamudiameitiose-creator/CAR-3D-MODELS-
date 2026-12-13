import * as THREE from 'three';
import { assembleVehicle, type VehicleBuildOptions } from '../components/VehicleAssembler';
import { createRoundedSectionGeo, createVehicleContour } from '../kit/contour';
import type { VehicleAssetHandle, VehicleSpec } from '../types';

export const BENTLEY_CONTINENTAL_GT_SPEC: VehicleSpec = {
  id: 'bentley-continental-gt',
  index: 2,
  name: 'Bentley Continental GT',
  marque: 'Bentley',
  modelCode: 'Mulliner W12',
  category: 'Grand Tourer',
  role: 'garage',
  plateText: 'CE · 002',
  badgeKey: 'bentley-continental-gt',
  dimensions: {
    length: 4.85,
    width: 1.966,
    height: 1.405,
    wheelbase: 2.851,
    frontOverhang: 0.92,
    rearOverhang: 1.079,
    trackFront: 1.672,
    trackRear: 1.664,
    wheelRadius: 0.355,
    wheelWidth: 0.285,
    rimRatio: 0.71,
    groundClearance: 0.132,
    beltlineY: 0.96,
    hoodHeightY: 0.88,
    cabinWidthRatio: 0.76,
  },
  bodyProfile: {
    noseRake: 0.38,
    frontFenderCrown: 0.032,
    hoodBulge: 0.025,
    rearHaunchFlare: 1.055,
    fastbackFactor: 0.72,
    roofCrown: 0.034,
    windshieldSpan: 0.78,
    rearGlassSpan: 0.92,
    waistSculpt: 0.22,
    angularFacets: false,
    rearWordmark: 'BENTLEY',
    modelLettering: 'CONTINENTAL GT',
  },
  bodyType: 'coupe',
  doorCount: 2,
  hasHoodOrnament: 'none',
  caliperColor: '#b91c1c',
  interiorPrimaryColor: '#8b512c',
  interiorSecondaryColor: '#1f1612',
  woodOrCarbonTrim: 'walnut',
  ambientGlowColor: '#fbbf24',
  grilleStyle: 'matrix-mesh',
  rimStyle: 'bentley-ten-spoke',
  headlightStyle: 'quad-crystal',
  taillightStyle: 'elliptical-ring',
  swatches: [
    { name: 'Verdant Racing Green', hex: '#133025', metalness: 0.82, roughness: 0.17, clearcoat: 1.0 },
    { name: 'Glacier White', hex: '#eef1f5', metalness: 0.32, roughness: 0.12, clearcoat: 1.0 },
    { name: 'Anthracite Metallic', hex: '#282c34', metalness: 0.88, roughness: 0.15, clearcoat: 1.0 },
  ],
  defaultSwatchIndex: 0,
  summary: 'Two-door Mulliner grand tourer with diamond matrix grille, quad crystal-cut circular headlamps, sculpted rear haunches, and saddle leather cockpit.',
};

export function buildBentleyContinentalGT(options: VehicleBuildOptions = {}): VehicleAssetHandle {
  return assembleVehicle(BENTLEY_CONTINENTAL_GT_SPEC, {
    ...options,
    addCustomAccents: ({ bodyGroup }, spec, mats) => {
      const d = spec.dimensions;
      const contour = createVehicleContour(spec);
      for (const side of [-1, 1] as const) {
        const tag = side > 0 ? 'L' : 'R';
        const vz = d.wheelbase * 0.5 - 0.5;
        const vx = side * (contour.sideHalfWAtZ(vz) * 0.99);
        const vy = d.groundClearance + 0.34;

        // Sculpted Rounded Mulliner Fender Vent + Chrome Spear
        const ventBacking = new THREE.Mesh(
          createRoundedSectionGeo(0.016, 0.048, 0.155, 0.016, 0.004),
          mats.glossBlack,
        );
        ventBacking.name = `${spec.id}_Fender_Vent_Backing_${tag}`;
        ventBacking.position.set(vx, vy, vz);
        bodyGroup.add(ventBacking);

        const ventFin = new THREE.Mesh(
          createRoundedSectionGeo(0.018, 0.016, 0.13, 0.006, 0.003),
          mats.chrome,
        );
        ventFin.name = `${spec.id}_Fender_Vent_Chrome_${tag}`;
        ventFin.position.set(vx + side * 0.002, vy, vz);
        bodyGroup.add(ventFin);

        // Curved Lower Chrome Coach Spear running flush along door lower crease
        const sPts: THREE.Vector3[] = [];
        for (let k = 0; k <= 8; k++) {
          const u = k / 8;
          const sz = THREE.MathUtils.lerp(-d.wheelbase * 0.24, d.wheelbase * 0.28, u);
          const tuck = u === 0 || u === 1 ? 0.972 : 0.99;
          sPts.push(new THREE.Vector3(side * (contour.sideHalfWAtZ(sz) * tuck), d.groundClearance + 0.145, sz));
        }
        const spear = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sPts), 14, 0.0065, 6, false),
          mats.chrome,
        );
        spear.name = `${spec.id}_Side_Spear_${tag}`;
        bodyGroup.add(spear);
      }
    },
  });
}
