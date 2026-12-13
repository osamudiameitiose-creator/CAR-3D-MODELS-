import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import type { VehicleClipName } from '../three/animations';
import { resetVehicleToRestPose } from '../three/animations';
import { buildShowroomStages, type SceneMode, type StageContext } from '../three/environments/showroomStage';
import { exportAllVehiclesBundle, exportVehicleAsset, formatVehicleExportBase } from '../three/exporter';
import type { PaintSwatch, VehicleAssetHandle, VehicleId } from '../three/types';
import { getVehicleEntry, VEHICLE_COLLECTION } from '../three/vehicles/registry';

export type CameraPreset = 'hero' | 'front' | 'side' | 'rear' | 'top' | 'interior';
export type TurnSignalMode = 'off' | 'left' | 'right' | 'hazard';
export type DriveGearMode = 'park' | 'drive' | 'reverse';
export type SuspensionMode = 'access' | 'normal' | 'high';
export type DoorKey = 'FL' | 'FR' | 'RL' | 'RR';

export interface ShowroomViewportProps {
  selectedId: VehicleId;
  sceneMode: SceneMode;
  doorsOpen: boolean;
  trunkOpen: boolean;
  bootLoaded: boolean;
  lightsOn: boolean;
  highBeamsOn: boolean;
  drlOn: boolean;
  ambientOn: boolean;
  mirrorsFolded: boolean;
  wipersOn: boolean;
  windowsDown: Record<DoorKey, boolean>;
  suspensionMode: SuspensionMode;
  mascotRetracted: boolean;
  turnSignal: TurnSignalMode;
  driveGear: DriveGearMode;
  brakeActive: boolean;
  driveResetNonce: number;
  steerAngleDeg: number;
  swatchIndex: number;
  arrivalRollActive: boolean;
  activeClipName: VehicleClipName | null;
  animPlaying: boolean;
  animLoop: boolean;
  animSpeed: number;
  animTriggerNonce: number;
  onSelectVehicle: (id: VehicleId) => void;
  onContextLostChange?: (lost: boolean) => void;
}

export interface ShowroomViewportRef {
  applyCameraPreset: (preset: CameraPreset) => void;
  exportCurrentVehicle: (binary: boolean) => Promise<void>;
  exportAllBundle: (onProgress?: (done: number, total: number, name: string) => void) => Promise<void>;
}

