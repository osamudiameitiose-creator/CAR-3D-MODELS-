import * as THREE from 'three';
import { assembleVehicle, type VehicleBuildOptions } from '../components/VehicleAssembler';
import { createVehicleContour } from '../kit/contour';
import type { VehicleAssetHandle, VehicleSpec } from '../types';

export const MERCEDES_S_CLASS_JULIAN_SPEC: VehicleSpec = {
  id: 'mercedes-s-class-julian',
  index: 10,
  name: 'Mercedes-Benz S-Class',
  marque: 'Mercedes-Benz',
  modelCode: "S 580 4MATIC · Julian's Arrival Vehicle",
  category: 'Arrival Flagship',
  role: 'arrival',
  plateText: 'JULIAN · CE-01',
  badgeKey: 'mercedes-s-class-julian',
  dimensions: {
    length: 5.289,
    width: 1.954,
    height: 1.503,
    wheelbase: 3.216,
    frontOverhang: 0.91,
    rearOverhang: 1.163,
    trackFront: 1.655,
    trackRear: 1.683,
    wheelRadius: 0.355,
    wheelWidth: 0.275,
    rimRatio: 0.72,
    groundClearance: 0.135,
    beltlineY: 1.04,
    hoodHeightY: 0.95,
    cabinWidthRatio: 0.79,
  },
  bodyProfile: {
    noseRake: 0.24,
    frontFenderCrown: 0.016,
    hoodBulge: 0.024,
    rearHaunchFlare: 1.018,
    fastbackFactor: 0.34,
    roofCrown: 0.035,
    windshieldSpan: 0.78,
    rearGlassSpan: 0.72,
    waistSculpt: 0.14,
    angularFacets: false,
    rearWordmark: 'S 580',
    modelLettering: "Julian's Arrival",
  },
  bodyType: 'sedan',
  doorCount: 4,
  hasHoodOrnament: 'star',
  caliperColor: '#9ca3af',
  interiorPrimaryColor: '#2c221e',
  interiorSecondaryColor: '#14161a',
  woodOrCarbonTrim: 'walnut',
  ambientGlowColor: '#f59e0b',
  grilleStyle: 'sclass-bars',
  rimStyle: 'amg-multispoke',
  headlightStyle: 'sclass-digital',
  taillightStyle: 'sclass-triangular-prism',
  swatches: [
    { name: 'Obsidian Black Metallic (Julian)', hex: '#080a0e', metalness: 0.9, roughness: 0.11, clearcoat: 1.0 },
    { name: 'Graphite Black Night Package', hex: '#14171d', metalness: 0.85, roughness: 0.14, clearcoat: 1.0 },
  ],
  defaultSwatchIndex: 0,
  summary: "Julian's dedicated black W223 Mercedes-Benz S-Class arrival flagship in mirror-polished Obsidian Black Metallic, standing three-pointed star, warm amber executive cabin, and JULIAN · CE-01 estate plates.",
};

export function buildMercedesSClassJulian(options: VehicleBuildOptions = {}): VehicleAssetHandle {
  return assembleVehicle(MERCEDES_S_CLASS_JULIAN_SPEC, {
    ...options,
    addCustomAccents: ({ bodyGroup }, spec, mats) => {
      const d = spec.dimensions;
      const contour = createVehicleContour(spec);
      for (const side of [-1, 1] as const) {
        const tag = side > 0 ? 'L' : 'R';
        // W223 Chrome Front Lower Bumper Aero Intake Wings seated flush on curved nose
        const wPts: THREE.Vector3[] = [];
        for (let k = 0; k <= 5; k++) {
          const wx = side * THREE.MathUtils.lerp(d.width * 0.14, d.width * 0.42, k / 5);
          wPts.push(new THREE.Vector3(wx, d.groundClearance + 0.14, contour.frontSurfaceZ(wx, 0.28) + 0.004));
        }
        const bumperWing = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wPts), 8, 0.008, 6, false),
          mats.chrome,
        );
        bumperWing.name = `${spec.id}_Front_Intake_Trim_${tag}`;
        bodyGroup.add(bumperWing);

        // Flush Front Fender Marque Crest (clean W223 roofline with zero stray roof pieces!)
        const fz = d.wheelbase * 0.5 - 0.48;
        const fenderCrest = new THREE.Mesh(new THREE.CircleGeometry(0.024, 18), mats.badgeMat);
        fenderCrest.name = `${spec.id}_Fender_Badge_${tag}`;
        fenderCrest.position.set(side * (contour.sideHalfWAtZ(fz) * 0.996), d.beltlineY - 0.16, fz);
        fenderCrest.rotation.y = side * (Math.PI / 2);
        bodyGroup.add(fenderCrest);
      }
    },
  });
}
