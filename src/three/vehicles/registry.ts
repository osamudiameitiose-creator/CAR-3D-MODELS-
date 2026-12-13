import type { VehicleBuildOptions } from '../components/VehicleAssembler';
import type { VehicleAssetHandle, VehicleId, VehicleSpec } from '../types';
import { ASTON_MARTIN_DBX_SPEC, buildAstonMartinDBX } from './astonMartinDBX';
import { BENTLEY_CONTINENTAL_GT_SPEC, buildBentleyContinentalGT } from './bentleyContinentalGT';
import { BMW_7_SERIES_SPEC, buildBMW7Series } from './bmw7Series';
import { buildFerrariRoma, FERRARI_ROMA_SPEC } from './ferrariRoma';
import { buildLamborghiniUrus, LAMBORGHINI_URUS_SPEC } from './lamborghiniUrus';
import { buildMercedesMaybachGLS, MERCEDES_MAYBACH_GLS_SPEC } from './mercedesMaybachGLS';
import { buildMercedesSClassJulian, MERCEDES_S_CLASS_JULIAN_SPEC } from './mercedesSClassJulian';
import { buildPorsche911, PORSCHE_911_SPEC } from './porsche911';
import { buildRangeRoverAutobiography, RANGE_ROVER_AUTOBIOGRAPHY_SPEC } from './rangeRoverAutobiography';
import { buildRollsRoycePhantom, ROLLS_ROYCE_PHANTOM_SPEC } from './rollsRoycePhantom';

export interface VehicleRegistryEntry {
  spec: VehicleSpec;
  build: (options?: VehicleBuildOptions) => VehicleAssetHandle;
  /** Default bay position [x, z, rotY] inside the Cross Estate 9-car garage wing */
  garageSlot: [number, number, number];
}

export const VEHICLE_COLLECTION: VehicleRegistryEntry[] = [
  {
    spec: ROLLS_ROYCE_PHANTOM_SPEC,
    build: buildRollsRoycePhantom,
    garageSlot: [-7.2, -3.4, 0],
  },
  {
    spec: BENTLEY_CONTINENTAL_GT_SPEC,
    build: buildBentleyContinentalGT,
    garageSlot: [-3.6, -3.4, 0],
  },
  {
    spec: MERCEDES_MAYBACH_GLS_SPEC,
    build: buildMercedesMaybachGLS,
    garageSlot: [0.0, -3.4, 0],
  },
  {
    spec: RANGE_ROVER_AUTOBIOGRAPHY_SPEC,
    build: buildRangeRoverAutobiography,
    garageSlot: [3.6, -3.4, 0],
  },
  {
    spec: BMW_7_SERIES_SPEC,
    build: buildBMW7Series,
    garageSlot: [7.2, -3.4, 0],
  },
  {
    spec: PORSCHE_911_SPEC,
    build: buildPorsche911,
    garageSlot: [-5.4, 4.4, Math.PI],
  },
  {
    spec: FERRARI_ROMA_SPEC,
    build: buildFerrariRoma,
    garageSlot: [-1.8, 4.4, Math.PI],
  },
  {
    spec: LAMBORGHINI_URUS_SPEC,
    build: buildLamborghiniUrus,
    garageSlot: [1.8, 4.4, Math.PI],
  },
  {
    spec: ASTON_MARTIN_DBX_SPEC,
    build: buildAstonMartinDBX,
    garageSlot: [5.4, 4.4, Math.PI],
  },
  {
    spec: MERCEDES_S_CLASS_JULIAN_SPEC,
    build: buildMercedesSClassJulian,
    garageSlot: [0, 0, 0], // Staged on the Estate Arrival Forecourt
  },
];

export function getVehicleEntry(id: VehicleId): VehicleRegistryEntry {
  return VEHICLE_COLLECTION.find((v) => v.spec.id === id) ?? VEHICLE_COLLECTION[0];
}
