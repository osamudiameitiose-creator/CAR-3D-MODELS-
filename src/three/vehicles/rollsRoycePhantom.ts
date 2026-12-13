import * as THREE from 'three';
import { createVehicleContour } from '../kit/contour';
import { assembleVehicle, type VehicleBuildOptions } from '../components/VehicleAssembler';
import type { VehicleAssetHandle, VehicleSpec } from '../types';

export const ROLLS_ROYCE_PHANTOM_SPEC: VehicleSpec = {
  id: 'rolls-royce-phantom',
  index: 1,
  name: 'Rolls-Royce Phantom',
  marque: 'Rolls-Royce',
  modelCode: 'Series II Extended',
  category: 'Ultra-Luxury Saloon',
  role: 'garage',
  plateText: 'CE · 001',
  badgeKey: 'rolls-royce-phantom',
  dimensions: {
    length: 5.762,
    width: 2.018,
    height: 1.646,
    wheelbase: 3.552,
    frontOverhang: 0.94,
    rearOverhang: 1.27,
    trackFront: 1.69,
    trackRear: 1.71,
    wheelRadius: 0.375,
    wheelWidth: 0.275,
    rimRatio: 0.72,
    groundClearance: 0.155,
    beltlineY: 1.12,
    hoodHeightY: 1.08,
    cabinWidthRatio: 0.8,
  },
  bodyProfile: {
    noseRake: 0.05,
    frontFenderCrown: 0.022,
    hoodBulge: 0.036,
    rearHaunchFlare: 1.012,
    fastbackFactor: 0.06,
    roofCrown: 0.052,
    windshieldSpan: 0.68,
    rearGlassSpan: 0.56,
    waistSculpt: 0.06,
    angularFacets: false,
    rearWordmark: 'ROLLS-ROYCE',
    modelLettering: 'PHANTOM',
  },
  bodyType: 'sedan',
  doorCount: 4,
  driveSide: 'RHD',
  suicideRearDoors: true,
  hasHoodOrnament: 'ecstasy',
  caliperColor: '#1f2937',
  interiorPrimaryColor: '#e8dccb',
  interiorSecondaryColor: '#2a201b',
  woodOrCarbonTrim: 'walnut',
  ambientGlowColor: '#fde68a',
  grilleStyle: 'pantheon',
  rimStyle: 'rr-dish',
  headlightStyle: 'rectangular-laser',
  taillightStyle: 'vertical-jewel',
  swatches: [
    { name: 'Midnight Sapphire', hex: '#131d33', secondaryHex: '#cbd5e1', metalness: 0.82, roughness: 0.16, clearcoat: 1.0 },
    { name: 'English White', hex: '#eaecf0', secondaryHex: '#15181e', metalness: 0.3, roughness: 0.14, clearcoat: 1.0 },
    { name: 'Bespoke Emerald', hex: '#0d2b22', secondaryHex: '#d6cbb5', metalness: 0.8, roughness: 0.18, clearcoat: 1.0 },
  ],
  defaultSwatchIndex: 0,
  summary: 'RHD Series II Extended saloon with body-coloured arched roof, illuminated Pantheon grille, retractable Spirit of Ecstasy, 68° coach doors with umbrellas, Starlight headliner, and recessed boot.',
};

export function buildRollsRoycePhantom(options: VehicleBuildOptions = {}): VehicleAssetHandle {
  return assembleVehicle(ROLLS_ROYCE_PHANTOM_SPEC, {
    ...options,
    addCustomAccents: ({ bodyGroup }, spec, mats) => {
      const d = spec.dimensions;
      const contour = createVehicleContour(spec);
      // Signature hand-painted silver coachline following curved body flank + flush C-pillar RR plaque
      for (const side of [-1, 1] as const) {
        const tag = side > 0 ? 'L' : 'R';
        const pts: THREE.Vector3[] = [];
        for (let k = 0; k <= 12; k++) {
          const z = THREE.MathUtils.lerp(-d.length * 0.36, d.length * 0.4, k / 12);
          pts.push(new THREE.Vector3(side * (contour.sideHalfWAtZ(z) * 0.992), contour.beltYAtZ(z) - 0.072, z));
        }
        const coachline = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.005, 6, false),
          mats.chrome,
        );
        coachline.name = `${spec.id}_Coachline_${tag}`;
        bodyGroup.add(coachline);

        const sail = contour.sailPointAt(side, 0.62, 0.56);
        const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.052, 0.052), mats.badgeMat);
        plaque.name = `${spec.id}_C_Pillar_Plaque_${tag}`;
        plaque.position.set(
          sail.pos.x + Math.sin(sail.yaw) * 0.008,
          sail.pos.y,
          sail.pos.z + Math.cos(sail.yaw) * 0.008,
        );
        plaque.rotation.y = sail.yaw;
        bodyGroup.add(plaque);
      }
    },
  });
}
