import * as THREE from 'three';

export type VehicleId =
  | 'rolls-royce-phantom'
  | 'bentley-continental-gt'
  | 'mercedes-maybach-gls'
  | 'range-rover-autobiography'
  | 'bmw-7-series'
  | 'porsche-911'
  | 'ferrari-roma'
  | 'lamborghini-urus'
  | 'aston-martin-dbx'
  | 'mercedes-s-class-julian';

export type VehicleCategory =
  | 'Ultra-Luxury Saloon'
  | 'Grand Tourer'
  | 'Flagship SUV'
  | 'Sports Car'
  | 'Super SUV'
  | 'Arrival Flagship';

export type GrilleStyle =
  | 'pantheon'
  | 'matrix-mesh'
  | 'maybach-pinstripe'
  | 'range-atlas'
  | 'bmw-kidney'
  | 'porsche-intake'
  | 'roma-perforated'
  | 'urus-hex'
  | 'aston-vanes'
  | 'sclass-bars';

export type RimStyle =
  | 'rr-dish'
  | 'bentley-ten-spoke'
  | 'maybach-monoblock'
  | 'rr-autobiography'
  | 'bmw-aero-star'
  | 'porsche-y-spoke'
  | 'ferrari-twin-five'
  | 'urus-taigete'
  | 'aston-split-spoke'
  | 'amg-multispoke';

export type HeadlightStyle =
  | 'rectangular-laser'
  | 'quad-crystal'
  | 'suv-twin-blade'
  | 'slim-digital'
  | 'bmw-split'
  | 'porsche-oval'
  | 'roma-slash'
  | 'urus-y-blade'
  | 'aston-oval-sculpt'
  | 'sclass-digital';

export type TaillightStyle =
  | 'vertical-jewel'
  | 'elliptical-ring'
  | 'horizontal-prism'
  | 'vertical-hidden-blade'
  | 'bmw-l-blade'
  | 'porsche-lightbar'
  | 'roma-quad-blade'
  | 'urus-y-bar'
  | 'aston-ducktail-arc'
  | 'sclass-triangular-prism';

export interface PaintSwatch {
  name: string;
  hex: string;
  secondaryHex?: string; // For two-tone coachwork (Phantom, Maybach GLS)
  metalness: number;
  roughness: number;
  clearcoat: number;
}

export interface VehicleDimensions {
  length: number;      // total length (m) along Z
  width: number;       // body width excluding mirrors (m) along X
  height: number;      // overall roof height (m) along Y
  wheelbase: number;   // front axle to rear axle (m)
  frontOverhang: number;
  rearOverhang: number;
  trackFront: number;  // wheel center-to-center width
  trackRear: number;
  wheelRadius: number; // outer tyre radius (m)
  wheelWidth: number;  // tyre section width (m)
  rimRatio: number;    // rim diameter / outer tyre diameter (0.64 - 0.76)
  groundClearance: number;
  beltlineY: number;   // height of window sill
  hoodHeightY: number; // front nose / hood peak
  cabinWidthRatio: number; // tumblehome ratio at roof (0.70 - 0.85)
}

export interface BodySculptProfile {
  /** 0 = vertical flat nose (Phantom/BMW 7), 1 = sharp low wedge/shark-nose (911/Roma/Urus) */
  noseRake: number;
  /** Raised front fender shoulder offset above center hood (Porsche 911 frog-eye fenders, Ferrari Roma) */
  frontFenderCrown: number;
  /** Central hood power dome height */
  hoodBulge: number;
  /** Muscular rear quarter haunch flare multiplier (1.0 - 1.06) */
  rearHaunchFlare: number;
  /** 0 = formal tall trunk (Phantom), 1 = continuous fastback slope (911/Roma/Bentley) */
  fastbackFactor: number;
  /** Roof crown arch height in meters */
  roofCrown: number;
  /** Windshield rake longitudinal span in meters */
  windshieldSpan: number;
  /** Rear deck / backlight longitudinal span in meters */
  rearGlassSpan: number;
  /** Side body waist crease depth (tuck-in at lower door) */
  waistSculpt: number;
  /** Angular/faceted body style (Urus) vs flowing organic curves */
  angularFacets: boolean;
  /** Rear trunk/tailgate wordmark text */
  rearWordmark: string;
  /** Rear model badge (e.g. 'S 580', 'DBX707', '911 Carrera S') */
  modelLettering: string;
}

