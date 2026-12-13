import * as THREE from 'three';
import { assembleVehicle, type VehicleBuildOptions } from '../components/VehicleAssembler';
import { createRoundedSectionGeo, createVehicleContour } from '../kit/contour';
import type { VehicleAssetHandle, VehicleSpec } from '../types';

export const BMW_7_SERIES_SPEC: VehicleSpec = {
  id: 'bmw-7-series',
  index: 5,
  name: 'BMW 7 Series',
  marque: 'BMW',
  modelCode: '760i xDrive (G70)',
  category: 'Ultra-Luxury Saloon',
  role: 'garage',
  plateText: 'CE · 005',
  badgeKey: 'bmw-7-series',
  dimensions: {
    length: 5.391,
    width: 1.95,
    height: 1.544,
    wheelbase: 3.215,
    frontOverhang: 0.94,
    rearOverhang: 1.236,
    trackFront: 1.662,
    trackRear: 1.646,
    wheelRadius: 0.365,
    wheelWidth: 0.265,
    rimRatio: 0.72,
    groundClearance: 0.145,
    beltlineY: 1.07,
    hoodHeightY: 1.0,
    cabinWidthRatio: 0.8,
  },
  bodyProfile: {
    noseRake: 0.08,
    frontFenderCrown: 0.014,
    hoodBulge: 0.022,
    rearHaunchFlare: 1.02,
    fastbackFactor: 0.28,
    roofCrown: 0.032,
    windshieldSpan: 0.75,
    rearGlassSpan: 0.68,
    waistSculpt: 0.12,
    angularFacets: false,
    rearWordmark: 'BMW 760i',
    modelLettering: '760i xDrive',
  },
  bodyType: 'sedan',
  doorCount: 4,
  hasHoodOrnament: 'none',
  caliperColor: '#1d4ed8',
  interiorPrimaryColor: '#c9a67d',
  interiorSecondaryColor: '#191c22',
  woodOrCarbonTrim: 'piano-black',
  ambientGlowColor: '#38bdf8',
  grilleStyle: 'bmw-kidney',
  rimStyle: 'bmw-aero-star',
  headlightStyle: 'bmw-split',
  taillightStyle: 'bmw-l-blade',
  swatches: [
    { name: 'Tanzanite Blue Metallic', hex: '#132445', metalness: 0.84, roughness: 0.16, clearcoat: 1.0 },
    { name: 'Oxide Grey Metallic', hex: '#5f6368', metalness: 0.86, roughness: 0.15, clearcoat: 1.0 },
    { name: 'Brooklyn Grey', hex: '#7c828a', metalness: 0.55, roughness: 0.17, clearcoat: 1.0 },
  ],
  defaultSwatchIndex: 0,
  summary: 'Monolithic G70 executive saloon with illuminated-surround twin kidney grille, split crystal DRL headlamps, Hofmeister kink chrome trim, and curved cockpit display.',
};

export function buildBMW7Series(options: VehicleBuildOptions = {}): VehicleAssetHandle {
  return assembleVehicle(BMW_7_SERIES_SPEC, {
    ...options,
    addCustomAccents: ({ bodyGroup }, spec, mats) => {
      const d = spec.dimensions;
      const contour = createVehicleContour(spec);
      for (const side of [-1, 1] as const) {
        const tag = side > 0 ? 'L' : 'R';
        // Signature Hofmeister Kink chrome frame tucked flush on rear C-pillar edge
        const z0 = contour.zRearGlassEnd + 0.12;
        const z1 = contour.zRoofRear + 0.06;
        const kinkCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(contour.beltX(side, z0), contour.beltYAtZ(z0) + 0.015, z0),
          new THREE.Vector3(contour.beltX(side, z0) * 0.94, contour.beltYAtZ(z0) + 0.14, z0 - 0.04),
          new THREE.Vector3(contour.cantrailX(side, z1), contour.cantrailY(z1) - 0.03, z1),
        ]);
        const kink = new THREE.Mesh(new THREE.TubeGeometry(kinkCurve, 10, 0.011, 8, false), mats.chrome);
        kink.name = `${spec.id}_Hofmeister_Kink_${tag}`;
        bodyGroup.add(kink);

        // G70 Lower Front Bumper Air-Curtain Trim Pods
        const acX = side * (d.width * 0.36);
        const acZ = contour.frontSurfaceZ(acX, 0.32) - 0.004;
        const airCurtain = new THREE.Mesh(
          createRoundedSectionGeo(0.16, 0.12, 0.032, 0.018, 0.004),
          mats.glossBlack,
        );
        airCurtain.name = `${spec.id}_Front_Air_Curtain_${tag}`;
        airCurtain.position.set(acX, d.groundClearance + 0.17, acZ);
        airCurtain.rotation.y = side * 0.25;
        bodyGroup.add(airCurtain);
      }
    },
  });
}
