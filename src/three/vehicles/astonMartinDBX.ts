import * as THREE from 'three';
import { assembleVehicle, type VehicleBuildOptions } from '../components/VehicleAssembler';
import { createRoundedSectionGeo, createVehicleContour } from '../kit/contour';
import type { VehicleAssetHandle, VehicleSpec } from '../types';

export const ASTON_MARTIN_DBX_SPEC: VehicleSpec = {
  id: 'aston-martin-dbx',
  index: 9,
  name: 'Aston Martin DBX',
  marque: 'Aston Martin',
  modelCode: 'DBX707',
  category: 'Super SUV',
  role: 'garage',
  plateText: 'CE · 009',
  badgeKey: 'aston-martin-dbx',
  dimensions: {
    length: 5.039,
    width: 1.998,
    height: 1.68,
    wheelbase: 3.06,
    frontOverhang: 0.915,
    rearOverhang: 1.064,
    trackFront: 1.698,
    trackRear: 1.664,
    wheelRadius: 0.395,
    wheelWidth: 0.295,
    rimRatio: 0.72,
    groundClearance: 0.19,
    beltlineY: 1.15,
    hoodHeightY: 1.07,
    cabinWidthRatio: 0.78,
  },
  bodyProfile: {
    noseRake: 0.56,
    frontFenderCrown: 0.03,
    hoodBulge: 0.028,
    rearHaunchFlare: 1.035,
    fastbackFactor: 0.55,
    roofCrown: 0.032,
    windshieldSpan: 0.78,
    rearGlassSpan: 0.72,
    waistSculpt: 0.22,
    angularFacets: false,
    rearWordmark: 'ASTON MARTIN',
    modelLettering: 'DBX707',
  },
  bodyType: 'suv',
  doorCount: 4,
  hasHoodOrnament: 'none',
  caliperColor: '#d4af6a',
  interiorPrimaryColor: '#263830',
  interiorSecondaryColor: '#c8b28d',
  woodOrCarbonTrim: 'carbon',
  ambientGlowColor: '#34d399',
  grilleStyle: 'aston-vanes',
  rimStyle: 'aston-split-spoke',
  headlightStyle: 'aston-oval-sculpt',
  taillightStyle: 'aston-ducktail-arc',
  swatches: [
    { name: 'Aston Racing Green', hex: '#0d362b', metalness: 0.84, roughness: 0.16, clearcoat: 1.0 },
    { name: 'Xenon Grey Satin', hex: '#4f565f', metalness: 0.82, roughness: 0.28, clearcoat: 0.65 },
    { name: 'Magnetic Silver', hex: '#9aa0a8', metalness: 0.88, roughness: 0.14, clearcoat: 1.0 },
  ],
  defaultSwatchIndex: 0,
  summary: 'British DBX707 performance SUV with signature horizontal-vane DB grille, clamshell hood louvers, side strake vents, and upturned Vantage-style tailblade.',
};

export function buildAstonMartinDBX(options: VehicleBuildOptions = {}): VehicleAssetHandle {
  return assembleVehicle(ASTON_MARTIN_DBX_SPEC, {
    ...options,
    addCustomAccents: ({ bodyGroup, hoodGroup }, spec, mats) => {
      const d = spec.dimensions;
      const contour = createVehicleContour(spec);
      for (const side of [-1, 1] as const) {
        const tag = side > 0 ? 'L' : 'R';
        const sz = d.wheelbase * 0.5 - 0.48;
        const sx = side * (contour.sideHalfWAtZ(sz) * 0.99);
        const sy = d.beltlineY - 0.18;

        // Flush Sculpted Side Vent + Satin-Aluminum Aston Strake
        const ventRecess = new THREE.Mesh(
          createRoundedSectionGeo(0.015, 0.044, 0.12, 0.014, 0.003),
          mats.glossBlack,
        );
        ventRecess.name = `${spec.id}_Side_Vent_Recess_${tag}`;
        ventRecess.position.set(sx, sy, sz + 0.11);
        bodyGroup.add(ventRecess);

        const strake = new THREE.Mesh(
          createRoundedSectionGeo(0.017, 0.02, 0.34, 0.008, 0.003),
          mats.satinAlu,
        );
        strake.name = `${spec.id}_Side_Strake_${tag}`;
        strake.position.set(sx + side * 0.002, sy, sz);
        bodyGroup.add(strake);

        // Flush Clamshell Hood Louvers seated cleanly on Hood
        const vx = side * 0.34;
        const vz = d.wheelbase * 0.5 - 0.14;
        const vy = contour.hoodSurfaceY(vx, vz) + 0.004;
        const hoodVent = new THREE.Mesh(
          createRoundedSectionGeo(0.17, 0.014, 0.28, 0.014, 0.004),
          mats.glossBlack,
        );
        hoodVent.name = `${spec.id}_Hood_Vent_${tag}`;
        hoodVent.position.set(
          vx - hoodGroup.position.x,
          vy - hoodGroup.position.y,
          vz - hoodGroup.position.z,
        );
        hoodVent.rotation.x = contour.hoodPitchAt(vx, vz);
        hoodGroup.add(hoodVent);
      }

      // Upturned Sculpted Vantage-Style Rear Ducktail Lip matching taillight arc
      const duckPts: THREE.Vector3[] = [];
      for (let k = 0; k <= 12; k++) {
        const nx = (k / 12) * 2 - 1;
        const dx = nx * d.width * 0.41;
        const dy = d.beltlineY - 0.068 + (1 - nx * nx) * 0.062;
        duckPts.push(new THREE.Vector3(dx, dy, contour.rearSurfaceZ(dx, 0.72) - 0.004));
      }
      const ducktail = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(duckPts), 16, 0.022, 8, false),
        mats.paintPrimary,
      );
      ducktail.name = `${spec.id}_Ducktail_Spoiler`;
      bodyGroup.add(ducktail);
    },
  });
}