export interface VehicleSpec {
  id: VehicleId;
  index: number; // 1..10
  name: string;
  marque: string;
  modelCode: string;
  category: VehicleCategory;
  role: 'garage' | 'arrival';
  plateText: string;
  badgeKey: VehicleId;
  dimensions: VehicleDimensions;
  bodyProfile: BodySculptProfile;
  bodyType: 'sedan' | 'coupe' | 'suv' | 'sports';
  doorCount: 2 | 4;
  driveSide?: 'LHD' | 'RHD';
  suicideRearDoors?: boolean;
  hasHoodOrnament?: 'ecstasy' | 'star' | 'none';
  caliperColor: string;
  interiorPrimaryColor: string;
  interiorSecondaryColor: string;
  woodOrCarbonTrim: 'walnut' | 'piano-black' | 'carbon' | 'brushed-alu';
  ambientGlowColor: string;
  grilleStyle: GrilleStyle;
  rimStyle: RimStyle;
  headlightStyle: HeadlightStyle;
  taillightStyle: TaillightStyle;
  swatches: PaintSwatch[];
  defaultSwatchIndex: number;
  summary: string;
}

export interface ArticulatedDoor {
  pivot: THREE.Group;
  doorKey: 'FL' | 'FR' | 'RL' | 'RR';
  hingeSide: 'left' | 'right';
  openingSign: number;
  maxAngle: number;
  handlePivot: THREE.Group | null;
  windowSlider: THREE.Group | null;
  windowMaxDrop: number;
  umbrellaGroup: THREE.Group | null;
}

export interface ArticulatedMirror {
  pivot: THREE.Group;
  side: 1 | -1;
}

export interface ArticulatedWiper {
  pivot: THREE.Group;
  side: 1 | -1;
}

export interface ArticulatedStrut {
  pivot: THREE.Group;
  restRotX: number;
  openRotX: number;
}

export interface LuggagePropSlot {
  group: THREE.Group;
  parkedPos: THREE.Vector3;
  loadedPos: THREE.Vector3;
  loadedRotY: number;
  sillClearY: number;
  delay: number;
}

export interface VehicleAssetHandle {
  root: THREE.Group;
  spec: VehicleSpec;
  bodyGroup: THREE.Group;
  hoodGroup: THREE.Group;
  trunkGroup: THREE.Group;
  headlightsGroup: THREE.Group;
  taillightsGroup: THREE.Group;
  interiorGroup: THREE.Group;
  headlightGlowGroups: THREE.Group[];
  taillightGlowGroups: THREE.Group[];
  highBeamGlowGroups: THREE.Group[];
  drlGlowGroups: THREE.Group[];
  mascotPivot: THREE.Group | null;
  mascotLid: THREE.Mesh | null;
  clips: THREE.AnimationClip[];
  paintMaterials: THREE.MeshPhysicalMaterial[];
  secondaryPaintMaterials: THREE.MeshPhysicalMaterial[];
  emissiveHeadlights: THREE.MeshStandardMaterial[];
  emissiveHighBeams: THREE.MeshStandardMaterial[];
  emissiveDrl: THREE.MeshStandardMaterial[];
  emissiveTaillights: THREE.MeshStandardMaterial[];
  emissiveBrakelights: THREE.MeshStandardMaterial[];
  emissiveReverselights: THREE.MeshStandardMaterial[];
  emissiveLeftIndicators: THREE.MeshStandardMaterial[];
  emissiveRightIndicators: THREE.MeshStandardMaterial[];
  emissiveAmbient: THREE.MeshStandardMaterial[];
  emissiveBootLight: THREE.MeshStandardMaterial[];
  doors: ArticulatedDoor[];
  mirrors: ArticulatedMirror[];
  wipers: ArticulatedWiper[];
  trunkStruts: ArticulatedStrut[];
  luggageSlots: LuggagePropSlot[];
  frontSteerKnuckles: THREE.Group[];
  wheelsSpin: THREE.Group[];
  steeringWheel: THREE.Group | null;
  dispose: () => void;
}

