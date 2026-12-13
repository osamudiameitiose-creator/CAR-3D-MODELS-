import * as THREE from 'three';
import { assembleVehicle, type VehicleBuildOptions } from '../components/VehicleAssembler';
import { createVehicleContour } from '../kit/contour';
import type { VehicleAssetHandle, VehicleSpec } from '../types';

export const FERRARI_ROMA_SPEC: VehicleSpec = {
  id: 'ferrari-roma',
  index: 7,
  name: 'Ferrari Roma',
  marque: 'Ferrari',
  modelCode: 'F169 V8 Twin-Turbo',
  category: 'Grand Tourer',
  role: 'garage',
  plateText: 'CE · 007',
  badgeKey: 'ferrari-roma',
  dimensions: {
    length: 4.656,
    width: 1.974,
    height: 1.301,
    wheelbase: 2.67,
    frontOverhang: 0.995,
    rearOverhang: 0.991,
    trackFront: 1.652,
    trackRear: 1.679,
    wheelRadius: 0.345,
    wheelWidth: 0.285,
    rimRatio: 0.72,
    groundClearance: 0.115,
    beltlineY: 0.88,
    hoodHeightY: 0.74,
    cabinWidthRatio: 0.73,
  },
  bodyProfile: {
    noseRake: 0.88,
    frontFenderCrown: 0.048,
    hoodBulge: 0.032,
    rearHaunchFlare: 1.05,
    fastbackFactor: 0.88,
    roofCrown: 0.035,
    windshieldSpan: 0.92,
    rearGlassSpan: 0.96,
    waistSculpt: 0.28,
    angularFacets: false,
    rearWordmark: 'FERRARI',
    modelLettering: 'Roma',
  },
  bodyType: 'sports',
  doorCount: 2,
  hasHoodOrnament: 'none',
  caliperColor: '#dc2626',
  interiorPrimaryColor: '#8d2f22',
  interiorSecondaryColor: '#16181c',
  woodOrCarbonTrim: 'carbon',
  ambientGlowColor: '#ef4444',
  grilleStyle: 'roma-perforated',
  rimStyle: 'ferrari-twin-five',
  headlightStyle: 'roma-slash',
  taillightStyle: 'roma-quad-blade',
  swatches: [
    { name: 'Rosso Corsa', hex: '#b31414', metalness: 0.42, roughness: 0.12, clearcoat: 1.0 },
    { name: 'Grigio Titanio', hex: '#7e848d', metalness: 0.88, roughness: 0.15, clearcoat: 1.0 },
    { name: 'Blu Tour de France', hex: '#132752', metalness: 0.82, roughness: 0.16, clearcoat: 1.0 },
  ],
  defaultSwatchIndex: 0,
  summary: 'Front-mid V8 grand tourer sculpted with a shark-nose perforated grille, bisected LED headlamps, Scuderia fender shields, and quad linear taillight blades.',
};

export function buildFerrariRoma(options: VehicleBuildOptions = {}): VehicleAssetHandle {
  return assembleVehicle(FERRARI_ROMA_SPEC, {
    ...options,
    addCustomAccents: ({ bodyGroup, trunkGroup }, spec, mats) => {
      const d = spec.dimensions;
      const contour = createVehicleContour(spec);
      // Carbon Lower Aero Sill Skirts tucked cleanly at front/rear wheelhouse edges
      for (const side of [-1, 1] as const) {
        const tag = side > 0 ? 'L' : 'R';
        const pts: THREE.Vector3[] = [];
        for (let k = 0; k <= 8; k++) {
          const u = k / 8;
          const z = THREE.MathUtils.lerp(-0.56, 0.56, u);
          const tuck = u === 0 || u === 1 ? 0.945 : 0.97;
          pts.push(new THREE.Vector3(side * (contour.sideHalfWAtZ(z) * tuck), d.groundClearance + 0.045, z));
        }
        const skirt = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.019, 8, false),
          mats.carbon,
        );
        skirt.name = `${spec.id}_Carbon_Skirt_${tag}`;
        bodyGroup.add(skirt);
      }

      // Integrated Rear Active Aero Carbon Lip attached cleanly to Trunk trailing edge
      const lipPts: THREE.Vector3[] = [];
      for (let k = 0; k <= 10; k++) {
        const nx = (k / 10) * 2 - 1;
        const lx = nx * d.width * 0.32;
        const lz = contour.rearSurfaceZ(lx, 0.72) + 0.06;
        const ly = contour.rearDeckSurfaceY(lx, lz) + 0.006;
        lipPts.push(
          new THREE.Vector3(
            lx - trunkGroup.position.x,
            ly - trunkGroup.position.y,
            lz - trunkGroup.position.z,
          ),
        );
      }
      const rearLip = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lipPts), 14, 0.012, 8, false),
        mats.carbon,
      );
      rearLip.name = `${spec.id}_Active_Deck_Lip`;
      trunkGroup.add(rearLip);
    },
  });
}
