import * as THREE from 'three';
import {
  createBootCarpetTexture,
  createBrakeRotorTexture,
  createCarbonFiberTexture,
  createDigitalClusterTexture,
  createLeatherGrainBumpTexture,
  createLicensePlateTexture,
  createManufacturerBadgeTexture,
  createMarqueWordmarkTexture,
  createModelLetteringTexture,
  createQuiltedLeatherBumpTexture,
  createTyreTreadBumpTexture,
  createWalnutVeneerTexture,
} from './textures';
import type { PaintSwatch, VehicleSpec } from './types';

export interface VehicleMaterialBank {
  paintPrimary: THREE.MeshPhysicalMaterial;
  paintSecondary: THREE.MeshPhysicalMaterial;
  glass: THREE.MeshPhysicalMaterial;
  privacyGlass: THREE.MeshPhysicalMaterial;
  sunroofGlass: THREE.MeshPhysicalMaterial;
  headlightLens: THREE.MeshPhysicalMaterial;
  crystalGlassMat: THREE.MeshPhysicalMaterial;
  rubberSeal: THREE.MeshStandardMaterial;
  chrome: THREE.MeshPhysicalMaterial;
  satinAlu: THREE.MeshPhysicalMaterial;
  darkTrim: THREE.MeshStandardMaterial;
  wheelWellMat: THREE.MeshStandardMaterial;
  glossBlack: THREE.MeshPhysicalMaterial;
  carbon: THREE.MeshStandardMaterial;
  tyre: THREE.MeshStandardMaterial;
  wheelAlloy: THREE.MeshPhysicalMaterial;
  brakeDisc: THREE.MeshStandardMaterial;
  brakeCaliper: THREE.MeshPhysicalMaterial;
  leatherPrimary: THREE.MeshPhysicalMaterial;
  leatherSecondary: THREE.MeshPhysicalMaterial;
  carpet: THREE.MeshStandardMaterial;
  woodOrTrim: THREE.MeshStandardMaterial;
  mirrorGlass: THREE.MeshStandardMaterial;
  headlightLed: THREE.MeshStandardMaterial;
  highBeamLed: THREE.MeshStandardMaterial;
  drlLed: THREE.MeshStandardMaterial;
  amberLed: THREE.MeshStandardMaterial;
  taillightLed: THREE.MeshStandardMaterial;
  brakeLightLed: THREE.MeshStandardMaterial;
  reverseLightLed: THREE.MeshStandardMaterial;
  indicatorLeftLed: THREE.MeshStandardMaterial;
  indicatorRightLed: THREE.MeshStandardMaterial;
  ambientLed: THREE.MeshStandardMaterial;
  bootLightLed: THREE.MeshStandardMaterial;
  gaugeScreen: THREE.MeshStandardMaterial;
  badgeMat: THREE.MeshStandardMaterial;
  wordmarkMat: THREE.MeshStandardMaterial;
  modelLetteringMat: THREE.MeshStandardMaterial;
  plateMat: THREE.MeshStandardMaterial;
  exhaustInner: THREE.MeshStandardMaterial;
  luggageShellMat: THREE.MeshPhysicalMaterial;
  luggageLeatherMat: THREE.MeshPhysicalMaterial;
  luggageNavyMat: THREE.MeshStandardMaterial;
  luggageBrassMat: THREE.MeshPhysicalMaterial;
  textures: THREE.Texture[];
  materials: THREE.Material[];
}

