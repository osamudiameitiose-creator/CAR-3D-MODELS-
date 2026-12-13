import * as THREE from 'three';
import type { VehicleAssetHandle } from './types';

export const ANIMATION_CLIP_NAMES = [
  'WheelSpin',
  'SteerLeft',
  'SteerRight',
  'SteerCenter',
  'DoorsOpen',
  'DoorsClose',
  'DoorDriverOpen',
  'TrunkOpen',
  'TrunkClose',
  'LoadBoot',
  'UnloadBoot',
  'HoodOpen',
  'HoodClose',
  'LightsOn',
  'LightsOff',
  'HighBeamOn',
  'HighBeamOff',
  'MirrorsFold',
  'MirrorsUnfold',
  'WipersSweep',
  'WindowsDown',
  'WindowsUp',
  'SuspensionDown',
  'SuspensionUp',
  'MascotRetract',
  'MascotDeploy',
  'Drive',
  'Idle',
] as const;

export type VehicleClipName = (typeof ANIMATION_CLIP_NAMES)[number];

const AXIS_X = new THREE.Vector3(1, 0, 0);
const AXIS_Y = new THREE.Vector3(0, 1, 0);
const AXIS_Z = new THREE.Vector3(0, 0, 1);

const easeInOutCubic = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);

function makeAxisQuatTrack(
  nodeName: string,
  axis: THREE.Vector3,
  times: number[],
  angles: number[],
): THREE.QuaternionKeyframeTrack {
  const values: number[] = [];
  const q = new THREE.Quaternion();
  for (let i = 0; i < times.length; i++) {
    q.setFromAxisAngle(axis, angles[i]);
    values.push(q.x, q.y, q.z, q.w);
  }
  return new THREE.QuaternionKeyframeTrack(`${nodeName}.quaternion`, times, values);
}

function makeSampledEaseTrack(
  nodeName: string,
  axis: THREE.Vector3,
  duration: number,
  angleStart: number,
  angleEnd: number,
  steps = 16,
  delayStart = 0,
): THREE.QuaternionKeyframeTrack {
  const times: number[] = [];
  const angles: number[] = [];
  const activeDur = Math.max(0.1, duration - delayStart);
  for (let i = 0; i <= steps; i++) {
    const tNorm = i / steps;
    const t = tNorm * duration;
    const u = THREE.MathUtils.clamp((t - delayStart) / activeDur, 0, 1);
    const eased = easeInOutCubic(u);
    times.push(Number(t.toFixed(4)));
    angles.push(THREE.MathUtils.lerp(angleStart, angleEnd, eased));
  }
  return makeAxisQuatTrack(nodeName, axis, times, angles);
}

export interface NodeRestPose {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  scale: THREE.Vector3;
}

/**
 * Captures the rest transforms for all animated nodes on the vehicle handle
 * so Reset / Stop / GLB Export always restores the exact base pose.
 */
export function getAnimatedNodes(handle: VehicleAssetHandle): THREE.Object3D[] {
  const nodes: THREE.Object3D[] = [
    handle.root,
    handle.bodyGroup,
    handle.hoodGroup,
    handle.trunkGroup,
    ...handle.doors.map((d) => d.pivot),
    ...handle.frontSteerKnuckles,
    ...handle.wheelsSpin,
    ...handle.headlightGlowGroups,
    ...handle.taillightGlowGroups,
    ...handle.highBeamGlowGroups,
    ...handle.drlGlowGroups,
    ...handle.mirrors.map((m) => m.pivot),
    ...handle.wipers.map((w) => w.pivot),
    ...handle.trunkStruts.map((s) => s.pivot),
    ...handle.luggageSlots.map((l) => l.group),
  ];
  for (const d of handle.doors) {
    if (d.handlePivot) nodes.push(d.handlePivot);
    if (d.windowSlider) nodes.push(d.windowSlider);
    if (d.umbrellaGroup) nodes.push(d.umbrellaGroup);
  }
  if (handle.steeringWheel) nodes.push(handle.steeringWheel);
  if (handle.mascotPivot) nodes.push(handle.mascotPivot);
  if (handle.mascotLid) nodes.push(handle.mascotLid);
  return nodes;
}