const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _rayMouse = new THREE.Vector2();
const _worldPos = new THREE.Vector3();
const _worldQuat = new THREE.Quaternion();
const _worldEuler = new THREE.Euler(0, 0, 0, 'YXZ');

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export const ShowroomViewport = forwardRef<ShowroomViewportRef, ShowroomViewportProps>(
  function ShowroomViewport(
    {
      selectedId,
      sceneMode,
      doorsOpen,
      trunkOpen,
      bootLoaded,
      lightsOn,
      highBeamsOn,
      drlOn,
      ambientOn,
      mirrorsFolded,
      wipersOn,
      windowsDown,
      suspensionMode,
      mascotRetracted,
      turnSignal,
      driveGear,
      brakeActive,
      driveResetNonce,
      steerAngleDeg,
      swatchIndex,
      arrivalRollActive,
      activeClipName,
      animPlaying,
      animLoop,
      animSpeed,
      animTriggerNonce,
      onSelectVehicle,
      onContextLostChange,
    },
    ref,
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);

    const propsRef = useRef({
      selectedId,
      sceneMode,
      doorsOpen,
      trunkOpen,
      bootLoaded,
      lightsOn,
      highBeamsOn,
      drlOn,
      ambientOn,
      mirrorsFolded,
      wipersOn,
      windowsDown,
      suspensionMode,
      mascotRetracted,
      turnSignal,
      driveGear,
      brakeActive,
      driveResetNonce,
      steerAngleDeg,
      swatchIndex,
      arrivalRollActive,
      activeClipName,
      animPlaying,
      animLoop,
      animSpeed,
      animTriggerNonce,
      onSelectVehicle,
    });
    propsRef.current = {
      selectedId,
      sceneMode,
      doorsOpen,
      trunkOpen,
      bootLoaded,
      lightsOn,
      highBeamsOn,
      drlOn,
      ambientOn,
      mirrorsFolded,
      wipersOn,
      windowsDown,
      suspensionMode,
      mascotRetracted,
      turnSignal,
      driveGear,
      brakeActive,
      driveResetNonce,
      steerAngleDeg,
      swatchIndex,
      arrivalRollActive,
      activeClipName,
      animPlaying,
      animLoop,
      animSpeed,
      animTriggerNonce,
      onSelectVehicle,
    };

    const runtimeRef = useRef<{
      isSoftwareGl: boolean;
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      renderer: THREE.WebGLRenderer;
      controls: OrbitControls;
      stage: StageContext;
      vehiclesGroup: THREE.Group;
      activeHandles: Map<VehicleId, VehicleAssetHandle>;
      activeAnchors: Map<VehicleId, THREE.Group>;
      syncAnimationClip: () => void;
      syncAnimationPlaybackParams: () => void;
      refreshMixerPose: () => void;
      requestRender: () => void;
      startCameraTransition: (pos: THREE.Vector3, look: THREE.Vector3) => void;
      rebuildVehicles: () => void;
      resetDrivePose: () => void;
    } | null>(null);

    useImperativeHandle(ref, () => {
      const computeCameraPose = (
        preset: CameraPreset,
        vid: VehicleId,
        mode: SceneMode,
        outPos: THREE.Vector3,
        outLook: THREE.Vector3,
      ) => {
        const rt = runtimeRef.current;
        if (!rt) return;

        const targetId: VehicleId = mode === 'arrival' ? 'mercedes-s-class-julian' : vid;
        const entry = getVehicleEntry(targetId);
        const d = entry.spec.dimensions;

        let anchorX = 0;
        let anchorZ = 0;
        let rotY = 0;

        const handle = rt.activeHandles.get(targetId);
        if (handle) {
          handle.root.updateWorldMatrix(true, false);
          handle.root.getWorldPosition(_worldPos);
          handle.root.getWorldQuaternion(_worldQuat);
          _worldEuler.setFromQuaternion(_worldQuat, 'YXZ');
          anchorX = _worldPos.x;
          anchorZ = _worldPos.z;
          rotY = _worldEuler.y;
        } else if (mode === 'garage' && entry.spec.role === 'garage') {
          [anchorX, anchorZ, rotY] = entry.garageSlot;
        }

        const sinY = Math.sin(rotY);
        const cosY = Math.cos(rotY);
        const toWorld = (lx: number, ly: number, lz: number, out: THREE.Vector3) => {
          out.set(anchorX + lx * cosY + lz * sinY, ly, anchorZ - lx * sinY + lz * cosY);
        };

        const vFov = THREE.MathUtils.degToRad(rt.camera.fov);
        const hFov = 2 * Math.atan(Math.tan(vFov * 0.5) * Math.max(0.5, rt.camera.aspect));
        const fitWidth = (spanW: number, spanH: number, margin = 1.32) => {
          const distH = (spanW * 0.5 * margin) / Math.tan(hFov * 0.5);
          const distV = (spanH * 0.5 * margin) / Math.tan(vFov * 0.5);
          return Math.max(distH, distV);
        };

        switch (preset) {
          case 'front': {
            const dist = d.length * 0.5 + fitWidth(d.width * 1.25, d.height * 1.15, 1.38);
            toWorld(0, d.height * 0.58, dist, outPos);
            toWorld(0, d.height * 0.42, d.length * 0.14, outLook);
            break;
          }
          case 'rear': {
            const dist = d.length * 0.5 + fitWidth(d.width * 1.25, d.height * 1.15, 1.38);
            toWorld(0, d.height * 0.62, -dist, outPos);
            toWorld(0, d.height * 0.44, -d.length * 0.14, outLook);
            break;
          }
          case 'side': {
            const dist = d.width * 0.5 + fitWidth(d.length * 1.06, d.height * 1.2, 1.26);
            toWorld(dist, d.height * 0.64, 0, outPos);
            toWorld(0, d.height * 0.44, 0, outLook);
            break;
          }
          case 'top': {
            const dist = Math.max(fitWidth(d.width * 1.45, d.length * 1.15, 1.34), d.height * 2.5);
            toWorld(0, dist + d.height * 0.45, -dist * 0.04, outPos);
            toWorld(0, d.height * 0.45, 0, outLook);
            break;
          }
          case 'interior': {
            const camY = THREE.MathUtils.lerp(d.beltlineY, d.height, 0.34);
            const lookY = d.beltlineY - 0.14;
            const xDir = entry.spec.driveSide === 'RHD' ? -1 : 1;
            toWorld(-0.02 * xDir, camY, -0.34, outPos);
            toWorld(d.width * 0.12 * xDir, lookY, 0.62, outLook);
            break;
          }
          case 'hero':
          default: {
            const diagSpan = Math.hypot(d.length * 0.72, d.width * 0.72);
            const dist = fitWidth(diagSpan, d.height * 1.35, 1.35);
            const mult = mode === 'garage' ? 0.92 : 1.0;
            toWorld(dist * 0.66 * mult, Math.max(1.55, d.height * 1.18), dist * 0.75 * mult, outPos);
            toWorld(0, d.height * 0.42, 0, outLook);
            break;
          }
        }
      };

      return {
        applyCameraPreset: (preset: CameraPreset) => {
          const rt = runtimeRef.current;
          if (!rt) return;
          const { selectedId: sid, sceneMode: mode } = propsRef.current;
          computeCameraPose(preset, sid, mode, _camTargetPos, _camTargetLook);
          rt.startCameraTransition(_camTargetPos, _camTargetLook);
        },
        exportCurrentVehicle: async (binary: boolean) => {
          const rt = runtimeRef.current;
          if (!rt) return;
          const entry = getVehicleEntry(propsRef.current.selectedId);
          let handle = rt.activeHandles.get(entry.spec.id);
          if (!handle) {
            handle = entry.build({
              isSoftwareGl: rt.isSoftwareGl,
              anisotropy: rt.renderer.capabilities.getMaxAnisotropy(),
            });
          }
          const prevPos = handle.root.position.clone();
          const prevRot = handle.root.rotation.clone();
          handle.root.position.set(0, 0, 0);
          handle.root.rotation.set(0, 0, 0);
          handle.root.updateMatrixWorld(true);
          try {
            const filename = formatVehicleExportBase(entry.spec);
            await exportVehicleAsset(handle, filename, binary);
          } finally {
            handle.root.position.copy(prevPos);
            handle.root.rotation.copy(prevRot);
            rt.refreshMixerPose();
            handle.root.updateMatrixWorld(true);
            if (!rt.activeHandles.has(entry.spec.id)) {
              handle.dispose();
            }
            rt.requestRender();
          }
        },
        exportAllBundle: async (onProgress) => {
          const rt = runtimeRef.current;
          await exportAllVehiclesBundle(rt?.isSoftwareGl ?? false, onProgress);
        },
      };
    });

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = detectSoftwareWebGL();
      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setSize(container.clientWidth, container.clientHeight);
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#0b0d10');
      scene.fog = new THREE.FogExp2('#0b0d10', 0.022);

      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTexture;
      pmremGenerator.dispose();

      const camera = new THREE.PerspectiveCamera(
        38,
        Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
        0.04,
        120,
      );
      camera.position.set(4.2, 1.85, 4.6);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.06;
      controls.minDistance = 0.35;
      controls.maxDistance = 28;
      controls.maxPolarAngle = Math.PI * 0.485;
      controls.minPolarAngle = 0.02;
      controls.target.set(0, 0.72, 0);

      const keyLight = new THREE.DirectionalLight('#fff3df', 2.4);
      keyLight.position.set(8, 12, 9);
      keyLight.castShadow = !isSoftwareGl;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 36;
      keyLight.shadow.camera.left = -12;
      keyLight.shadow.camera.right = 12;
      keyLight.shadow.camera.top = 12;
      keyLight.shadow.camera.bottom = -12;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
      scene.add(keyLight);

      const hemiLight = new THREE.HemisphereLight('#9cc2e8', '#1d1c1a', 0.95);
      scene.add(hemiLight);

      const rimLight = new THREE.DirectionalLight('#cce4ff', 1.45);
      rimLight.position.set(-9, 7, -10);
      scene.add(rimLight);

      if (!isSoftwareGl) {
        RectAreaLightUniformsLib.init();
        const overheadSoftbox = new THREE.RectAreaLight('#fffbf0', 4.5, 5.5, 2.6);
        overheadSoftbox.position.set(0, 4.4, 0.3);
        overheadSoftbox.lookAt(0, 0.6, 0);
        scene.add(overheadSoftbox);

        const flankSoftbox = new THREE.RectAreaLight('#dbeafe', 2.4, 5.0, 1.5);
        flankSoftbox.position.set(-5.2, 2.2, 1.0);
        flankSoftbox.lookAt(0, 0.7, 0);
        scene.add(flankSoftbox);
      }

      const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      const stage = buildShowroomStages(anisotropy);
      scene.add(stage.studioGroup);
      scene.add(stage.garageGroup);
      scene.add(stage.arrivalGroup);

      const vehiclesGroup = new THREE.Group();
      vehiclesGroup.name = 'Cross_Estate_Vehicles';
      scene.add(vehiclesGroup);

      const activeHandles = new Map<VehicleId, VehicleAssetHandle>();
      const activeAnchors = new Map<VehicleId, THREE.Group>();

      let frameId = 0;
      let renderBusy = false;
      let renderDirty = false;
      let lastTime = performance.now();

      // Live damped states
      let currentDoorOpenAmt = 0;
      let currentTrunkOpenAmt = 0;
      let currentBootLoadAmt = 0;
      let currentMirrorFoldAmt = 0;
      let currentMascotRetractAmt = 0;
      let currentSuspY = 0;
      let currentWiperPhase = 0;
      let currentWiperSweepAmt = 0;
      const currentWindowAmt: Record<DoorKey, number> = { FL: 0, FR: 0, RL: 0, RR: 0 };

      let currentSteerRad = 0;
      let currentWheelSpinRad = 0;
      let arrivalZOffset = 0;
      let driveVelocity = 0;
      let prevDriveVelocity = 0;
      let drivePosX = 0;
      let drivePosZ = 0;
      let driveHeading = 0;
      let blinkClock = 0;

      let mixer: THREE.AnimationMixer | null = null;
      let mixerHandle: VehicleAssetHandle | null = null;
      let activeAction: THREE.AnimationAction | null = null;
      let currentClipName: VehicleClipName | null = null;
      let lastTriggerNonce = -1;

      const teardownMixer = () => {
        if (mixer && mixerHandle) {
          mixer.stopAllAction();
          mixer.uncacheRoot(mixerHandle.root);
          resetVehicleToRestPose(mixerHandle);
        }
        mixer = null;
        mixerHandle = null;
        activeAction = null;
        currentClipName = null;
      };

      const syncAnimationPlaybackParams = () => {
        const p = propsRef.current;
        if (mixer) {
          mixer.timeScale = p.animPlaying ? p.animSpeed : 0;
        }
        if (activeAction) {
          if (p.animLoop) {
            activeAction.setLoop(THREE.LoopRepeat, Infinity);
            activeAction.clampWhenFinished = false;
            if (!activeAction.isRunning() && p.animPlaying) {
              activeAction.paused = false;
              activeAction.play();
            }
          } else {
            activeAction.setLoop(THREE.LoopOnce, 1);
            activeAction.clampWhenFinished = true;
          }
        }
        requestRender();
      };

      const syncAnimationClip = () => {
        const p = propsRef.current;
        const targetId: VehicleId =
          p.sceneMode === 'arrival' ? 'mercedes-s-class-julian' : p.selectedId;
        const handle = activeHandles.get(targetId) ?? null;

        if (!p.activeClipName || !handle) {
          teardownMixer();
          requestRender();
          return;
        }

        if (mixerHandle !== handle) {
          teardownMixer();
          mixer = new THREE.AnimationMixer(handle.root);
          mixerHandle = handle;
        }

        if (!mixer) return;

        const clipChanged =
          currentClipName !== p.activeClipName || lastTriggerNonce !== p.animTriggerNonce;
        lastTriggerNonce = p.animTriggerNonce;

        if (clipChanged) {
          const clip = THREE.AnimationClip.findByName(handle.clips, p.activeClipName);
          if (!clip) {
            teardownMixer();
            return;
          }
          const nextAction = mixer.clipAction(clip);
          const prevAction = activeAction;

          for (const entryClip of handle.clips) {
            const act = mixer.existingAction(entryClip);
            if (act && act !== prevAction && act !== nextAction) {
              act.stop();
            }
          }

          nextAction.enabled = true;
          nextAction.paused = false;
          nextAction.reset();
          nextAction.setEffectiveTimeScale(1);
          nextAction.setEffectiveWeight(1);
          if (p.animLoop) {
            nextAction.setLoop(THREE.LoopRepeat, Infinity);
            nextAction.clampWhenFinished = false;
          } else {
            nextAction.setLoop(THREE.LoopOnce, 1);
            nextAction.clampWhenFinished = true;
          }
          nextAction.play();

          if (prevAction && prevAction !== nextAction && prevAction.enabled) {
            prevAction.crossFadeTo(nextAction, 0.35, false);
          }

          activeAction = nextAction;
          currentClipName = p.activeClipName;
        }

        syncAnimationPlaybackParams();
      };

      const refreshMixerPose = () => {
        if (mixer && propsRef.current.activeClipName) {
          mixer.update(0);
        }
      };

      let camTransitionActive = false;
      const camGoalPos = new THREE.Vector3();
      const camGoalLook = new THREE.Vector3();

      const startCameraTransition = (pos: THREE.Vector3, look: THREE.Vector3) => {
        camGoalPos.copy(pos);
        camGoalLook.copy(look);
        camTransitionActive = true;
        requestRender();
      };

      controls.addEventListener('start', () => {
        camTransitionActive = false;
      });
      controls.addEventListener('change', () => {
        requestRender();
      });

      function afterDraw(cb: () => void) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || typeof gl.fenceSync !== 'function') {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      }

      function dampScalar(cur: number, target: number, lambda: number, dt: number): [number, boolean] {
        if (Math.abs(cur - target) > 0.002) {
          return [THREE.MathUtils.damp(cur, target, lambda, dt), true];
        }
        return [target, false];
      }

      function stepSimulation(dt: number): boolean {
        const p = propsRef.current;
        let needsAnotherFrame = false;

        const targetVehicleId: VehicleId =
          p.sceneMode === 'arrival' ? 'mercedes-s-class-julian' : p.selectedId;
        const targetHandle = activeHandles.get(targetVehicleId);
        const clipActive = Boolean(p.activeClipName && mixer && mixerHandle === targetHandle);

        const anySignal = p.turnSignal !== 'off';
        if (anySignal) {
          blinkClock += dt;
          needsAnotherFrame = true;
        } else {
          blinkClock = 0;
        }
        const blinkHigh = (blinkClock % 0.64) < 0.34;
        const leftOn = anySignal && (p.turnSignal === 'left' || p.turnSignal === 'hazard') && blinkHigh;
        const rightOn = anySignal && (p.turnSignal === 'right' || p.turnSignal === 'hazard') && blinkHigh;

        if (clipActive && mixer && targetHandle) {
          mixer.update(dt);
          if (p.animPlaying && (p.animLoop || activeAction?.isRunning())) {
            needsAnotherFrame = true;
          }

          if (p.sceneMode === 'studio' || p.sceneMode === 'arrival') {
            _worldEuler.setFromQuaternion(targetHandle.root.quaternion, 'YXZ');
            stage.setContactShadowTransform(
              targetHandle.root.position.x,
              targetHandle.root.position.z,
              _worldEuler.y,
            );
          }

          activeHandles.forEach((handle, vid) => {
            const isTarget = vid === p.selectedId || p.sceneMode === 'arrival';
            const hlGlow = isTarget ? (handle.headlightGlowGroups[0]?.scale.x ?? 1) : 1;
            const hbGlow = isTarget ? (handle.highBeamGlowGroups[0]?.scale.x ?? 0.001) : 0.001;
            const drlGlow = isTarget ? (handle.drlGlowGroups[0]?.scale.x ?? 1) : 1;
            const tlGlow = isTarget ? (handle.taillightGlowGroups[0]?.scale.x ?? 1) : 1;

            const hlFac = THREE.MathUtils.clamp(hlGlow, 0, 1);
            const hbFac = THREE.MathUtils.clamp(hbGlow, 0, 1);
            const drlFac = THREE.MathUtils.clamp(drlGlow, 0, 1);
            const tlFac = THREE.MathUtils.clamp(tlGlow, 0, 1);

            const bodyPitch = isTarget ? handle.bodyGroup.rotation.x : 0;
            const clipBraking = isTarget && p.activeClipName === 'Drive' && bodyPitch > 0.008;
            const trunkOpened = isTarget && handle.trunkGroup.rotation.x > 0.06;

            for (const m of handle.emissiveHeadlights) m.emissiveIntensity = THREE.MathUtils.lerp(0.14, 2.4, hlFac);
            for (const m of handle.emissiveHighBeams) m.emissiveIntensity = THREE.MathUtils.lerp(0.12, 3.4, hbFac);
            for (const m of handle.emissiveDrl) m.emissiveIntensity = THREE.MathUtils.lerp(0.12, 2.1, drlFac);
            for (const m of handle.emissiveTaillights) m.emissiveIntensity = THREE.MathUtils.lerp(0.22, 2.0, tlFac);
            for (const m of handle.emissiveBrakelights) m.emissiveIntensity = clipBraking ? 3.4 : THREE.MathUtils.lerp(0.08, 0.36, tlFac);
            for (const m of handle.emissiveReverselights) m.emissiveIntensity = 0.05;
            for (const m of handle.emissiveLeftIndicators) m.emissiveIntensity = isTarget && leftOn ? 3.2 : 0.08;
            for (const m of handle.emissiveRightIndicators) m.emissiveIntensity = isTarget && rightOn ? 3.2 : 0.08;
            for (const m of handle.emissiveAmbient) m.emissiveIntensity = p.ambientOn ? 1.45 : 0.04;
            for (const m of handle.emissiveBootLight) m.emissiveIntensity = trunkOpened ? 2.6 : 0.05;
          });
        } else {
          // 1. Damped doors, trunk, boot load, mirrors, windows, mascot, suspension & wipers
          let changed = false;
          [currentDoorOpenAmt, changed] = dampScalar(currentDoorOpenAmt, p.doorsOpen ? 1 : 0, 7.5, dt);
          if (changed) needsAnotherFrame = true;

          // Keep trunk open while boot luggage is actively moving in/out
          const effectiveTrunkTarget = p.trunkOpen || (p.bootLoaded && currentBootLoadAmt < 0.96) ? 1 : 0;
          [currentTrunkOpenAmt, changed] = dampScalar(currentTrunkOpenAmt, effectiveTrunkTarget, 6.2, dt);
          if (changed) needsAnotherFrame = true;

          const targetLoad = p.bootLoaded ? 1 : 0;
          if (Math.abs(currentBootLoadAmt - targetLoad) > 0.002) {
            const stepRate = dt * 0.45;
            currentBootLoadAmt =
              targetLoad > currentBootLoadAmt
                ? Math.min(1, currentBootLoadAmt + stepRate)
                : Math.max(0, currentBootLoadAmt - stepRate);
            needsAnotherFrame = true;
          } else {
            currentBootLoadAmt = targetLoad;
          }

          [currentMirrorFoldAmt, changed] = dampScalar(currentMirrorFoldAmt, p.mirrorsFolded ? 1 : 0, 8.5, dt);
          if (changed) needsAnotherFrame = true;

          [currentMascotRetractAmt, changed] = dampScalar(currentMascotRetractAmt, p.mascotRetracted ? 1 : 0, 8.0, dt);
          if (changed) needsAnotherFrame = true;

          const targetSuspY = p.suspensionMode === 'access' ? -0.034 : p.suspensionMode === 'high' ? 0.036 : 0;
          [currentSuspY, changed] = dampScalar(currentSuspY, targetSuspY, 7.0, dt);
          if (changed) needsAnotherFrame = true;

          for (const key of ['FL', 'FR', 'RL', 'RR'] as const) {
            [currentWindowAmt[key], changed] = dampScalar(currentWindowAmt[key], p.windowsDown[key] ? 1 : 0, 7.0, dt);
            if (changed) needsAnotherFrame = true;
          }

          if (p.wipersOn) {
            currentWiperPhase = (currentWiperPhase + dt * 3.4) % (Math.PI * 2);
            currentWiperSweepAmt = (1 - Math.cos(currentWiperPhase)) * 0.5;
            needsAnotherFrame = true;
          } else if (currentWiperSweepAmt > 0.003) {
            currentWiperSweepAmt = THREE.MathUtils.damp(currentWiperSweepAmt, 0, 9.0, dt);
            currentWiperPhase = 0;
            needsAnotherFrame = true;
          } else {
            currentWiperSweepAmt = 0;
          }

          // 2. Steering Exponential Damping
          const targetSteer = THREE.MathUtils.degToRad(p.steerAngleDeg);
          [currentSteerRad, changed] = dampScalar(currentSteerRad, targetSteer, 9.0, dt);
          if (changed) needsAnotherFrame = true;

          // 3. Driving, Braking, Reversing & Suspension Squat/Dive
          const wheelRadius = targetHandle?.spec.dimensions.wheelRadius ?? 0.355;
          const wheelbase = targetHandle?.spec.dimensions.wheelbase ?? 2.9;

          const isArrivalLoop = p.sceneMode === 'arrival' && p.arrivalRollActive && p.driveGear === 'park' && !p.brakeActive;
          const desiredSpeed = p.brakeActive
            ? 0
            : p.driveGear === 'drive'
              ? 2.8
              : p.driveGear === 'reverse'
                ? -2.0
                : 0;

          const isDeceleratingOrBraking =
            p.brakeActive ||
            (p.driveGear === 'park' && Math.abs(driveVelocity) > 0.12 && !isArrivalLoop) ||
            (p.driveGear === 'drive' && driveVelocity < -0.08) ||
            (p.driveGear === 'reverse' && driveVelocity > 0.08);

          prevDriveVelocity = driveVelocity;

          if (isArrivalLoop) {
            const speed = 1.35;
            arrivalZOffset += speed * dt;
            if (arrivalZOffset > 4.5) arrivalZOffset = -4.5;
            currentWheelSpinRad += (speed / wheelRadius) * dt;
            drivePosX = 0;
            drivePosZ = arrivalZOffset;
            driveHeading = 0;
            needsAnotherFrame = true;
          } else if (p.sceneMode !== 'garage') {
            const accelLambda = p.brakeActive ? 11.0 : p.driveGear === 'park' ? 5.2 : 2.8;
            if (Math.abs(driveVelocity - desiredSpeed) > 0.01) {
              driveVelocity = THREE.MathUtils.damp(driveVelocity, desiredSpeed, accelLambda, dt);
              needsAnotherFrame = true;
            } else {
              driveVelocity = desiredSpeed;
            }

            if (Math.abs(driveVelocity) > 0.005) {
              if (Math.abs(currentSteerRad) > 0.001) {
                const yawRate = (driveVelocity / Math.max(1.8, wheelbase)) * Math.tan(currentSteerRad);
                driveHeading += yawRate * dt;
              }
              drivePosX += Math.sin(driveHeading) * driveVelocity * dt;
              drivePosZ += Math.cos(driveHeading) * driveVelocity * dt;

              if (p.sceneMode === 'arrival') {
                drivePosX = THREE.MathUtils.clamp(drivePosX, -1.25, 1.25);
                if (drivePosZ > 8.0 || drivePosZ < -2.2) {
                  drivePosZ = THREE.MathUtils.clamp(drivePosZ, -2.2, 8.0);
                  driveVelocity = 0;
                }
              } else {
                const dist = Math.hypot(drivePosX, drivePosZ);
                if (dist > 11.5) {
                  const scale = 11.5 / dist;
                  drivePosX *= scale;
                  drivePosZ *= scale;
                  driveVelocity = 0;
                }
              }

              currentWheelSpinRad += (driveVelocity / wheelRadius) * dt;
              needsAnotherFrame = true;
            }
          } else if (p.driveGear !== 'park' && !p.brakeActive) {
            const spinSpeed = p.driveGear === 'drive' ? 2.2 : -1.6;
            currentWheelSpinRad += (spinSpeed / wheelRadius) * dt;
            needsAnotherFrame = true;
          }

          const accel = dt > 0.0005 ? (driveVelocity - prevDriveVelocity) / dt : 0;
          const dynPitch = THREE.MathUtils.clamp(-accel * 0.008, -0.014, 0.02);

          if (p.sceneMode === 'studio' || p.sceneMode === 'arrival') {
            stage.setContactShadowTransform(drivePosX, drivePosZ, driveHeading);
          }

          // 5. Apply articulated transforms & live functions
          activeHandles.forEach((handle, vid) => {
            const isTarget = vid === p.selectedId || p.sceneMode === 'arrival';
            const doorAmt = isTarget ? currentDoorOpenAmt : 0;
            const trunkAmt = isTarget ? currentTrunkOpenAmt : 0;
            const loadAmt = isTarget ? currentBootLoadAmt : 0;
            const mirrorAmt = isTarget ? currentMirrorFoldAmt : 0;
            const mascotAmt = isTarget ? currentMascotRetractAmt : 0;
            const wiperAmt = isTarget ? currentWiperSweepAmt : 0;
            const suspY = isTarget ? currentSuspY : 0;

            handle.bodyGroup.position.set(0, suspY, 0);
            handle.bodyGroup.rotation.set(isTarget ? dynPitch : 0, 0, 0);

            // Doors + Handle pre-pull + Sliding Windows + Phantom Coach Umbrellas
            for (const door of handle.doors) {
              const swingFrac = THREE.MathUtils.smoothstep(doorAmt, 0.14, 1.0);
              door.pivot.rotation.y = swingFrac * door.openingSign * door.maxAngle;

              if (door.handlePivot) {
                const pullPulse = Math.sin(THREE.MathUtils.clamp(doorAmt / 0.28, 0, 1) * Math.PI);
                const pullSign = door.hingeSide === 'left' ? -1 : 1;
                door.handlePivot.rotation.y = pullPulse * pullSign * 0.24;
              }
              if (door.windowSlider) {
                const wAmt = isTarget ? currentWindowAmt[door.doorKey] : 0;
                door.windowSlider.position.y = -wAmt * door.windowMaxDrop;
              }
              if (door.umbrellaGroup) {
                const restPose = (handle.root.userData.restPose as Map<THREE.Object3D, { position: THREE.Vector3 }> | undefined)?.get(
                  door.umbrellaGroup,
                );
                const baseZ = restPose ? restPose.position.z : door.umbrellaGroup.position.z;
                const slideDist = handle.spec.id === 'rolls-royce-phantom' ? 0.095 : 0.11;
                door.umbrellaGroup.position.z = baseZ + THREE.MathUtils.smoothstep(doorAmt, 0.55, 1.0) * slideDist;
              }
            }

            // Trunk / Tailgate + Gas Struts
            const trunkMaxAngle =
              handle.spec.bodyType === 'suv' ? 1.06 : handle.spec.id === 'rolls-royce-phantom' ? 0.98 : 0.82;
            handle.trunkGroup.rotation.x = trunkAmt * trunkMaxAngle;
            for (const strut of handle.trunkStruts) {
              strut.pivot.rotation.x = THREE.MathUtils.lerp(strut.restRotX, strut.openRotX, trunkAmt);
            }

            // Luggage sequential lift over rear sill into carpeted boot
            const sillZ = handle.spec.dimensions.length * -0.5 + 0.08;
            for (const slot of handle.luggageSlots) {
              const localU = THREE.MathUtils.clamp((loadAmt - slot.delay) / 0.54, 0, 1);
              if (localU <= 0.002) {
                slot.group.position.copy(slot.parkedPos);
                slot.group.scale.setScalar(0.001);
                slot.group.rotation.y = 0;
              } else {
                const sc = THREE.MathUtils.smoothstep(localU, 0.0, 0.16);
                slot.group.scale.setScalar(Math.max(0.001, sc));
                if (localU < 0.5) {
                  const k = localU * 2;
                  slot.group.position.set(
                    THREE.MathUtils.lerp(slot.parkedPos.x, (slot.parkedPos.x + slot.loadedPos.x) * 0.5, k),
                    THREE.MathUtils.lerp(slot.parkedPos.y, slot.sillClearY, k),
                    THREE.MathUtils.lerp(slot.parkedPos.z, sillZ, k),
                  );
                } else {
                  const k = (localU - 0.5) * 2;
                  slot.group.position.set(
                    THREE.MathUtils.lerp((slot.parkedPos.x + slot.loadedPos.x) * 0.5, slot.loadedPos.x, k),
                    THREE.MathUtils.lerp(slot.sillClearY, slot.loadedPos.y, k),
                    THREE.MathUtils.lerp(sillZ, slot.loadedPos.z, k),
                  );
                }
                slot.group.rotation.y = slot.loadedRotY * localU;
              }
            }

            // Folding Wing Mirrors
            for (const m of handle.mirrors) {
              m.pivot.rotation.y = mirrorAmt * m.side * 1.15;
            }

            // Sweeping Wipers
            for (const w of handle.wipers) {
              w.pivot.rotation.z = wiperAmt * 1.24;
            }

            // Phantom Spirit of Ecstasy Retract + Lid Shutter
            if (handle.mascotPivot) {
              const restPose = (handle.root.userData.restPose as Map<THREE.Object3D, { position: THREE.Vector3 }> | undefined)?.get(
                handle.mascotPivot,
              );
              const baseY = restPose ? restPose.position.y : handle.mascotPivot.position.y;
              handle.mascotPivot.position.y = baseY - mascotAmt * 0.105;
              const mascotScale = mascotAmt > 0.72 ? 0.001 : 1;
              handle.mascotPivot.scale.setScalar(mascotScale);
              if (handle.mascotLid) {
                const lidS = THREE.MathUtils.smoothstep(mascotAmt, 0.65, 1.0);
                handle.mascotLid.scale.set(Math.max(0.001, lidS), 1, Math.max(0.001, lidS));
              }
            }

            for (const knuckle of handle.frontSteerKnuckles) {
              knuckle.rotation.y = isTarget ? currentSteerRad : 0;
            }
            if (handle.steeringWheel) {
              handle.steeringWheel.rotation.z = isTarget ? -currentSteerRad * 2.2 : 0;
            }
            for (const spin of handle.wheelsSpin) {
              spin.rotation.x = isTarget ? currentWheelSpinRad : 0;
            }
            if (isTarget && p.sceneMode !== 'garage') {
              handle.root.position.set(drivePosX, 0, drivePosZ);
              handle.root.rotation.y = driveHeading;
            }

            // Live Lights & Boot Auto-Light
            const hlIntensity = p.lightsOn ? 2.4 : 0.14;
            const hbIntensity = p.lightsOn && p.highBeamsOn ? 3.5 : 0.12;
            const drlIntensity = p.drlOn ? 2.1 : 0.12;
            const tlIntensity = p.lightsOn ? 2.0 : 0.22;
            const brkIntensity = isTarget && isDeceleratingOrBraking ? 3.8 : p.lightsOn ? 0.36 : 0.08;
            const revIntensity =
              isTarget && (p.driveGear === 'reverse' || driveVelocity < -0.05) ? 3.4 : 0.05;
            const leftIndIntensity = isTarget && leftOn ? 3.2 : 0.08;
            const rightIndIntensity = isTarget && rightOn ? 3.2 : 0.08;
            const ambIntensity = p.ambientOn ? 1.45 : 0.04;
            const bootLedIntensity = trunkAmt > 0.08 ? 2.6 : 0.05;

            for (const m of handle.emissiveHeadlights) m.emissiveIntensity = hlIntensity;
            for (const m of handle.emissiveHighBeams) m.emissiveIntensity = hbIntensity;
            for (const m of handle.emissiveDrl) m.emissiveIntensity = drlIntensity;
            for (const m of handle.emissiveTaillights) m.emissiveIntensity = tlIntensity;
            for (const m of handle.emissiveBrakelights) m.emissiveIntensity = brkIntensity;
            for (const m of handle.emissiveReverselights) m.emissiveIntensity = revIntensity;
            for (const m of handle.emissiveLeftIndicators) m.emissiveIntensity = leftIndIntensity;
            for (const m of handle.emissiveRightIndicators) m.emissiveIntensity = rightIndIntensity;
            for (const m of handle.emissiveAmbient) m.emissiveIntensity = ambIntensity;
            for (const m of handle.emissiveBootLight) m.emissiveIntensity = bootLedIntensity;
          });
        }

        if (camTransitionActive) {
          const alpha = 1 - Math.exp(-6.5 * dt);
          camera.position.lerp(camGoalPos, alpha);
          controls.target.lerp(camGoalLook, alpha);
          if (camera.position.distanceTo(camGoalPos) < 0.025 && controls.target.distanceTo(camGoalLook) < 0.02) {
            camera.position.copy(camGoalPos);
            controls.target.copy(camGoalLook);
            camTransitionActive = false;
          } else {
            needsAnotherFrame = true;
          }
        }

        return needsAnotherFrame;
      }

      function requestRender() {
        if (renderBusy) {
          renderDirty = true;
          return;
        }
        renderBusy = true;
        frameId = requestAnimationFrame(() => {
          renderDirty = false;
          const now = performance.now();
          const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
          lastTime = now;

          const activeAnim = stepSimulation(dt);
          controls.update();
          renderer.render(scene, camera);

          const done = () => {
            renderBusy = false;
            if (renderDirty || activeAnim) requestRender();
          };
          if (isSoftwareGl) afterDraw(done);
          else done();
        });
      }

      let builtMode: SceneMode | null = null;
      let builtStudioId: VehicleId | null = null;

      const focusGarageBay = (vid: VehicleId) => {
        const entry = getVehicleEntry(vid);
        if (entry.spec.role !== 'garage') return;
        const [gx, gz, rotY] = entry.garageSlot;
        const d = entry.spec.dimensions;
        const vFov = THREE.MathUtils.degToRad(camera.fov);
        const hFov = 2 * Math.atan(Math.tan(vFov * 0.5) * Math.max(0.5, camera.aspect));
        const diag = Math.hypot(d.length * 0.72, d.width * 0.72);
        const dist = Math.max(
          (diag * 0.5 * 1.28) / Math.tan(hFov * 0.5),
          (d.height * 1.3 * 0.5 * 1.28) / Math.tan(vFov * 0.5),
        );
        const sinY = Math.sin(rotY);
        const cosY = Math.cos(rotY);
        const lx = dist * 0.6;
        const lz = dist * 0.72;
        startCameraTransition(
          new THREE.Vector3(gx + lx * cosY + lz * sinY, Math.max(1.65, d.height * 1.22), gz - lx * sinY + lz * cosY),
          new THREE.Vector3(gx, d.height * 0.42, gz),
        );
      };

      const resetDrivePose = () => {
        driveVelocity = 0;
        prevDriveVelocity = 0;
        drivePosX = 0;
        drivePosZ = 0;
        driveHeading = 0;
        arrivalZOffset = 0;
        currentWheelSpinRad = 0;
        stage.setContactShadowTransform(0, 0, 0);
        if (propsRef.current.sceneMode !== 'garage') {
          activeHandles.forEach((h) => {
            h.root.position.set(0, 0, 0);
            h.root.rotation.set(0, 0, 0);
            for (const spin of h.wheelsSpin) spin.rotation.x = 0;
          });
        }
        requestRender();
      };

      const frameHeroForEntry = (d: { width: number; height: number; length: number }) => {
        const vFov = THREE.MathUtils.degToRad(camera.fov);
        const hFov = 2 * Math.atan(Math.tan(vFov * 0.5) * Math.max(0.5, camera.aspect));
        const diag = Math.hypot(d.length * 0.72, d.width * 0.72);
        const dist = Math.max(
          (diag * 0.5 * 1.35) / Math.tan(hFov * 0.5),
          (d.height * 1.35 * 0.5 * 1.35) / Math.tan(vFov * 0.5),
        );
        startCameraTransition(
          new THREE.Vector3(dist * 0.66, Math.max(1.55, d.height * 1.18), dist * 0.75),
          new THREE.Vector3(0, d.height * 0.42, 0),
        );
      };

      const rebuildVehicles = () => {
        const { sceneMode: mode, selectedId: sid, swatchIndex: swIdx } = propsRef.current;

        if (mode === 'garage' && builtMode === 'garage') {
          focusGarageBay(sid);
          return;
        }
        if (mode === 'studio' && builtMode === 'studio' && builtStudioId === sid) {
          return;
        }
        if (mode === 'arrival' && builtMode === 'arrival') {
          return;
        }

        teardownMixer();
        resetDrivePose();

        activeAnchors.forEach((anchor) => {
          vehiclesGroup.remove(anchor);
        });
        activeAnchors.clear();
        activeHandles.forEach((h) => {
          h.dispose();
        });
        activeHandles.clear();

        builtMode = mode;
        builtStudioId = mode === 'studio' ? sid : null;
        stage.setMode(mode);

        const mountAnchoredHandle = (
          vid: VehicleId,
          handle: VehicleAssetHandle,
          ax = 0,
          az = 0,
          rotY = 0,
        ) => {
          const anchor = new THREE.Group();
          anchor.name = `Anchor_${vid}`;
          anchor.position.set(ax, 0, az);
          anchor.rotation.y = rotY;
          handle.root.position.set(0, 0, 0);
          handle.root.rotation.set(0, 0, 0);
          anchor.add(handle.root);
          vehiclesGroup.add(anchor);
          activeAnchors.set(vid, anchor);
          activeHandles.set(vid, handle);
        };

        if (mode === 'studio') {
          const entry = getVehicleEntry(sid);
          const swatch = entry.spec.swatches[swIdx] ?? entry.spec.swatches[entry.spec.defaultSwatchIndex];
          const handle = entry.build({
            swatch,
            isSoftwareGl,
            anisotropy,
          });
          mountAnchoredHandle(entry.spec.id, handle);
          stage.setContactShadowScale(entry.spec.dimensions.width, entry.spec.dimensions.length);
          frameHeroForEntry(entry.spec.dimensions);
        } else if (mode === 'garage') {
          for (const entry of VEHICLE_COLLECTION) {
            if (entry.spec.role !== 'garage') continue;
            const swatch =
              entry.spec.id === sid
                ? entry.spec.swatches[swIdx] ?? entry.spec.swatches[entry.spec.defaultSwatchIndex]
                : entry.spec.swatches[entry.spec.defaultSwatchIndex];
            const handle = entry.build({
              swatch,
              isSoftwareGl,
              anisotropy,
            });
            const [gx, gz, rotY] = entry.garageSlot;
            mountAnchoredHandle(entry.spec.id, handle, gx, gz, rotY);
          }

          startCameraTransition(new THREE.Vector3(11.5, 6.2, 13.5), new THREE.Vector3(0, 0.9, 0.4));
        } else {
          const entry = getVehicleEntry('mercedes-s-class-julian');
          const swatch = entry.spec.swatches[swIdx] ?? entry.spec.swatches[0];
          const handle = entry.build({
            swatch,
            isSoftwareGl,
            anisotropy,
          });
          mountAnchoredHandle(entry.spec.id, handle);
          frameHeroForEntry(entry.spec.dimensions);
        }

        if (!isSoftwareGl) {
          renderer.compile(scene, camera);
        }
        syncAnimationClip();
        requestRender();
      };

      runtimeRef.current = {
        isSoftwareGl,
        scene,
        camera,
        renderer,
        controls,
        stage,
        vehiclesGroup,
        activeHandles,
        activeAnchors,
        syncAnimationClip,
        syncAnimationPlaybackParams,
        refreshMixerPose,
        requestRender,
        startCameraTransition,
        rebuildVehicles,
        resetDrivePose,
      };

      rebuildVehicles();

      const raycaster = new THREE.Raycaster();
      let downPos = { x: 0, y: 0 };
      const onPointerDown = (e: PointerEvent) => {
        downPos = { x: e.clientX, y: e.clientY };
      };
      const onPointerUp = (e: PointerEvent) => {
        if (propsRef.current.sceneMode !== 'garage') return;
        const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
        if (dist > 6) return;

        const rect = renderer.domElement.getBoundingClientRect();
        _rayMouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        _rayMouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(_rayMouse, camera);
        const hits = raycaster.intersectObjects(vehiclesGroup.children, true);
        if (hits.length > 0) {
          let obj: THREE.Object3D | null = hits[0].object;
          while (obj && !obj.userData.vehicleId) {
            obj = obj.parent;
          }
          if (obj?.userData.vehicleId) {
            const vid = obj.userData.vehicleId as VehicleId;
            if (vid === propsRef.current.selectedId) {
              focusGarageBay(vid);
            } else {
              propsRef.current.onSelectVehicle(vid);
            }
          }
        }
      };

      const onResize = () => {
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      };

      const onContextLost = (ev: Event) => {
        ev.preventDefault();
        onContextLostChange?.(true);
      };
      const onContextRestored = () => {
        onContextLostChange?.(false);
        requestRender();
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointerup', onPointerUp);
      renderer.domElement.addEventListener('webglcontextlost', onContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);
      window.addEventListener('resize', onResize);

      return () => {
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        window.removeEventListener('resize', onResize);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

        teardownMixer();
        activeAnchors.clear();
        activeHandles.forEach((h) => h.dispose());
        activeHandles.clear();
        stage.dispose();
        envTexture.dispose();
        controls.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
        runtimeRef.current = null;
      };
    }, [onContextLostChange]);

    useEffect(() => {
      const rt = runtimeRef.current;
      if (!rt) return;
      rt.rebuildVehicles();
    }, [selectedId, sceneMode]);

    useEffect(() => {
      const rt = runtimeRef.current;
      if (!rt) return;
      const entry = getVehicleEntry(selectedId);
      const swatch: PaintSwatch | undefined =
        entry.spec.swatches[swatchIndex] ?? entry.spec.swatches[entry.spec.defaultSwatchIndex];
      const handle = rt.activeHandles.get(selectedId);
      if (handle && swatch) {
        for (const m of handle.paintMaterials) {
          m.color.set(swatch.hex);
          m.metalness = swatch.metalness;
          m.roughness = swatch.roughness;
          m.clearcoat = swatch.clearcoat;
        }
        for (const m of handle.secondaryPaintMaterials) {
          m.color.set(swatch.secondaryHex ?? swatch.hex);
          m.metalness = swatch.metalness;
          m.roughness = swatch.roughness;
          m.clearcoat = swatch.clearcoat;
        }
      }
      rt.requestRender();
    }, [selectedId, swatchIndex]);

    useEffect(() => {
      const rt = runtimeRef.current;
      if (!rt || driveResetNonce === 0) return;
      rt.resetDrivePose();
    }, [driveResetNonce]);

    useEffect(() => {
      const rt = runtimeRef.current;
      if (!rt) return;
      rt.requestRender();
    }, [
      doorsOpen,
      trunkOpen,
      bootLoaded,
      lightsOn,
      highBeamsOn,
      drlOn,
      ambientOn,
      mirrorsFolded,
      wipersOn,
      windowsDown,
      suspensionMode,
      mascotRetracted,
      turnSignal,
      driveGear,
      brakeActive,
      steerAngleDeg,
      arrivalRollActive,
    ]);

    useEffect(() => {
      const rt = runtimeRef.current;
      if (!rt) return;
      rt.syncAnimationClip();
    }, [selectedId, sceneMode, activeClipName, animTriggerNonce]);

    useEffect(() => {
      const rt = runtimeRef.current;
      if (!rt) return;
      rt.syncAnimationPlaybackParams();
    }, [animPlaying, animLoop, animSpeed]);

    return (
      <div
        ref={mountRef}
        className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
        aria-label="Cross Estate 3D Vehicle Viewport"
      />
    );
  },
);
