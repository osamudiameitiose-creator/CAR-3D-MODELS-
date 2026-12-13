import * as THREE from 'three';
import { assembleVehicle, type VehicleBuildOptions } from '../components/VehicleAssembler';
import { createRoundedSectionGeo, createVehicleContour } from '../kit/contour';
import type { VehicleAssetHandle, VehicleSpec } from '../types';

export const RANGE_ROVER_AUTOBIOGRAPHY_SPEC: VehicleSpec = {
  id: 'range-rover-autobiography',
  index: 4,
  name: 'Range Rover Autobiography',
  marque: 'Land Rover',
  modelCode: 'L460 Long Wheelbase',
  category: 'Flagship SUV',
  role: 'garage',
  plateText: 'CE · 004',
  badgeKey: 'range-rover-autobiography',
  dimensions: {
    length: 5.252,
    width: 2.047,
    height: 1.87,
    wheelbase: 3.197,
    frontOverhang: 0.91,
    rearOverhang: 1.145,
    trackFront: 1.702,
    trackRear: 1.704,
    wheelRadius: 0.415,
    wheelWidth: 0.285,
    rimRatio: 0.71,
    groundClearance: 0.22,
    beltlineY: 1.26,
    hoodHeightY: 1.22,
    cabinWidthRatio: 0.83,
  },
  bodyProfile: {
    noseRake: 0.12,
    frontFenderCrown: 0.015,
    hoodBulge: 0.01,
    rearHaunchFlare: 1.008,
    fastbackFactor: 0.18,
    roofCrown: 0.022,
    windshieldSpan: 0.66,
    rearGlassSpan: 0.48,
    waistSculpt: 0.06,
    angularFacets: false,
    rearWordmark: 'RANGE ROVER',
    modelLettering: 'AUTOBIOGRAPHY',
  },
  bodyType: 'suv',
  doorCount: 4,
  hasHoodOrnament: 'none',
  caliperColor: '#1f2937',
  interiorPrimaryColor: '#d9ccb9',
  interiorSecondaryColor: '#252321',
  woodOrCarbonTrim: 'walnut',
  ambientGlowColor: '#e2e8f0',
  grilleStyle: 'range-atlas',
  rimStyle: 'rr-autobiography',
  headlightStyle: 'slim-digital',
  taillightStyle: 'vertical-hidden-blade',
  swatches: [
    { name: 'Belgravia Green & Narvik Roof', hex: '#142c24', metalness: 0.78, roughness: 0.18, clearcoat: 1.0 },
    { name: 'Charente Grey', hex: '#484d54', metalness: 0.85, roughness: 0.16, clearcoat: 1.0 },
    { name: 'Batumi Gold', hex: '#8b7a5e', metalness: 0.82, roughness: 0.19, clearcoat: 1.0 },
  ],
  defaultSwatchIndex: 0,
  summary: 'Reductive L460 flagship SUV featuring a floating gloss-black roofline, satin-atlas grille, hidden-until-lit vertical tail blades, and semi-aniline leather suite.',
};

export function buildRangeRoverAutobiography(options: VehicleBuildOptions = {}): VehicleAssetHandle {
  return assembleVehicle(RANGE_ROVER_AUTOBIOGRAPHY_SPEC, {
    ...options,
    addCustomAccents: ({ bodyGroup }, spec, mats) => {
      const d = spec.dimensions;
      const contour = createVehicleContour(spec);
      for (const side of [-1, 1] as const) {
        const tag = side > 0 ? 'L' : 'R';
        const gz = d.wheelbase * 0.5 - 0.48;
        const gx = side * (contour.sideHalfWAtZ(gz) * 0.99);
        const gy = d.beltlineY - 0.25;

        // Flush sculpted satin-atlas Range Rover side gill + inner recessed louvers
        const gill = new THREE.Mesh(
          createRoundedSectionGeo(0.015, 0.34, 0.092, 0.018, 0.004),
          mats.satinAlu,
        );
        gill.name = `${spec.id}_Side_Gill_${tag}`;
        gill.position.set(gx, gy, gz);
        bodyGroup.add(gill);

        const gillCore = new THREE.Mesh(
          createRoundedSectionGeo(0.016, 0.28, 0.056, 0.012, 0.002),
          mats.glossBlack,
        );
        gillCore.name = `${spec.id}_Side_Gill_Core_${tag}`;
        gillCore.position.set(gx + side * 0.002, gy, gz);
        bodyGroup.add(gillCore);
      }

      // Iconic L460 Gloss-Black Tailgate Light Finisher connecting the vertical tail blades
      const bridgeY = d.beltlineY - 0.06;
      const finPts: THREE.Vector3[] = [];
      for (let k = 0; k <= 12; k++) {
        const fx = ((k / 12) * 2 - 1) * d.width * 0.405;
        finPts.push(new THREE.Vector3(fx, bridgeY, contour.rearSurfaceZ(fx, 0.72) - 0.002));
      }
      const tailFinisher = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(finPts), 16, 0.022, 8, false),
        mats.glossBlack,
      );
      tailFinisher.name = `${spec.id}_Tailgate_Black_Bridge`;
      bodyGroup.add(tailFinisher);
    },
  });
}