export function storeRestPose(handle: VehicleAssetHandle): void {
  const restMap = new Map<THREE.Object3D, NodeRestPose>();
  for (const node of getAnimatedNodes(handle)) {
    restMap.set(node, {
      position: node.position.clone(),
      quaternion: node.quaternion.clone(),
      scale: node.scale.clone(),
    });
  }
  handle.root.userData.restPose = restMap;
}

export function resetVehicleToRestPose(handle: VehicleAssetHandle): void {
  const restMap = handle.root.userData.restPose as Map<THREE.Object3D, NodeRestPose> | undefined;
  if (!restMap) return;
  for (const [node, pose] of restMap.entries()) {
    node.position.copy(pose.position);
    node.quaternion.copy(pose.quaternion);
    node.scale.copy(pose.scale);
  }
  handle.root.updateMatrixWorld(true);
}

/**
 * Generates smooth, cinematic, glTF-compatible THREE.AnimationClips
 * using QuaternionKeyframeTracks for rotations and VectorKeyframeTracks for positions/scales.
 */
export function buildVehicleAnimations(handle: VehicleAssetHandle): THREE.AnimationClip[] {
  storeRestPose(handle);

  const d = handle.spec.dimensions;
  const wheelRadius = d.wheelRadius;
  const wheelbase = d.wheelbase;

  // 1. WheelSpin: exact 1-revolution seamless loop matched to 1.8 m/s ground speed
  const spinSpeedMps = 1.8;
  const spinDuration = (2 * Math.PI * wheelRadius) / spinSpeedMps;
  const spinSteps = 16;
  const spinTimes: number[] = [];
  const spinAngles: number[] = [];
  for (let i = 0; i <= spinSteps; i++) {
    const u = i / spinSteps;
    spinTimes.push(Number((u * spinDuration).toFixed(4)));
    spinAngles.push(u * Math.PI * 2);
  }
  const wheelSpinClip = new THREE.AnimationClip(
    'WheelSpin',
    spinDuration,
    handle.wheelsSpin.map((w) => makeAxisQuatTrack(w.name, AXIS_X, spinTimes, spinAngles)),
  );

  // 2. SteerLeft, SteerRight, SteerCenter (~25 degrees front wheels + steering wheel sync)
  const maxSteerRad = THREE.MathUtils.degToRad(25);
  const steerWheelRatio = 2.2;
  const steerDur = 0.85;

  const buildSteerClip = (name: string, targetAngle: number): THREE.AnimationClip => {
    const tracks: THREE.KeyframeTrack[] = handle.frontSteerKnuckles.map((k) =>
      makeSampledEaseTrack(k.name, AXIS_Y, steerDur, 0, targetAngle, 14),
    );
    if (handle.steeringWheel) {
      tracks.push(
        makeSampledEaseTrack(
          handle.steeringWheel.name,
          AXIS_Z,
          steerDur,
          0,
          -targetAngle * steerWheelRatio,
          14,
        ),
      );
    }
    return new THREE.AnimationClip(name, steerDur, tracks);
  };

  const steerLeftClip = buildSteerClip('SteerLeft', maxSteerRad);
  const steerRightClip = buildSteerClip('SteerRight', -maxSteerRad);

  const centerDur = 0.65;
  const steerCenterTracks: THREE.KeyframeTrack[] = handle.frontSteerKnuckles.map((k) =>
    makeAxisQuatTrack(k.name, AXIS_Y, [0, centerDur], [0, 0]),
  );
  if (handle.steeringWheel) {
    steerCenterTracks.push(makeAxisQuatTrack(handle.steeringWheel.name, AXIS_Z, [0, centerDur], [0, 0]));
  }
  const steerCenterClip = new THREE.AnimationClip('SteerCenter', centerDur, steerCenterTracks);

  // 3. DoorsOpen, DoorsClose, DoorDriverOpen (handles pre-pull before door opens + Phantom umbrellas)
  const doorsOpenDur = 1.6;
  const doorsOpenTracks: THREE.KeyframeTrack[] = [];
  for (const door of handle.doors) {
    const isRear = door.pivot.name.startsWith('Door_R');
    const doorDelay = isRear ? 0.28 : 0.18;
    doorsOpenTracks.push(
      makeSampledEaseTrack(
        door.pivot.name,
        AXIS_Y,
        doorsOpenDur,
        0,
        door.openingSign * door.maxAngle,
        18,
        doorDelay,
      ),
    );
    if (door.handlePivot) {
      const pullSign = door.hingeSide === 'left' ? -1 : 1;
      const pullStart = isRear ? 0.08 : 0.0;
      doorsOpenTracks.push(
        makeAxisQuatTrack(
          door.handlePivot.name,
          AXIS_Y,
          [0, pullStart, pullStart + 0.16, pullStart + 0.34, doorsOpenDur],
          [0, 0, pullSign * 0.24, 0, 0],
        ),
      );
    }
    if (door.umbrellaGroup) {
      const basePos = door.umbrellaGroup.position;
      const slideDist = handle.spec.id === 'rolls-royce-phantom' ? 0.095 : 0.11;
      doorsOpenTracks.push(
        new THREE.VectorKeyframeTrack(
          `${door.umbrellaGroup.name}.position`,
          [0, 0.9, doorsOpenDur],
          [
            basePos.x,
            basePos.y,
            basePos.z,
            basePos.x,
            basePos.y,
            basePos.z,
            basePos.x,
            basePos.y,
            basePos.z + slideDist,
          ],
        ),
      );
    }
  }
  const doorsOpenClip = new THREE.AnimationClip('DoorsOpen', doorsOpenDur, doorsOpenTracks);

  const doorsCloseDur = 1.3;
  const doorsCloseTracks: THREE.KeyframeTrack[] = [];
  for (const door of handle.doors) {
    const isRear = door.pivot.name.startsWith('Door_R');
    doorsCloseTracks.push(
      makeSampledEaseTrack(
        door.pivot.name,
        AXIS_Y,
        doorsCloseDur,
        door.openingSign * door.maxAngle,
        0,
        18,
        isRear ? 0 : 0.08,
      ),
    );
    if (door.umbrellaGroup) {
      const basePos = door.umbrellaGroup.position;
      const slideDist = handle.spec.id === 'rolls-royce-phantom' ? 0.095 : 0.11;
      doorsCloseTracks.push(
        new THREE.VectorKeyframeTrack(
          `${door.umbrellaGroup.name}.position`,
          [0, 0.45, doorsCloseDur],
          [
            basePos.x,
            basePos.y,
            basePos.z + slideDist,
            basePos.x,
            basePos.y,
            basePos.z,
            basePos.x,
            basePos.y,
            basePos.z,
          ],
        ),
      );
    }
  }
  const doorsCloseClip = new THREE.AnimationClip('DoorsClose', doorsCloseDur, doorsCloseTracks);

  const driverDoorKey = handle.spec.driveSide === 'RHD' ? 'Door_FR' : 'Door_FL';
  const driverDoor = handle.doors.find((door) => door.pivot.name === driverDoorKey) ?? handle.doors[0];
  const doorDriverDur = 1.35;
  const driverTracks: THREE.KeyframeTrack[] = [];
  if (driverDoor) {
    driverTracks.push(
      makeSampledEaseTrack(
        driverDoor.pivot.name,
        AXIS_Y,
        doorDriverDur,
        0,
        driverDoor.openingSign * driverDoor.maxAngle,
        16,
        0.16,
      ),
    );
    if (driverDoor.handlePivot) {
      const pullSign = driverDoor.hingeSide === 'left' ? -1 : 1;
      driverTracks.push(
        makeAxisQuatTrack(
          driverDoor.handlePivot.name,
          AXIS_Y,
          [0, 0.16, 0.34, doorDriverDur],
          [0, pullSign * 0.24, 0, 0],
        ),
      );
    }
  }
  const doorDriverOpenClip = new THREE.AnimationClip('DoorDriverOpen', doorDriverDur, driverTracks);

  // 4. TrunkOpen / TrunkClose + Gas Strut Articulation + HoodOpen / HoodClose
  const trunkMaxAngle =
    handle.spec.bodyType === 'suv' ? 1.06 : handle.spec.id === 'rolls-royce-phantom' ? 0.98 : 0.82;
  const trunkOpenDur = 1.3;
  const trunkCloseDur = 1.15;
  const trunkOpenTracks: THREE.KeyframeTrack[] = [
    makeSampledEaseTrack(handle.trunkGroup.name, AXIS_X, trunkOpenDur, 0, trunkMaxAngle, 16),
    ...handle.trunkStruts.map((s) =>
      makeSampledEaseTrack(s.pivot.name, AXIS_X, trunkOpenDur, s.restRotX, s.openRotX, 16),
    ),
  ];
  const trunkCloseTracks: THREE.KeyframeTrack[] = [
    makeSampledEaseTrack(handle.trunkGroup.name, AXIS_X, trunkCloseDur, trunkMaxAngle, 0, 16),
    ...handle.trunkStruts.map((s) =>
      makeSampledEaseTrack(s.pivot.name, AXIS_X, trunkCloseDur, s.openRotX, s.restRotX, 16),
    ),
  ];
  const trunkOpenClip = new THREE.AnimationClip('TrunkOpen', trunkOpenDur, trunkOpenTracks);
  const trunkCloseClip = new THREE.AnimationClip('TrunkClose', trunkCloseDur, trunkCloseTracks);

  // 4B. LoadBoot & UnloadBoot (Open boot -> lift 6 luggage props over sill onto floor; Unload -> lift out -> close)
  const loadDur = 3.2;
  const loadTracks: THREE.KeyframeTrack[] = [
    makeSampledEaseTrack(handle.trunkGroup.name, AXIS_X, 0.85, 0, trunkMaxAngle, 14),
    ...handle.trunkStruts.map((s) =>
      makeSampledEaseTrack(s.pivot.name, AXIS_X, 0.85, s.restRotX, s.openRotX, 14),
    ),
  ];
  const unloadDur = 3.1;
  const unloadTracks: THREE.KeyframeTrack[] = [
    makeSampledEaseTrack(handle.trunkGroup.name, AXIS_X, unloadDur, trunkMaxAngle, 0, 18, 2.2),
    ...handle.trunkStruts.map((s) =>
      makeSampledEaseTrack(s.pivot.name, AXIS_X, unloadDur, s.openRotX, s.restRotX, 18, 2.2),
    ),
  ];

  for (const slot of handle.luggageSlots) {
    const t0 = 0.65 + slot.delay * 2.1;
    const tMid = t0 + 0.55;
    const tEnd = Math.min(loadDur - 0.1, t0 + 1.05);
    const sillMidX = (slot.parkedPos.x + slot.loadedPos.x) * 0.5;
    const sillMidZ = handle.spec.dimensions.length * -0.5 + 0.08;

    loadTracks.push(
      new THREE.VectorKeyframeTrack(
        `${slot.group.name}.position`,
        [0, t0, tMid, tEnd, loadDur],
        [
          slot.parkedPos.x, slot.parkedPos.y, slot.parkedPos.z,
          slot.parkedPos.x, slot.parkedPos.y, slot.parkedPos.z,
          sillMidX, slot.sillClearY, sillMidZ,
          slot.loadedPos.x, slot.loadedPos.y, slot.loadedPos.z,
          slot.loadedPos.x, slot.loadedPos.y, slot.loadedPos.z,
        ],
      ),
      new THREE.VectorKeyframeTrack(
        `${slot.group.name}.scale`,
        [0, Math.max(0.05, t0 - 0.05), t0 + 0.18, loadDur],
        [0.001, 0.001, 0.001, 0.001, 0.001, 0.001, 1, 1, 1, 1, 1, 1],
      ),
      makeAxisQuatTrack(
        slot.group.name,
        AXIS_Y,
        [0, t0, tEnd, loadDur],
        [0, 0, slot.loadedRotY, slot.loadedRotY],
      ),
    );

    const u0 = 0.15 + (0.46 - slot.delay) * 1.9;
    const uMid = u0 + 0.5;
    const uEnd = Math.min(2.15, u0 + 0.95);
    unloadTracks.push(
      new THREE.VectorKeyframeTrack(
        `${slot.group.name}.position`,
        [0, u0, uMid, uEnd, unloadDur],
        [
          slot.loadedPos.x, slot.loadedPos.y, slot.loadedPos.z,
          slot.loadedPos.x, slot.loadedPos.y, slot.loadedPos.z,
          sillMidX, slot.sillClearY, sillMidZ,
          slot.parkedPos.x, slot.parkedPos.y, slot.parkedPos.z,
          slot.parkedPos.x, slot.parkedPos.y, slot.parkedPos.z,
        ],
      ),
      new THREE.VectorKeyframeTrack(
        `${slot.group.name}.scale`,
        [0, uEnd - 0.15, uEnd + 0.08, unloadDur],
        [1, 1, 1, 1, 1, 1, 0.001, 0.001, 0.001, 0.001, 0.001, 0.001],
      ),
      makeAxisQuatTrack(
        slot.group.name,
        AXIS_Y,
        [0, u0, uEnd, unloadDur],
        [slot.loadedRotY, slot.loadedRotY, 0, 0],
      ),
    );
  }
  const loadBootClip = new THREE.AnimationClip('LoadBoot', loadDur, loadTracks);
  const unloadBootClip = new THREE.AnimationClip('UnloadBoot', unloadDur, unloadTracks);

  const hoodMaxAngle = -0.66;
  const hoodOpenDur = 1.25;
  const hoodCloseDur = 1.1;
  const hoodOpenClip = new THREE.AnimationClip('HoodOpen', hoodOpenDur, [
    makeSampledEaseTrack(handle.hoodGroup.name, AXIS_X, hoodOpenDur, 0, hoodMaxAngle, 16),
  ]);
  const hoodCloseClip = new THREE.AnimationClip('HoodClose', hoodCloseDur, [
    makeSampledEaseTrack(handle.hoodGroup.name, AXIS_X, hoodCloseDur, hoodMaxAngle, 0, 16),
  ]);

  // 5. LightsOn, LightsOff, HighBeamOn, HighBeamOff
  const allGlowGroups = [
    ...handle.headlightGlowGroups,
    ...handle.taillightGlowGroups,
    ...handle.drlGlowGroups,
  ];
  const lightsOnDur = 0.65;
  const lightsOffDur = 0.55;
  const offS = 0.001;

  const lightsOnClip = new THREE.AnimationClip(
    'LightsOn',
    lightsOnDur,
    allGlowGroups.map(
      (g) =>
        new THREE.VectorKeyframeTrack(
          `${g.name}.scale`,
          [0, 0.14, 0.36, lightsOnDur],
          [offS, offS, offS, 0.85, 0.85, 0.85, 1.06, 1.06, 1.06, 1, 1, 1],
        ),
    ),
  );

  const lightsOffClip = new THREE.AnimationClip(
    'LightsOff',
    lightsOffDur,
    allGlowGroups.map(
      (g) =>
        new THREE.VectorKeyframeTrack(
          `${g.name}.scale`,
          [0, 0.2, lightsOffDur],
          [1, 1, 1, 0.45, 0.45, 0.45, offS, offS, offS],
        ),
    ),
  );

  const hbDur = 0.45;
  const highBeamOnClip = new THREE.AnimationClip(
    'HighBeamOn',
    hbDur,
    handle.highBeamGlowGroups.map(
      (g) =>
        new THREE.VectorKeyframeTrack(
          `${g.name}.scale`,
          [0, hbDur * 0.5, hbDur],
          [offS, offS, offS, 1.1, 1.1, 1.1, 1, 1, 1],
        ),
    ),
  );
  const highBeamOffClip = new THREE.AnimationClip(
    'HighBeamOff',
    hbDur,
    handle.highBeamGlowGroups.map(
      (g) =>
        new THREE.VectorKeyframeTrack(
          `${g.name}.scale`,
          [0, hbDur],
          [1, 1, 1, offS, offS, offS],
        ),
    ),
  );

  // 5B. MirrorsFold / MirrorsUnfold, WipersSweep, WindowsDown / WindowsUp
  const mirrorDur = 0.75;
  const mirrorsFoldClip = new THREE.AnimationClip(
    'MirrorsFold',
    mirrorDur,
    handle.mirrors.map((m) =>
      makeSampledEaseTrack(m.pivot.name, AXIS_Y, mirrorDur, 0, m.side * 1.15, 12),
    ),
  );
  const mirrorsUnfoldClip = new THREE.AnimationClip(
    'MirrorsUnfold',
    mirrorDur,
    handle.mirrors.map((m) =>
      makeSampledEaseTrack(m.pivot.name, AXIS_Y, mirrorDur, m.side * 1.15, 0, 12),
    ),
  );

  const wipersDur = 1.6;
  const wipersSweepClip = new THREE.AnimationClip(
    'WipersSweep',
    wipersDur,
    handle.wipers.map((w) =>
      makeAxisQuatTrack(
        w.pivot.name,
        AXIS_Z,
        [0, 0.38, 0.78, 1.18, wipersDur],
        [0, 1.24, 0.08, 1.24, 0],
      ),
    ),
  );

  const winDur = 0.95;
  const windowsDownTracks: THREE.KeyframeTrack[] = [];
  const windowsUpTracks: THREE.KeyframeTrack[] = [];
  for (const door of handle.doors) {
    if (!door.windowSlider) continue;
    const baseY = door.windowSlider.position.y;
    const dropY = baseY - door.windowMaxDrop;
    windowsDownTracks.push(
      new THREE.VectorKeyframeTrack(
        `${door.windowSlider.name}.position`,
        [0, winDur],
        [0, baseY, 0, 0, dropY, 0],
      ),
    );
    windowsUpTracks.push(
      new THREE.VectorKeyframeTrack(
        `${door.windowSlider.name}.position`,
        [0, winDur],
        [0, dropY, 0, 0, baseY, 0],
      ),
    );
  }
  const windowsDownClip = new THREE.AnimationClip('WindowsDown', winDur, windowsDownTracks);
  const windowsUpClip = new THREE.AnimationClip('WindowsUp', winDur, windowsUpTracks);

  // 5C. Air Suspension Height + Phantom Spirit of Ecstasy Retract / Deploy
  const suspDur = 0.85;
  const suspDownClip = new THREE.AnimationClip('SuspensionDown', suspDur, [
    new THREE.VectorKeyframeTrack(
      `${handle.bodyGroup.name}.position`,
      [0, suspDur * 0.5, suspDur],
      [0, 0, 0, 0, -0.02, 0, 0, -0.034, 0],
    ),
  ]);
  const suspUpClip = new THREE.AnimationClip('SuspensionUp', suspDur, [
    new THREE.VectorKeyframeTrack(
      `${handle.bodyGroup.name}.position`,
      [0, suspDur * 0.5, suspDur],
      [0, 0, 0, 0, 0.02, 0, 0, 0.036, 0],
    ),
  ]);

  const mascotDur = 0.8;
  const mascotRetractTracks: THREE.KeyframeTrack[] = [];
  const mascotDeployTracks: THREE.KeyframeTrack[] = [];
  if (handle.mascotPivot) {
    const mp = handle.mascotPivot.position;
    mascotRetractTracks.push(
      new THREE.VectorKeyframeTrack(
        `${handle.mascotPivot.name}.position`,
        [0, mascotDur * 0.75, mascotDur],
        [mp.x, mp.y, mp.z, mp.x, mp.y - 0.105, mp.z, mp.x, mp.y - 0.105, mp.z],
      ),
      new THREE.VectorKeyframeTrack(
        `${handle.mascotPivot.name}.scale`,
        [0, mascotDur * 0.7, mascotDur],
        [1, 1, 1, 1, 1, 1, 0.001, 0.001, 0.001],
      ),
    );
    mascotDeployTracks.push(
      new THREE.VectorKeyframeTrack(
        `${handle.mascotPivot.name}.position`,
        [0, mascotDur * 0.25, mascotDur],
        [mp.x, mp.y - 0.105, mp.z, mp.x, mp.y - 0.105, mp.z, mp.x, mp.y, mp.z],
      ),
      new THREE.VectorKeyframeTrack(
        `${handle.mascotPivot.name}.scale`,
        [0, mascotDur * 0.25, mascotDur],
        [0.001, 0.001, 0.001, 1, 1, 1, 1, 1, 1],
      ),
    );
    if (handle.mascotLid) {
      mascotRetractTracks.push(
        new THREE.VectorKeyframeTrack(
          `${handle.mascotLid.name}.scale`,
          [0, mascotDur * 0.7, mascotDur],
          [0.001, 1, 0.001, 0.001, 1, 0.001, 1, 1, 1],
        ),
      );
      mascotDeployTracks.push(
        new THREE.VectorKeyframeTrack(
          `${handle.mascotLid.name}.scale`,
          [0, mascotDur * 0.3, mascotDur],
          [1, 1, 1, 0.001, 1, 0.001, 0.001, 1, 0.001],
        ),
      );
    }
  }
  const mascotRetractClip = new THREE.AnimationClip('MascotRetract', mascotDur, mascotRetractTracks);
  const mascotDeployClip = new THREE.AnimationClip('MascotDeploy', mascotDur, mascotDeployTracks);

  // 6. Drive: smooth curved Arrival Court approach from gates (-0.95, 0, -10.5) to (0, 0, 0)
  const driveDur = 5.4;
  const driveSteps = 60;
  const arrivalCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(-0.95, 0, -10.5),
    new THREE.Vector3(-0.85, 0, -6.8),
    new THREE.Vector3(-0.22, 0, -3.1),
    new THREE.Vector3(0, 0, 0),
  );

  const driveTimes: number[] = [];
  const rootPositions: number[] = [];
  const rootQuats: number[] = [];
  const bodyPositions: number[] = [];
  const bodyQuats: number[] = [];
  const steerAngles: number[] = [];
  const wheelSpinAngles: number[] = [];

  const sampledPoints: THREE.Vector3[] = [];
  const sampledSpeeds: number[] = [];
  const sampledHeadings: number[] = [];

  for (let i = 0; i <= driveSteps; i++) {
    const tNorm = i / driveSteps;
    const t = tNorm * driveDur;
    driveTimes.push(Number(t.toFixed(4)));

    const moveNorm = THREE.MathUtils.clamp(t / 4.75, 0, 1);
    const u = moveNorm < 0.35
      ? (moveNorm / 0.35) * (moveNorm / 0.35) * 0.24
      : moveNorm < 0.72
        ? 0.24 + ((moveNorm - 0.35) / 0.37) * 0.48
        : 0.72 + easeOutCubic((moveNorm - 0.72) / 0.28) * 0.28;

    const pt = arrivalCurve.getPoint(u);
    const tan = arrivalCurve.getTangent(u);
    sampledPoints.push(pt);
    sampledHeadings.push(Math.atan2(tan.x, tan.z));
  }

  let cumulativeDist = 0;
  const dtStep = driveDur / driveSteps;
  const qTemp = new THREE.Quaternion();
  const eulerTemp = new THREE.Euler();

  for (let i = 0; i <= driveSteps; i++) {
    const pt = sampledPoints[i];
    const prevPt = sampledPoints[Math.max(0, i - 1)];
    const ds = i === 0 ? 0 : pt.distanceTo(prevPt);
    cumulativeDist += ds;
    const speed = ds / dtStep;
    sampledSpeeds.push(speed);

    rootPositions.push(pt.x, 0, pt.z);

    const heading = sampledHeadings[i];
    qTemp.setFromAxisAngle(AXIS_Y, heading);
    rootQuats.push(qTemp.x, qTemp.y, qTemp.z, qTemp.w);

    wheelSpinAngles.push(cumulativeDist / wheelRadius);

    const nextIdx = Math.min(driveSteps, i + 1);
    const prevIdx = Math.max(0, i - 1);
    const segDist = sampledPoints[nextIdx].distanceTo(sampledPoints[prevIdx]);
    const dHead = sampledHeadings[nextIdx] - sampledHeadings[prevIdx];
    const kappa = segDist > 0.02 ? dHead / segDist : 0;
    const speedFade = THREE.MathUtils.smoothstep(speed, 0.05, 0.5);
    const rawSteer = Math.atan(wheelbase * kappa) * speedFade;
    steerAngles.push(THREE.MathUtils.clamp(rawSteer, -maxSteerRad, maxSteerRad));
  }

  for (let i = 0; i <= driveSteps; i++) {
    const t = driveTimes[i];
    const prevSpeed = sampledSpeeds[Math.max(0, i - 1)];
    const nextSpeed = sampledSpeeds[Math.min(driveSteps, i + 1)];
    const accel = (nextSpeed - prevSpeed) / (2 * dtStep);

    let pitch = THREE.MathUtils.clamp(-accel * 0.011, -0.012, 0.024);
    if (t > 4.6) {
      const settleT = t - 4.6;
      pitch += -0.008 * Math.exp(-settleT * 4.5) * Math.sin(settleT * 8.5);
    }
    const roll = THREE.MathUtils.clamp(steerAngles[i] * sampledSpeeds[i] * 0.012, -0.014, 0.014);
    const bounceY = -Math.abs(pitch) * 0.18;

    bodyPositions.push(0, bounceY, 0);
    eulerTemp.set(pitch, 0, roll, 'XYZ');
    qTemp.setFromEuler(eulerTemp);
    bodyQuats.push(qTemp.x, qTemp.y, qTemp.z, qTemp.w);
  }

  const driveTracks: THREE.KeyframeTrack[] = [
    new THREE.VectorKeyframeTrack(`${handle.root.name}.position`, driveTimes, rootPositions),
    new THREE.QuaternionKeyframeTrack(`${handle.root.name}.quaternion`, driveTimes, rootQuats),
    new THREE.VectorKeyframeTrack(`${handle.bodyGroup.name}.position`, driveTimes, bodyPositions),
    new THREE.QuaternionKeyframeTrack(`${handle.bodyGroup.name}.quaternion`, driveTimes, bodyQuats),
    ...handle.wheelsSpin.map((w) => makeAxisQuatTrack(w.name, AXIS_X, driveTimes, wheelSpinAngles)),
    ...handle.frontSteerKnuckles.map((k) => makeAxisQuatTrack(k.name, AXIS_Y, driveTimes, steerAngles)),
  ];
  if (handle.steeringWheel) {
    driveTracks.push(
      makeAxisQuatTrack(
        handle.steeringWheel.name,
        AXIS_Z,
        driveTimes,
        steerAngles.map((a) => -a * steerWheelRatio),
      ),
    );
  }
  const driveClip = new THREE.AnimationClip('Drive', driveDur, driveTracks);

  // 7. Idle: subtle seamless looping suspension bob & body roll settle
  const idleDur = 3.6;
  const idleSteps = 24;
  const idleTimes: number[] = [];
  const idleBodyPos: number[] = [];
  const idleBodyQuat: number[] = [];

  for (let i = 0; i <= idleSteps; i++) {
    const u = i / idleSteps;
    const t = u * idleDur;
    idleTimes.push(Number(t.toFixed(4)));
    const phase = u * Math.PI * 2;
    const yBob = Math.sin(phase) * 0.0055;
    const pitch = Math.cos(phase) * 0.0024;
    const roll = Math.sin(phase * 0.5 * 2 + 0.6) * 0.0018;
    idleBodyPos.push(0, yBob, 0);
    eulerTemp.set(pitch, 0, roll, 'XYZ');
    qTemp.setFromEuler(eulerTemp);
    idleBodyQuat.push(qTemp.x, qTemp.y, qTemp.z, qTemp.w);
  }

  const idleClip = new THREE.AnimationClip('Idle', idleDur, [
    new THREE.VectorKeyframeTrack(`${handle.bodyGroup.name}.position`, idleTimes, idleBodyPos),
    new THREE.QuaternionKeyframeTrack(`${handle.bodyGroup.name}.quaternion`, idleTimes, idleBodyQuat),
  ]);

  return [
    wheelSpinClip,
    steerLeftClip,
    steerRightClip,
    steerCenterClip,
    doorsOpenClip,
    doorsCloseClip,
    doorDriverOpenClip,
    trunkOpenClip,
    trunkCloseClip,
    loadBootClip,
    unloadBootClip,
    hoodOpenClip,
    hoodCloseClip,
    lightsOnClip,
    lightsOffClip,
    highBeamOnClip,
    highBeamOffClip,
    mirrorsFoldClip,
    mirrorsUnfoldClip,
    wipersSweepClip,
    windowsDownClip,
    windowsUpClip,
    suspDownClip,
    suspUpClip,
    mascotRetractClip,
    mascotDeployClip,
    driveClip,
    idleClip,
  ];
}
