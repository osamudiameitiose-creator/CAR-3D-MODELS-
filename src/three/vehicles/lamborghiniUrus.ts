import * as THREE from 'three';
import { assembleVehicle, type VehicleBuildOptions } from '../components/VehicleAssembler';
import { createRoundedSectionGeo, createVehicleContour } from '../kit/contour';
import type { VehicleAssetHandle, VehicleSpec } from '../types';

export const LAMBORGHINI_URUS_SPEC: VehicleSpec = {
  id: 'lamborghini-urus',
  index: 8,
  name: 'Lamborghini Urus',
  marque: 'Lamborghini',
  modelCode: 'Performante',
  category: 'Super SUV',
  role: 'garage',
  plateText: 'CE · 008',
  badgeKey: 'lamborghini-urus',
  dimensions: {
    length: 5.112,
    width: 2.018,
    height: 1.638,
    wheelbase: 3.003,
    frontOverhang: 0.99,
    rearOverhang: 1.119,
    trackFront: 1.695,
    trackRear: 1.71,
    wheelRadius: 0.39,
    wheelWidth: 0.305,
    rimRatio: 0.74,
    groundClearance: 0.19,
    beltlineY: 1.14,
    hoodHeightY: 1.06,
    cabinWidthRatio: 0.77,
  },
  bodyProfile: {
    noseRake: 0.68,
    frontFenderCrown: 0.035,
    hoodBulge: 0.038,
    rearHaunchFlare: 1.04,
    fastbackFactor: 0.65,
    roofCrown: 0.026,
    windshieldSpan: 0.82,
    rearGlassSpan: 0.78,
    waistSculpt: 0.24,
    angularFacets: true,
    rearWordmark: 'LAMBORGHINI',
    modelLettering: 'URUS',
  },
  bodyType: 'suv',
  doorCount: 4,
  hasHoodOrnament: 'none',
  caliperColor: '#84cc16',
  interiorPrimaryColor: '#1b1e23',
  interiorSecondaryColor: '#84cc16',
  woodOrCarbonTrim: 'carbon',
  ambientGlowColor: '#a3e635',
  grilleStyle: 'urus-hex',
  rimStyle: 'urus-taigete',
  headlightStyle: 'urus-y-blade',
  taillightStyle: 'urus-y-bar',
  swatches: [
    { name: 'Giallo Auge Yellow', hex: '#d49b0a', metalness: 0.55, roughness: 0.15, clearcoat: 1.0 },
    { name: 'Verde Mantis', hex: '#438f1d', metalness: 0.65, roughness: 0.16, clearcoat: 1.0 },
    { name: 'Grigio Keres Matte', hex: '#393e46', metalness: 0.65, roughness: 0.38, clearcoat: 0.25 },
  ],
  defaultSwatchIndex: 0,
  summary: 'Angular Performante Super SUV featuring carbon wheel-arch cladding, Y-motif front splitter and LEDs, vented hood, and 23-inch Taigete forged wheels.',
};

export function buildLamborghiniUrus(options: VehicleBuildOptions = {}): VehicleAssetHandle {
  return assembleVehicle(LAMBORGHINI_URUS_SPEC, {
    ...options,
    addCustomAccents: ({ bodyGroup, hoodGroup }, spec, mats) => {
      const d = spec.dimensions;
      const contour = createVehicleContour(spec);
      for (const side of [-1, 1] as const) {
        const tag = side > 0 ? 'L' : 'R';
        // Flush Carbon Performante Hood Extractor Vents seated at exact hoodSurfaceY inside Hood
        const vx = side * 0.36;
        const vz = d.wheelbase * 0.5 - 0.18;
        const vy = contour.hoodSurfaceY(vx, vz) + 0.004;
        const vent = new THREE.Mesh(
          createRoundedSectionGeo(0.22, 0.014, 0.32, 0.016, 0.004),
          mats.carbon,
        );
        vent.name = `${spec.id}_Hood_Vent_${tag}`;
        vent.position.set(
          vx - hoodGroup.position.x,
          vy - hoodGroup.position.y,
          vz - hoodGroup.position.z,
        );
        vent.rotation.x = contour.hoodPitchAt(vx, vz);
        hoodGroup.add(vent);

        // Flush Sculpted Carbon Side Fender Air Slash
        const sz = d.wheelbase * 0.5 - 0.46;
        const slash = new THREE.Mesh(
          createRoundedSectionGeo(0.018, 0.1, 0.38, 0.012, 0.004),
          mats.carbon,
        );
        slash.name = `${spec.id}_Side_Air_Slash_${tag}`;
        slash.position.set(side * (contour.sideHalfWAtZ(sz) * 0.992), d.beltlineY - 0.32, sz);
        slash.rotation.x = 0.24;
        bodyGroup.add(slash);
      }

      // Gloss-Black Rear Lightbar Bridge connecting the Y-motif taillights
      const rearPts: THREE.Vector3[] = [];
      for (let k = 0; k <= 10; k++) {
        const rx = ((k / 10) * 2 - 1) * d.width * 0.42;
        rearPts.push(new THREE.Vector3(rx, d.beltlineY - 0.135, contour.rearSurfaceZ(rx, 0.64) + 0.004));
      }
      const rearBridge = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rearPts), 14, 0.022, 8, false),
        mats.glossBlack,
      );
      rearBridge.name = `${spec.id}_Rear_Lightbar_Bridge`;
      bodyGroup.add(rearBridge);
    },
  });
}
