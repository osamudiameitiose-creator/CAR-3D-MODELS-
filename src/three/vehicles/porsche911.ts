import * as THREE from 'three';
import { assembleVehicle, type VehicleBuildOptions } from '../components/VehicleAssembler';
import { createRoundedSectionGeo, createVehicleContour } from '../kit/contour';
import type { VehicleAssetHandle, VehicleSpec } from '../types';

export const PORSCHE_911_SPEC: VehicleSpec = {
  id: 'porsche-911',
  index: 6,
  name: 'Porsche 911',
  marque: 'Porsche',
  modelCode: '992 Carrera S / Turbo',
  category: 'Sports Car',
  role: 'garage',
  plateText: 'CE · 006',
  badgeKey: 'porsche-911',
  dimensions: {
    length: 4.519,
    width: 1.852,
    height: 1.3,
    wheelbase: 2.45,
    frontOverhang: 0.99,
    rearOverhang: 1.079,
    trackFront: 1.589,
    trackRear: 1.557,
    wheelRadius: 0.34,
    wheelWidth: 0.275,
    rimRatio: 0.73,
    groundClearance: 0.115,
    beltlineY: 0.87,
    hoodHeightY: 0.72,
    cabinWidthRatio: 0.74,
  },
  bodyProfile: {
    noseRake: 0.92,
    frontFenderCrown: 0.075,
    hoodBulge: 0.0,
    rearHaunchFlare: 1.06,
    fastbackFactor: 0.96,
    roofCrown: 0.04,
    windshieldSpan: 0.88,
    rearGlassSpan: 1.05,
    waistSculpt: 0.26,
    angularFacets: false,
    rearWordmark: 'PORSCHE',
    modelLettering: '911 Carrera S',
  },
  bodyType: 'sports',
  doorCount: 2,
  hasHoodOrnament: 'none',
  caliperColor: '#eab308',
  interiorPrimaryColor: '#1f232a',
  interiorSecondaryColor: '#8c2020',
  woodOrCarbonTrim: 'carbon',
  ambientGlowColor: '#facc15',
  grilleStyle: 'porsche-intake',
  rimStyle: 'porsche-y-spoke',
  headlightStyle: 'porsche-oval',
  taillightStyle: 'porsche-lightbar',
  swatches: [
    { name: 'GT Silver Metallic', hex: '#9ea5ae', metalness: 0.88, roughness: 0.15, clearcoat: 1.0 },
    { name: 'Guards Red', hex: '#b91c1c', metalness: 0.35, roughness: 0.14, clearcoat: 1.0 },
    { name: 'Gentian Blue Metallic', hex: '#142f59', metalness: 0.82, roughness: 0.16, clearcoat: 1.0 },
  ],
  defaultSwatchIndex: 0,
  summary: 'Iconic 992 rear-engine flyline featuring sloping frunk between raised front fenders, 4-point PDLS+ oval headlamps, yellow ceramic brakes, and full-width rear lightbar.',
};

export function buildPorsche911(options: VehicleBuildOptions = {}): VehicleAssetHandle {
  return assembleVehicle(PORSCHE_911_SPEC, {
    ...options,
    addCustomAccents: ({ trunkGroup }, spec, mats) => {
      const contour = createVehicleContour(spec);
      // Signature 992 Rear Engine Decklid Cooling Louvers seated flush on curved Trunk lid
      const lz = contour.zRearGlassEnd - 0.14;
      for (let i = -4; i <= 4; i++) {
        const lx = i * 0.062;
        const deckY = contour.rearDeckSurfaceY(lx, lz);
        const louver = new THREE.Mesh(
          createRoundedSectionGeo(0.014, 0.012, 0.24, 0.005, 0.002),
          i === 0 ? mats.brakeLightLed : mats.glossBlack,
        );
        louver.name = `${spec.id}_Decklid_Louver_${i + 4}`;
        louver.position.set(
          lx - trunkGroup.position.x,
          deckY + 0.004 - trunkGroup.position.y,
          lz - trunkGroup.position.z,
        );
        louver.rotation.x = 0.22;
        trunkGroup.add(louver);
      }
    },
  });
}
