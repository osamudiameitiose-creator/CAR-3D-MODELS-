import * as THREE from 'three';
import { createContactShadowTexture, createTravertineFloorTexture } from '../textures';

export type SceneMode = 'studio' | 'garage' | 'arrival';

export interface StageContext {
  studioGroup: THREE.Group;
  garageGroup: THREE.Group;
  arrivalGroup: THREE.Group;
  setMode: (mode: SceneMode) => void;
  setContactShadowScale: (width: number, length: number) => void;
  setContactShadowTransform: (x: number, z: number, rotY: number) => void;
  dispose: () => void;
}

export function buildShowroomStages(anisotropy = 8): StageContext {
  const textures: THREE.Texture[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  const floorTex = trackTex(createTravertineFloorTexture(anisotropy));
  const shadowTex = trackTex(createContactShadowTexture());

  const stoneFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: floorTex,
      color: new THREE.Color('#232830'),
      roughness: 0.42,
      metalness: 0.12,
    }),
  );

  const plinthMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: floorTex,
      color: new THREE.Color('#191d24'),
      roughness: 0.28,
      metalness: 0.22,
    }),
  );

  const brassTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#c8a45c'),
      roughness: 0.22,
      metalness: 0.9,
    }),
  );

  const wallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#171a20'),
      roughness: 0.72,
      metalness: 0.08,
    }),
  );

  const warmStripMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#fff5e0'),
      emissive: new THREE.Color('#f7d58b'),
      emissiveIntensity: 1.6,
      roughness: 0.2,
    }),
  );

  const contactShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    }),
  );

  // =========================================================================
  // 1. STUDIO TURNTABLE STAGE
  // =========================================================================
  const studioGroup = new THREE.Group();
  studioGroup.name = 'Stage_Studio';

  const studioFloor = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(42, 64)), stoneFloorMat);
  studioFloor.rotation.x = -Math.PI / 2;
  studioFloor.position.y = -0.028;
  studioFloor.receiveShadow = true;
  studioGroup.add(studioFloor);

  const plinth = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.85, 4.05, 0.03, 64)), plinthMat);
  plinth.position.y = -0.015;
  plinth.receiveShadow = true;
  studioGroup.add(plinth);

  const plinthRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(3.86, 0.014, 10, 72)), brassTrimMat);
  plinthRing.rotation.x = Math.PI / 2;
  plinthRing.position.y = 0.0;
  studioGroup.add(plinthRing);

  const studioContactShadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1, 1)), contactShadowMat);
  studioContactShadow.rotation.x = -Math.PI / 2;
  studioContactShadow.position.y = 0.003;
  studioGroup.add(studioContactShadow);

  // =========================================================================
  // 2. CROSS ESTATE MANSION GARAGE WING (9-Car Gallery)
  // =========================================================================
  const garageGroup = new THREE.Group();
  garageGroup.name = 'Stage_Mansion_Garage';

  const garageFloor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(42, 32)), stoneFloorMat);
  garageFloor.rotation.x = -Math.PI / 2;
  garageFloor.position.y = -0.002;
  garageFloor.receiveShadow = true;
  garageGroup.add(garageFloor);

  // Architectural Back & Side Walls placed comfortably outside camera orbit bounds
  const northWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(36, 5.8, 0.35)), wallMat);
  northWall.position.set(0, 2.9, -12.8);
  northWall.receiveShadow = true;
  garageGroup.add(northWall);

  const westWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.35, 5.8, 28)), wallMat);
  westWall.position.set(-17.8, 2.9, 0);
  garageGroup.add(westWall);

  const eastWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.35, 5.8, 28)), wallMat);
  eastWall.position.set(17.8, 2.9, 0);
  garageGroup.add(eastWall);

  // Overhead Architectural Light Coffers & North Wall Brass Accent Line
  const wallBrass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(34, 0.04, 0.04)), brassTrimMat);
  wallBrass.position.set(0, 3.8, -12.6);
  garageGroup.add(wallBrass);

  const northLightStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(20, 0.06, 0.14)), warmStripMat);
  northLightStrip.position.set(0, 4.4, -3.4);
  garageGroup.add(northLightStrip);

  const southLightStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16, 0.06, 0.14)), warmStripMat);
  southLightStrip.position.set(0, 4.4, 4.4);
  garageGroup.add(southLightStrip);

  // 9 Bay Floor Frames & Contact Shadows
  const bayCoords: Array<[number, number]> = [
    [-7.2, -3.4], [-3.6, -3.4], [0, -3.4], [3.6, -3.4], [7.2, -3.4],
    [-5.4, 4.4], [-1.8, 4.4], [1.8, 4.4], [5.4, 4.4],
  ];
  const bayPadGeo = trackGeo(new THREE.PlaneGeometry(2.85, 6.2));
  const bayPadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#13161b'),
      roughness: 0.35,
      metalness: 0.18,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const bayBorderGeo = trackGeo(new THREE.BoxGeometry(2.85, 0.008, 0.03));

  for (const [bx, bz] of bayCoords) {
    const pad = new THREE.Mesh(bayPadGeo, bayPadMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(bx, 0.001, bz);
    pad.receiveShadow = true;
    garageGroup.add(pad);

    const cs = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.6, 5.8)), contactShadowMat);
    cs.rotation.x = -Math.PI / 2;
    cs.position.set(bx, 0.003, bz);
    garageGroup.add(cs);

    const frontStop = new THREE.Mesh(bayBorderGeo, brassTrimMat);
    frontStop.position.set(bx, 0.005, bz + (bz < 0 ? 3.15 : -3.15));
    garageGroup.add(frontStop);
  }

  // =========================================================================
  // 3. JULIAN'S ARRIVAL FORECOURT (Clean Unobstructed 360° Approach)
  // =========================================================================
  const arrivalGroup = new THREE.Group();
  arrivalGroup.name = 'Stage_Julian_Arrival_Court';

  const courtFloor = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(36, 64)), stoneFloorMat);
  courtFloor.rotation.x = -Math.PI / 2;
  courtFloor.position.y = -0.004;
  courtFloor.receiveShadow = true;
  arrivalGroup.add(courtFloor);

  // Grand Arrival Driveway Granite Paving Strip & Subtle Brass Inlay
  const driveStrip = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.8, 22)), plinthMat);
  driveStrip.rotation.x = -Math.PI / 2;
  driveStrip.position.set(0, 0.001, 0);
  driveStrip.receiveShadow = true;
  arrivalGroup.add(driveStrip);

  const thresholdBrass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 0.006, 0.04)), brassTrimMat);
  thresholdBrass.position.set(0, 0.003, -4.8);
  arrivalGroup.add(thresholdBrass);

  for (const side of [-1, 1]) {
    const curb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.075, 22)), wallMat);
    curb.position.set(side * 2.5, 0.037, 0);
    curb.receiveShadow = true;
    arrivalGroup.add(curb);

    // Warm Architectural Driveway Bollard Lanterns placed wide so all 360° camera views stay clear
    for (const lz of [-7.5, 0.0, 7.5]) {
      const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.065, 0.78, 16)), wallMat);
      post.position.set(side * 3.1, 0.39, lz);
      post.castShadow = true;
      arrivalGroup.add(post);

      const lantern = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.058, 0.058, 0.14, 16)), warmStripMat);
      lantern.position.set(side * 3.1, 0.72, lz);
      arrivalGroup.add(lantern);
    }
  }

  const arrivalContactShadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.6, 6.0)), contactShadowMat);
  arrivalContactShadow.rotation.x = -Math.PI / 2;
  arrivalContactShadow.position.y = 0.003;
  arrivalGroup.add(arrivalContactShadow);

  const setMode = (mode: SceneMode) => {
    studioGroup.visible = mode === 'studio';
    garageGroup.visible = mode === 'garage';
    arrivalGroup.visible = mode === 'arrival';
  };

  const setContactShadowScale = (width: number, length: number) => {
    studioContactShadow.scale.set(width * 1.42, length * 1.24, 1);
  };

  const setContactShadowTransform = (x: number, z: number, rotY: number) => {
    studioContactShadow.position.set(x, 0.003, z);
    studioContactShadow.rotation.z = rotY;
    arrivalContactShadow.position.set(x, 0.003, z);
    arrivalContactShadow.rotation.z = rotY;
  };

  setMode('studio');

  const dispose = () => {
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    for (const t of textures) t.dispose();
  };

  return {
    studioGroup,
    garageGroup,
    arrivalGroup,
    setMode,
    setContactShadowScale,
    setContactShadowTransform,
    dispose,
  };
}
