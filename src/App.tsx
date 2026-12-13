import { useCallback, useEffect, useRef, useState } from 'react';
import { ShowroomDock } from './components/ShowroomDock';
import {
  type CameraPreset,
  type DoorKey,
  type DriveGearMode,
  ShowroomViewport,
  type ShowroomViewportRef,
  type SuspensionMode,
  type TurnSignalMode,
} from './components/ShowroomViewport';
import type { VehicleClipName } from './three/animations';
import type { SceneMode } from './three/environments/showroomStage';
import type { VehicleId } from './three/types';
import { getVehicleEntry } from './three/vehicles/registry';

const DEFAULT_WINDOWS: Record<DoorKey, boolean> = {
  FL: false,
  FR: false,
  RL: false,
  RR: false,
};

export default function App() {
  const viewportRef = useRef<ShowroomViewportRef | null>(null);

  const [selectedId, setSelectedId] = useState<VehicleId>('rolls-royce-phantom');
  const [sceneMode, setSceneMode] = useState<SceneMode>('studio');
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [trunkOpen, setTrunkOpen] = useState(false);
  const [bootLoaded, setBootLoaded] = useState(false);
  const [lightsOn, setLightsOn] = useState(true);
  const [highBeamsOn, setHighBeamsOn] = useState(false);
  const [drlOn, setDrlOn] = useState(true);
  const [ambientOn, setAmbientOn] = useState(true);
  const [mirrorsFolded, setMirrorsFolded] = useState(false);
  const [wipersOn, setWipersOn] = useState(false);
  const [windowsDown, setWindowsDown] = useState<Record<DoorKey, boolean>>(DEFAULT_WINDOWS);
  const [suspensionMode, setSuspensionMode] = useState<SuspensionMode>('normal');
  const [mascotRetracted, setMascotRetracted] = useState(false);
  const [functionsPanelOpen, setFunctionsPanelOpen] = useState(true);

  const [turnSignal, setTurnSignal] = useState<TurnSignalMode>('off');
  const [driveGear, setDriveGear] = useState<DriveGearMode>('park');
  const [brakeActive, setBrakeActive] = useState(false);
  const [driveResetNonce, setDriveResetNonce] = useState(0);
  const [steerAngleDeg, setSteerAngleDeg] = useState(0);
  const [swatchIndex, setSwatchIndex] = useState(0);
  const [arrivalRollActive, setArrivalRollActive] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [animationsPanelOpen, setAnimationsPanelOpen] = useState(false);
  const [activeClipName, setActiveClipName] = useState<VehicleClipName | null>(null);
  const [animPlaying, setAnimPlaying] = useState(true);
  const [animLoop, setAnimLoop] = useState(false);
  const [animSpeed, setAnimSpeed] = useState(1);
  const [animTriggerNonce, setAnimTriggerNonce] = useState(0);
  const [exportingLabel, setExportingLabel] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const activeEntry = getVehicleEntry(selectedId);
  const spec = activeEntry.spec;
  const activeSwatch = spec.swatches[swatchIndex] ?? spec.swatches[spec.defaultSwatchIndex];

  const handleSelectVehicle = useCallback(
    (id: VehicleId) => {
      const nextEntry = getVehicleEntry(id);
      setSelectedId(id);
      setSwatchIndex(nextEntry.spec.defaultSwatchIndex);
      setDoorsOpen(false);
      setTrunkOpen(false);
      setBootLoaded(false);
      setMirrorsFolded(false);
      setWipersOn(false);
      setWindowsDown(DEFAULT_WINDOWS);
      setSuspensionMode('normal');
      setMascotRetracted(false);
      setSteerAngleDeg(0);
      setDriveGear('park');
      setBrakeActive(false);
      setActiveClipName(null);

      if (nextEntry.spec.role === 'arrival') {
        if (sceneMode === 'garage') setSceneMode('arrival');
      } else {
        if (sceneMode === 'arrival') setSceneMode('studio');
      }
    },
    [sceneMode],
  );

  const handleChangeSceneMode = useCallback(
    (mode: SceneMode) => {
      setSceneMode(mode);
      setArrivalRollActive(false);
      setDriveGear('park');
      setBrakeActive(false);
      setActiveClipName(null);
      if (mode === 'arrival') {
        setSelectedId('mercedes-s-class-julian');
        setSwatchIndex(0);
      } else if (mode === 'garage' && spec.role === 'arrival') {
        setSelectedId('rolls-royce-phantom');
        setSwatchIndex(0);
      }
    },
    [spec.role],
  );

  const handleToggleTurnSignal = useCallback((mode: Exclude<TurnSignalMode, 'off'>) => {
    setTurnSignal((prev) => (prev === mode ? 'off' : mode));
  }, []);

  const handleChangeDriveGear = useCallback((gear: DriveGearMode) => {
    setActiveClipName(null);
    setBrakeActive(false);
    setDriveGear(gear);
  }, []);

  const handleResetDrivePose = useCallback(() => {
    setActiveClipName(null);
    setDriveGear('park');
    setBrakeActive(false);
    setSteerAngleDeg(0);
    setArrivalRollActive(false);
    setDriveResetNonce((n) => n + 1);
  }, []);

  const handleToggleBootLoaded = useCallback((load: boolean) => {
    setActiveClipName(null);
    if (load) {
      setTrunkOpen(true);
      setBootLoaded(true);
    } else {
      setBootLoaded(false);
    }
  }, []);

  const handleToggleWindow = useCallback((door: DoorKey | 'ALL') => {
    setActiveClipName(null);
    if (door === 'ALL') {
      setWindowsDown((prev) => {
        const nextVal = !(prev.FL && prev.FR);
        return { FL: nextVal, FR: nextVal, RL: nextVal, RR: nextVal };
      });
    } else {
      setWindowsDown((prev) => ({ ...prev, [door]: !prev[door] }));
    }
  }, []);

  const handleCycleSuspension = useCallback(() => {
    setActiveClipName(null);
    setSuspensionMode((prev) => (prev === 'normal' ? 'access' : prev === 'access' ? 'high' : 'normal'));
  }, []);

  const handleSelectClip = useCallback((clip: VehicleClipName) => {
    const naturallyLoops = clip === 'WheelSpin' || clip === 'Idle' || clip === 'WipersSweep';
    setArrivalRollActive(false);
    setDriveGear('park');
    setBrakeActive(false);
    setActiveClipName(clip);
    setAnimLoop(naturallyLoops);
    setAnimPlaying(true);
    setAnimTriggerNonce((n) => n + 1);
  }, []);

  const handleStopAnimations = useCallback(() => {
    setActiveClipName(null);
    setAnimPlaying(true);
    setDoorsOpen(false);
    setTrunkOpen(false);
    setBootLoaded(false);
    setMirrorsFolded(false);
    setWipersOn(false);
    setWindowsDown(DEFAULT_WINDOWS);
    setSuspensionMode('normal');
    setMascotRetracted(false);
    setSteerAngleDeg(0);
  }, []);

  const handleCameraPreset = useCallback((preset: CameraPreset) => {
    viewportRef.current?.applyCameraPreset(preset);
  }, []);

  const handleExportCurrent = useCallback(
    async (binary: boolean) => {
      if (!viewportRef.current) return;
      setExportingLabel(binary ? 'Exporting GLB...' : 'Exporting GLTF...');
      try {
        await viewportRef.current.exportCurrentVehicle(binary);
      } finally {
        setExportingLabel(null);
      }
    },
    [],
  );

  const handleExportAllZip = useCallback(async () => {
    if (!viewportRef.current) return;
    setExportingLabel('0 / 10');
    try {
      await viewportRef.current.exportAllBundle((done, total) => {
        setExportingLabel(done < total ? `${done + 1} / ${total}` : 'Zipping...');
      });
    } finally {
      setExportingLabel(null);
    }
  }, []);

  useEffect(() => {
    const isInputFocused = () => document.activeElement?.tagName === 'INPUT';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
        return;
      }
      if (isInputFocused()) return;

      if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveClipName(null);
        setBrakeActive(false);
        setDriveGear('drive');
      } else if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveClipName(null);
        setBrakeActive(false);
        setDriveGear('reverse');
      } else if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
        e.preventDefault();
        setActiveClipName(null);
        setSteerAngleDeg((deg) => Math.min(28, deg + 7));
      } else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') {
        e.preventDefault();
        setActiveClipName(null);
        setSteerAngleDeg((deg) => Math.max(-28, deg - 7));
      } else if (e.code === 'Space') {
        e.preventDefault();
        setActiveClipName(null);
        setBrakeActive(true);
        setDriveGear('park');
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (isInputFocused()) return;
      if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp' || e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') {
        setDriveGear('park');
      } else if (e.code === 'Space') {
        setBrakeActive(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0B0D10] text-[#F3F4F6]">
      <ShowroomViewport
        ref={viewportRef}
        selectedId={selectedId}
        sceneMode={sceneMode}
        doorsOpen={doorsOpen}
        trunkOpen={trunkOpen}
        bootLoaded={bootLoaded}
        lightsOn={lightsOn}
        highBeamsOn={highBeamsOn}
        drlOn={drlOn}
        ambientOn={ambientOn}
        mirrorsFolded={mirrorsFolded}
        wipersOn={wipersOn}
        windowsDown={windowsDown}
        suspensionMode={suspensionMode}
        mascotRetracted={mascotRetracted}
        turnSignal={turnSignal}
        driveGear={driveGear}
        brakeActive={brakeActive}
        driveResetNonce={driveResetNonce}
        steerAngleDeg={steerAngleDeg}
        swatchIndex={swatchIndex}
        arrivalRollActive={arrivalRollActive}
        activeClipName={activeClipName}
        animPlaying={animPlaying}
        animLoop={animLoop}
        animSpeed={animSpeed}
        animTriggerNonce={animTriggerNonce}
        onSelectVehicle={handleSelectVehicle}
        onContextLostChange={setContextLost}
      />

      <header className="pointer-events-none fixed top-5 left-6 z-10 max-w-xl">
        <div className="flex items-center gap-2 text-xs tracking-wide text-[#D4AF6A]">
          <span>Cross Estate Fleet</span>
          <span aria-hidden="true">·</span>
          <span>
            {spec.role === 'arrival'
              ? "Julian's Arrival Vehicle"
              : `Mansion Garage Bay ${String(spec.index).padStart(2, '0')}`}
          </span>
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white leading-tight mt-0.5">
          {spec.name}
        </h1>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#9CA3AF] mt-1">
          <span className="text-[#E5E7EB]">{spec.modelCode}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">
            {spec.dimensions.length.toFixed(2)} × {spec.dimensions.width.toFixed(2)} × {spec.dimensions.height.toFixed(2)} m
          </span>
          <span aria-hidden="true">·</span>
          <span>{activeSwatch.name}</span>
          <span aria-hidden="true">·</span>
          <span>{spec.driveSide === 'RHD' ? 'RHD' : 'LHD'}</span>
          <span aria-hidden="true">·</span>
          <span>1:1 Scale</span>
        </div>
      </header>

      {contextLost && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0B0D10]/95 p-6 text-center">
          <div className="max-w-md border border-white/15 bg-[#12151B] rounded-lg p-6">
            <h2 className="font-display text-2xl font-semibold text-white">
              3D Viewport Paused
            </h2>
            <p className="text-sm text-[#9CA3AF] mt-2">
              The graphics context was temporarily suspended. Reload the page to restore the 3D Cross Estate fleet.
            </p>
          </div>
        </div>
      )}

      <ShowroomDock
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((c) => !c)}
        selectedSpec={spec}
        sceneMode={sceneMode}
        onChangeSceneMode={handleChangeSceneMode}
        onSelectVehicle={handleSelectVehicle}
        onCameraPreset={handleCameraPreset}
        doorsOpen={doorsOpen}
        onToggleDoors={() => {
          setActiveClipName(null);
          setDoorsOpen((d) => !d);
        }}
        trunkOpen={trunkOpen}
        onToggleTrunk={() => {
          setActiveClipName(null);
          setTrunkOpen((t) => !t);
        }}
        bootLoaded={bootLoaded}
        onToggleBootLoaded={handleToggleBootLoaded}
        lightsOn={lightsOn}
        onToggleLights={() => {
          setActiveClipName((cur) => (cur === 'LightsOn' || cur === 'LightsOff' ? null : cur));
          setLightsOn((l) => !l);
        }}
        highBeamsOn={highBeamsOn}
        onToggleHighBeams={() => {
          setActiveClipName(null);
          setHighBeamsOn((h) => !h);
        }}
        drlOn={drlOn}
        onToggleDrl={() => setDrlOn((d) => !d)}
        ambientOn={ambientOn}
        onToggleAmbient={() => setAmbientOn((a) => !a)}
        mirrorsFolded={mirrorsFolded}
        onToggleMirrors={() => {
          setActiveClipName(null);
          setMirrorsFolded((m) => !m);
        }}
        wipersOn={wipersOn}
        onToggleWipers={() => {
          setActiveClipName(null);
          setWipersOn((w) => !w);
        }}
        windowsDown={windowsDown}
        onToggleWindow={handleToggleWindow}
        suspensionMode={suspensionMode}
        onCycleSuspension={handleCycleSuspension}
        mascotRetracted={mascotRetracted}
        onToggleMascot={() => {
          setActiveClipName(null);
          setMascotRetracted((r) => !r);
        }}
        functionsPanelOpen={functionsPanelOpen}
        onToggleFunctionsPanel={() => setFunctionsPanelOpen((f) => !f)}
        turnSignal={turnSignal}
        onToggleTurnSignal={handleToggleTurnSignal}
        driveGear={driveGear}
        onChangeDriveGear={handleChangeDriveGear}
        brakeActive={brakeActive}
        onChangeBrake={(active) => {
          setActiveClipName(null);
          setBrakeActive(active);
        }}
        onResetDrivePose={handleResetDrivePose}
        steerAngleDeg={steerAngleDeg}
        onChangeSteer={(deg) => {
          setActiveClipName(null);
          setSteerAngleDeg(deg);
        }}
        swatchIndex={swatchIndex}
        onSelectSwatch={setSwatchIndex}
        arrivalRollActive={arrivalRollActive}
        onToggleArrivalRoll={() => {
          setActiveClipName(null);
          setArrivalRollActive((r) => !r);
        }}
        animationsPanelOpen={animationsPanelOpen}
        onToggleAnimationsPanel={() => setAnimationsPanelOpen((o) => !o)}
        activeClipName={activeClipName}
        animPlaying={animPlaying}
        animLoop={animLoop}
        animSpeed={animSpeed}
        onSelectClip={handleSelectClip}
        onToggleAnimPlaying={() => setAnimPlaying((p) => !p)}
        onToggleAnimLoop={() => setAnimLoop((l) => !l)}
        onChangeAnimSpeed={setAnimSpeed}
        onStopAnimations={handleStopAnimations}
        exportingLabel={exportingLabel}
        onExportCurrent={handleExportCurrent}
        onExportAllZip={handleExportAllZip}
      />
    </div>
  );
}
