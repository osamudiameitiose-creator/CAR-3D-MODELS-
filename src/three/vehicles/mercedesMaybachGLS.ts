import * as THREE from 'three';
import { assembleVehicle, type VehicleBuildOptions } from '../components/VehicleAssembler';
import { createVehicleContour } from '../kit/contour';
import type { VehicleAssetHandle, VehicleSpec } from '../types';

export const MERCEDES_MAYBACH_GLS_SPEC: VehicleSpec = {
  id: 'mercedes-maybach-gls',
  index: 3,
  name: 'Mercedes-Maybach GLS',
  marque: 'Mercedes-Maybach',
  modelCode: 'GLS 600 4MATIC',
  category: 'Flagship SUV',
  role: 'garage',
  plateText: 'CE · 003',
  badgeKey: 'mercedes-maybach-gls',
  dimensions: {
    length: 5.205,
    width: 2.03,
    height: 1.838,
    wheelbase: 3.135,
    frontOverhang: 0.94,
    rearOverhang: 1.13,
    trackFront: 1.7,
    trackRear: 1.715,
    wheelRadius: 0.405,
    wheelWidth: 0.305,
    rimRatio: 0.72,
    groundClearance: 0.215,
    beltlineY: 1.24,
    hoodHeightY: 1.2,
    cabinWidthRatio: 0.81,
  },
  bodyProfile: {
    noseRake: 0.14,
    frontFenderCrown: 0.012,
    hoodBulge: 0.022,
    rearHaunchFlare: 1.015,
    fastbackFactor: 0.12,
    roofCrown: 0.03,
    windshieldSpan: 0.68,
    rearGlassSpan: 0.45,
    waistSculpt: 0.1,
    angularFacets: false,
    rearWordmark: 'MAYBACH',
    modelLettering: 'GLS 600',
  },
  bodyType: 'suv',
  doorCount: 4,
  hasHoodOrnament: 'star',
  caliperColor: '#9ca3af',
  interiorPrimaryColor: '#ece4d7',
  interiorSecondaryColor: '#36271f',
  woodOrCarbonTrim: 'walnut',
  ambientGlowColor: '#fb7185',
  grilleStyle: 'maybach-pinstripe',
  rimStyle: 'maybach-monoblock',
  headlightStyle: 'suv-twin-blade',
  taillightStyle: 'horizontal-prism',
  swatches: [
    { name: 'Obsidian & Kalahari Gold', hex: '#14171c', secondaryHex: '#a38960', metalness: 0.85, roughness: 0.16, clearcoat: 1.0 },
    { name: 'Emerald Green & Mojave Silver', hex: '#0d2922', secondaryHex: '#b4bcc7', metalness: 0.82, roughness: 0.18, clearcoat: 1.0 },
    { name: 'Designo Diamond White', hex: '#f1f4f8', secondaryHex: '#c6cdd6', metalness: 0.35, roughness: 0.13, clearcoat: 1.0 },
  ],
  defaultSwatchIndex: 0,
  summary: 'Two-tone flagship SUV featuring the Maybach pinstripe waterfall grille, 23-inch forged monoblock dish wheels, chrome B-pillars, and executive lounge rear cabin.',
};

export function buildMercedesMaybachGLS(options: VehicleBuildOptions = {}): VehicleAssetHandle {
  return assembleVehicle(MERCEDES_MAYBACH_GLS_SPEC, {
    ...options,
    addCustomAccents: ({ bodyGroup }, spec, mats) => {
      const d = spec.dimensions;
      const contour = createVehicleContour(spec);
      for (const side of [-1, 1] as const) {
        const tag = side > 0 ? 'L' : 'R';
        // Signature Chrome B-Pillar Cladding matched exactly to B-pillar line
        const bZ = THREE.MathUtils.lerp(contour.zDoorRear, contour.zDoorFront, 0.5);
        const bCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(contour.beltX(side, bZ), contour.beltYAtZ(bZ) - 0.005, bZ),
          new THREE.Vector3(contour.cantrailX(side, bZ - 0.02), contour.cantrailY(bZ - 0.02) - 0.008, bZ - 0.02),
        ]);
        const chromePillar = new THREE.Mesh(new THREE.TubeGeometry(bCurve, 6, 0.034, 8, false), mats.chrome);
        chromePillar.name = `${spec.id}_Chrome_B_Pillar_${tag}`;
        bodyGroup.add(chromePillar);

        // Flush D-Pillar Maybach Emblem seated on curved Sail Panel
        const sail = contour.sailPointAt(side, 0.58, 0.58);
        const dCrest = new THREE.Mesh(new THREE.CircleGeometry(0.04, 24), mats.badgeMat);
        dCrest.name = `${spec.id}_D_Pillar_Crest_${tag}`;
        dCrest.position.set(
          sail.pos.x + Math.sin(sail.yaw) * 0.008,
          sail.pos.y,
          sail.pos.z + Math.cos(sail.yaw) * 0.008,
        );
        dCrest.rotation.y = sail.yaw;
        bodyGroup.add(dCrest);
      }

      // Signature Maybach Chrome Rear Bumper Trim Bar linking exhaust finishers
      const rearBarPts: THREE.Vector3[] = [];
      for (let k = 0; k <= 10; k++) {
        const rx = ((k / 10) * 2 - 1) * d.width * 0.38;
        rearBarPts.push(new THREE.Vector3(rx, d.groundClearance + 0.165, contour.rearSurfaceZ(rx, 0.22) - 0.005));
      }
      const rearChromeBar = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rearBarPts), 14, 0.011, 8, false),
        mats.chrome,
      );
      rearChromeBar.name = `${spec.id}_Rear_Chrome_Bumper_Trim`;
      bodyGroup.add(rearChromeBar);
    },
  });
}