export function createVehicleMaterialBank(
  spec: VehicleSpec,
  swatch: PaintSwatch,
  isSoftwareGl: boolean,
  anisotropy = 8,
): VehicleMaterialBank {
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];

  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const treadBump = trackTex(createTyreTreadBumpTexture(anisotropy));
  const quiltedBump = trackTex(createQuiltedLeatherBumpTexture(anisotropy));
  const grainBump = trackTex(createLeatherGrainBumpTexture(anisotropy));
  const bootCarpetTex = trackTex(createBootCarpetTexture(anisotropy));
  const carbonTex = trackTex(createCarbonFiberTexture(anisotropy));
  const walnutTex = trackTex(createWalnutVeneerTexture(anisotropy));
  const rotorTex = trackTex(createBrakeRotorTexture(anisotropy));
  const gaugeTex = trackTex(createDigitalClusterTexture(spec.ambientGlowColor, anisotropy));
  const badgeTex = trackTex(createManufacturerBadgeTexture(spec.badgeKey, anisotropy));
  const wordmarkTex = trackTex(createMarqueWordmarkTexture(spec.bodyProfile.rearWordmark, false, anisotropy));
  const modelLetteringTex = trackTex(
    createModelLetteringTexture(spec.bodyProfile.modelLettering, false, anisotropy),
  );
  const plateTex = trackTex(
    createLicensePlateTexture(spec.plateText, spec.id === 'mercedes-s-class-julian', anisotropy),
  );

  const paintPrimary = trackMat(
    new THREE.MeshPhysicalMaterial({
      name: `${spec.id}_Paint_Primary`,
      color: new THREE.Color(swatch.hex),
      metalness: swatch.metalness,
      roughness: swatch.roughness,
      clearcoat: swatch.clearcoat,
      clearcoatRoughness: 0.032,
      envMapIntensity: 1.65,
    }),
  );

  const paintSecondary = trackMat(
    new THREE.MeshPhysicalMaterial({
      name: `${spec.id}_Paint_Secondary`,
      color: new THREE.Color(swatch.secondaryHex ?? swatch.hex),
      metalness: swatch.metalness,
      roughness: swatch.roughness,
      clearcoat: swatch.clearcoat,
      clearcoatRoughness: 0.032,
      envMapIntensity: 1.65,
    }),
  );

  const isPhantom = spec.id === 'rolls-royce-phantom';

  // Dark-smoked automotive glass: zero milky-white washout, crisp specular reflection
  const glass = trackMat(
    new THREE.MeshPhysicalMaterial({
      name: `${spec.id}_Glass_Front`,
      color: new THREE.Color('#131c26'),
      metalness: 0.14,
      roughness: 0.03,
      transparent: true,
      opacity: isPhantom ? 0.22 : 0.3,
      ior: 1.52,
      reflectivity: 0.92,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 1.5,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  const privacyGlass = trackMat(
    new THREE.MeshPhysicalMaterial({
      name: `${spec.id}_Glass_Privacy`,
      color: new THREE.Color(spec.id === 'mercedes-s-class-julian' ? '#0b1017' : '#0f1720'),
      metalness: 0.16,
      roughness: 0.03,
      transparent: true,
      opacity: spec.id === 'mercedes-s-class-julian' ? 0.5 : isPhantom ? 0.3 : 0.42,
      ior: 1.52,
      reflectivity: 0.92,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 1.5,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  const sunroofGlass = trackMat(
    new THREE.MeshPhysicalMaterial({
      name: `${spec.id}_Glass_Sunroof`,
      color: new THREE.Color('#090d12'),
      metalness: 0.18,
      roughness: 0.025,
      transparent: true,
      opacity: 0.65,
      ior: 1.52,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 1.55,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  const headlightLens = trackMat(
    new THREE.MeshPhysicalMaterial({
      name: `${spec.id}_Headlight_Lens`,
      color: new THREE.Color('#dce9f5'),
      metalness: 0.05,
      roughness: 0.02,
      transparent: true,
      opacity: isSoftwareGl ? 0.22 : 0.24,
      ior: 1.5,
      clearcoat: 1.0,
      envMapIntensity: 1.45,
      depthWrite: false,
      side: THREE.FrontSide,
    }),
  );

  const crystalGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      name: `${spec.id}_Crystal_Glass`,
      color: new THREE.Color('#e8f1fb'),
      metalness: 0.08,
      roughness: 0.04,
      transparent: true,
      opacity: 0.48,
      ior: 1.55,
      clearcoat: 1.0,
      envMapIntensity: 1.8,
      depthWrite: false,
    }),
  );

  const rubberSeal = trackMat(
    new THREE.MeshStandardMaterial({
      name: `${spec.id}_Rubber_Window_Seal`,
      color: new THREE.Color('#0e1014'),
      metalness: 0.04,
      roughness: 0.82,
    }),
  );

  const chrome = trackMat(
    new THREE.MeshPhysicalMaterial({
      name: `${spec.id}_Chrome`,
      color: new THREE.Color('#f4f6f9'),
      metalness: 0.98,
      roughness: 0.05,
      clearcoat: 0.35,
      envMapIntensity: 1.7,
    }),
  );

  // Anisotropic brushed billet aluminum (for grille slats, cabin bezels, scuff plates, struts)
  const satinAlu = trackMat(
    new THREE.MeshPhysicalMaterial({
      name: `${spec.id}_Satin_Aluminum`,
      color: new THREE.Color('#c3cbd6'),
      metalness: 0.92,
      roughness: 0.22,
      anisotropy: 0.85,
      anisotropyRotation: 0.25,
      clearcoat: 0.15,
      envMapIntensity: 1.45,
    }),
  );

  const darkTrim = trackMat(
    new THREE.MeshStandardMaterial({
      name: `${spec.id}_Dark_Trim`,
      color: new THREE.Color('#13161b'),
      metalness: 0.16,
      roughness: 0.72,
    }),
  );

  // Deep matte wheelhouse & crevice liner for baked shadow depth
  const wheelWellMat = trackMat(
    new THREE.MeshStandardMaterial({
      name: `${spec.id}_Wheel_Well_Liner`,
      color: new THREE.Color('#090b0f'),
      metalness: 0.04,
      roughness: 0.92,
      side: THREE.DoubleSide,
    }),
  );

  const glossBlack = trackMat(
    new THREE.MeshPhysicalMaterial({
      name: `${spec.id}_Gloss_Black`,
      color: new THREE.Color('#090b0f'),
      metalness: 0.35,
      roughness: 0.07,
      clearcoat: 1.0,
      clearcoatRoughness: 0.035,
      envMapIntensity: 1.45,
    }),
  );

  const carbon = trackMat(
    new THREE.MeshStandardMaterial({
      name: `${spec.id}_Carbon_Fiber`,
      map: carbonTex,
      metalness: 0.42,
      roughness: 0.24,
    }),
  );

  const tyre = trackMat(
    new THREE.MeshStandardMaterial({
      name: `${spec.id}_Tyre_Rubber`,
      color: new THREE.Color('#15171b'),
      bumpMap: treadBump,
      bumpScale: 0.012,
      metalness: 0.04,
      roughness: 0.84,
    }),
  );

  const wheelAlloy = trackMat(
    new THREE.MeshPhysicalMaterial({
      name: `${spec.id}_Wheel_Alloy`,
      color: new THREE.Color(
        spec.rimStyle === 'maybach-monoblock' || spec.rimStyle === 'rr-dish'
          ? '#eef1f6'
          : spec.rimStyle === 'urus-taigete' || spec.rimStyle === 'bmw-aero-star'
            ? '#383f4c'
            : spec.rimStyle === 'aston-split-spoke'
              ? '#9c8a72'
              : '#d3dae3',
      ),
      metalness: 0.94,
      roughness: spec.rimStyle === 'maybach-monoblock' ? 0.07 : 0.16,
      anisotropy: 0.45,
      clearcoat: 0.7,
      envMapIntensity: 1.6,
    }),
  );

  const brakeDisc = trackMat(
    new THREE.MeshStandardMaterial({
      name: `${spec.id}_Brake_Rotor`,
      map: rotorTex,
      metalness: 0.88,
      roughness: 0.28,
      envMapIntensity: 1.35,
    }),
  );

  const brakeCaliper = trackMat(
    new THREE.MeshPhysicalMaterial({
      name: `${spec.id}_Brake_Caliper`,
      color: new THREE.Color(spec.caliperColor),
      metalness: 0.55,
      roughness: 0.2,
      clearcoat: 0.92,
    }),
  );

  const useQuilt =
    spec.id === 'bentley-continental-gt' ||
    spec.id === 'mercedes-maybach-gls' ||
    spec.id === 'range-rover-autobiography';

  const leatherPrimary = trackMat(
    new THREE.MeshPhysicalMaterial({
      name: `${spec.id}_Leather_Primary`,
      color: new THREE.Color(spec.interiorPrimaryColor),
      bumpMap: useQuilt ? quiltedBump : grainBump,
      bumpScale: useQuilt ? 0.0055 : 0.0038,
      metalness: 0.02,
      roughness: 0.54,
      sheen: 0.45,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color(spec.interiorSecondaryColor),
    }),
  );

  const leatherSecondary = trackMat(
    new THREE.MeshPhysicalMaterial({
      name: `${spec.id}_Leather_Secondary`,
      color: new THREE.Color(spec.interiorSecondaryColor),
      bumpMap: grainBump,
      bumpScale: 0.0032,
      metalness: 0.03,
      roughness: 0.52,
      sheen: 0.35,
    }),
  );

  const carpet = trackMat(
    new THREE.MeshStandardMaterial({
      name: `${spec.id}_Carpet`,
      map: bootCarpetTex,
      color: new THREE.Color('#c8ccd4'),
      metalness: 0.0,
      roughness: 0.96,
    }),
  );

  const woodOrTrim = trackMat(
    spec.woodOrCarbonTrim === 'walnut'
      ? new THREE.MeshStandardMaterial({
          name: `${spec.id}_Walnut_Veneer`,
          map: walnutTex,
          metalness: 0.05,
          roughness: 0.18,
        })
      : spec.woodOrCarbonTrim === 'carbon'
        ? carbon
        : spec.woodOrCarbonTrim === 'brushed-alu'
          ? satinAlu
          : glossBlack,
  );

  const mirrorGlass = trackMat(
    new THREE.MeshStandardMaterial({
      name: `${spec.id}_Mirror_Glass`,
      color: new THREE.Color('#dce5f0'),
      metalness: 1.0,
      roughness: 0.02,
      envMapIntensity: 1.85,
    }),
  );

  const headlightLed = trackMat(
    new THREE.MeshStandardMaterial({
      name: `${spec.id}_Headlight_LED`,
      color: new THREE.Color('#ffffff'),
      emissive: new THREE.Color('#edf4ff'),
      emissiveIntensity: 2.3,
      roughness: 0.1,
    }),
  );

  const highBeamLed = trackMat(
    new THREE.MeshStandardMaterial({
      name: `${spec.id}_HighBeam_LED`,
      color: new THREE.Color('#ffffff'),
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.15,
      roughness: 0.08,
    }),
  );

  const drlLed = trackMat(
    new THREE.MeshStandardMaterial({
      name: `${spec.id}_DRL_LED`,
      color: new THREE.Color('#f8fbff'),
      emissive: new THREE.Color('#eef6ff'),
      emissiveIntensity: 2.1,
      roughness: 0.1,
    }),
  );

  const amberLed = trackMat(
    new THREE.MeshStandardMaterial({
      name: `${spec.id}_Indicator_Amber_LED`,
      color: new THREE.Color('#f59e0b'),
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 1.4,
      roughness: 0.15,
    }),
  );

  const taillightLed = trackMat(
    new THREE.MeshStandardMaterial({
      name: `${spec.id}_Taillight_LED`,
      color: new THREE.Color('#b91c1c'),
      emissive: new THREE.Color('#ef233c'),
      emissiveIntensity: 2.0,
      roughness: 0.14,
    }),
  );

  const brakeLightLed = trackMat(
    new THREE.MeshStandardMaterial({
      name: `${spec.id}_BrakeLight_LED`,
      color: new THREE.Color('#991b1b'),
      emissive: new THREE.Color('#ff1e2d'),
      emissiveIntensity: 0.25,
      roughness: 0.12,
    }),
  );

  const reverseLightLed = trackMat(
    new THREE.MeshStandardMaterial({
      name: `${spec.id}_ReverseLight_LED`,
      color: new THREE.Color('#cbd5e1'),
      emissive: new THREE.Color('#f8fafc'),
      emissiveIntensity: 0.08,
      roughness: 0.12,
    }),
  );

  const indicatorLeftLed = trackMat(
    new THREE.MeshStandardMaterial({
      name: `${spec.id}_Indicator_Left_LED`,
      color: new THREE.Color('#b45309'),
      emissive: new THREE.Color('#ff9f0a'),
      emissiveIntensity: 0.15,
      roughness: 0.15,
    }),
  );

  const indicatorRightLed = trackMat(
    new THREE.MeshStandardMaterial({
      name: `${spec.id}_Indicator_Right_LED`,
      color: new THREE.Color('#b45309'),
      emissive: new THREE.Color('#ff9f0a'),
      emissiveIntensity: 0.15,
      roughness: 0.15,
    }),
  );

  const ambientLed = trackMat(
    new THREE.MeshStandardMaterial({
      name: `${spec.id}_Ambient_Cabin_LED`,
      color: new THREE.Color(spec.ambientGlowColor),
      emissive: new THREE.Color(spec.ambientGlowColor),
      emissiveIntensity: 1.35,
      roughness: 0.2,
    }),
  );

  const bootLightLed = trackMat(
    new THREE.MeshStandardMaterial({
      name: `${spec.id}_Boot_Interior_LED`,
      color: new THREE.Color('#fef3c7'),
      emissive: new THREE.Color('#fff1cc'),
      emissiveIntensity: 0.05,
      roughness: 0.18,
    }),
  );

  const gaugeScreen = trackMat(
    new THREE.MeshStandardMaterial({
      name: `${spec.id}_Cockpit_Screen`,
      map: gaugeTex,
      emissiveMap: gaugeTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.95,
      roughness: 0.12,
      metalness: 0.1,
    }),
  );

  const badgeMat = trackMat(
    new THREE.MeshStandardMaterial({
      name: `${spec.id}_Emblem_Badge`,
      map: badgeTex,
      metalness: 0.68,
      roughness: 0.22,
      transparent: false,
      alphaTest: 0.22,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );

  const wordmarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      name: `${spec.id}_Marque_Wordmark`,
      map: wordmarkTex,
      metalness: 0.85,
      roughness: 0.18,
      transparent: false,
      alphaTest: 0.22,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );

  const modelLetteringMat = trackMat(
    new THREE.MeshStandardMaterial({
      name: `${spec.id}_Model_Lettering`,
      map: modelLetteringTex,
      metalness: 0.88,
      roughness: 0.16,
      transparent: false,
      alphaTest: 0.22,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );

  const plateMat = trackMat(
    new THREE.MeshStandardMaterial({
      name: `${spec.id}_License_Plate`,
      map: plateTex,
      metalness: 0.25,
      roughness: 0.34,
    }),
  );

  const exhaustInner = trackMat(
    new THREE.MeshStandardMaterial({
      name: `${spec.id}_Exhaust_Soot`,
      color: new THREE.Color('#090a0c'),
      metalness: 0.3,
      roughness: 0.88,
    }),
  );

  const luggageShellMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      name: `${spec.id}_Luggage_Shell`,
      color: new THREE.Color('#272b33'),
      metalness: 0.68,
      roughness: 0.26,
      clearcoat: 0.5,
      anisotropy: 0.4,
    }),
  );

  const luggageLeatherMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      name: `${spec.id}_Luggage_Leather`,
      color: new THREE.Color('#6b3f23'),
      bumpMap: grainBump,
      bumpScale: 0.004,
      metalness: 0.04,
      roughness: 0.48,
      sheen: 0.35,
    }),
  );

  const luggageNavyMat = trackMat(
    new THREE.MeshStandardMaterial({
      name: `${spec.id}_Luggage_Bag_Cloth`,
      color: new THREE.Color('#162338'),
      metalness: 0.06,
      roughness: 0.68,
    }),
  );

  const luggageBrassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      name: `${spec.id}_Luggage_Brass`,
      color: new THREE.Color('#d4af6a'),
      metalness: 0.94,
      roughness: 0.18,
      clearcoat: 0.3,
    }),
  );

  return {
    paintPrimary,
    paintSecondary,
    glass,
    privacyGlass,
    sunroofGlass,
    headlightLens,
    crystalGlassMat,
    rubberSeal,
    chrome,
    satinAlu,
    darkTrim,
    wheelWellMat,
    glossBlack,
    carbon,
    tyre,
    wheelAlloy,
    brakeDisc,
    brakeCaliper,
    leatherPrimary,
    leatherSecondary,
    carpet,
    woodOrTrim,
    mirrorGlass,
    headlightLed,
    highBeamLed,
    drlLed,
    amberLed,
    taillightLed,
    brakeLightLed,
    reverseLightLed,
    indicatorLeftLed,
    indicatorRightLed,
    ambientLed,
    bootLightLed,
    gaugeScreen,
    badgeMat,
    wordmarkMat,
    modelLetteringMat,
    plateMat,
    exhaustInner,
    luggageShellMat,
    luggageLeatherMat,
    luggageNavyMat,
    luggageBrassMat,
    textures,
    materials,
  };
}
