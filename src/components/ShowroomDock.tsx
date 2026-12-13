import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Camera,
  ChevronDown,
  ChevronUp,
  Download,
  Film,
  FolderArchive,
  Lightbulb,
  Luggage,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  SlidersHorizontal,
  Square,
} from 'lucide-react';
import { ANIMATION_CLIP_NAMES, type VehicleClipName } from '../three/animations';
import type { SceneMode } from '../three/environments/showroomStage';
import type { VehicleId, VehicleSpec } from '../three/types';
import { VEHICLE_COLLECTION } from '../three/vehicles/registry';
import type {
  CameraPreset,
  DoorKey,
  DriveGearMode,
  SuspensionMode,
  TurnSignalMode,
} from './ShowroomViewport';

interface ShowroomDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  selectedSpec: VehicleSpec;
  sceneMode: SceneMode;
  onChangeSceneMode: (mode: SceneMode) => void;
  onSelectVehicle: (id: VehicleId) => void;
  onCameraPreset: (preset: CameraPreset) => void;
  doorsOpen: boolean;
  onToggleDoors: () => void;
  trunkOpen: boolean;
  onToggleTrunk: () => void;
  bootLoaded: boolean;
  onToggleBootLoaded: (load: boolean) => void;
  lightsOn: boolean;
  onToggleLights: () => void;
  highBeamsOn: boolean;
  onToggleHighBeams: () => void;
  drlOn: boolean;
  onToggleDrl: () => void;
  ambientOn: boolean;
  onToggleAmbient: () => void;
  mirrorsFolded: boolean;
  onToggleMirrors: () => void;
  wipersOn: boolean;
  onToggleWipers: () => void;
  windowsDown: Record<DoorKey, boolean>;
  onToggleWindow: (door: DoorKey | 'ALL') => void;
  suspensionMode: SuspensionMode;
  onCycleSuspension: () => void;
  mascotRetracted: boolean;
  onToggleMascot: () => void;
  functionsPanelOpen: boolean;
  onToggleFunctionsPanel: () => void;
  turnSignal: TurnSignalMode;
  onToggleTurnSignal: (mode: Exclude<TurnSignalMode, 'off'>) => void;
  driveGear: DriveGearMode;
  onChangeDriveGear: (gear: DriveGearMode) => void;
  brakeActive: boolean;
  onChangeBrake: (active: boolean) => void;
  onResetDrivePose: () => void;
  steerAngleDeg: number;
  onChangeSteer: (deg: number) => void;
  swatchIndex: number;
  onSelectSwatch: (index: number) => void;
  arrivalRollActive: boolean;
  onToggleArrivalRoll: () => void;
  animationsPanelOpen: boolean;
  onToggleAnimationsPanel: () => void;
  activeClipName: VehicleClipName | null;
  animPlaying: boolean;
  animLoop: boolean;
  animSpeed: number;
  onSelectClip: (clip: VehicleClipName) => void;
  onToggleAnimPlaying: () => void;
  onToggleAnimLoop: () => void;
  onChangeAnimSpeed: (speed: number) => void;
  onStopAnimations: () => void;
  exportingLabel: string | null;
  onExportCurrent: (binary: boolean) => void;
  onExportAllZip: () => void;
}

const CAMERA_PRESETS: Array<{ id: CameraPreset; label: string }> = [
  { id: 'hero', label: 'Hero' },
  { id: 'front', label: 'Front' },
  { id: 'side', label: 'Side' },
  { id: 'rear', label: 'Rear' },
  { id: 'top', label: 'Top' },
  { id: 'interior', label: 'Cabin' },
];

export function ShowroomDock({
  collapsed,
  onToggleCollapse,
  selectedSpec,
  sceneMode,
  onChangeSceneMode,
  onSelectVehicle,
  onCameraPreset,
  doorsOpen,
  onToggleDoors,
  trunkOpen,
  onToggleTrunk,
  bootLoaded,
  onToggleBootLoaded,
  lightsOn,
  onToggleLights,
  highBeamsOn,
  onToggleHighBeams,
  drlOn,
  onToggleDrl,
  ambientOn,
  onToggleAmbient,
  mirrorsFolded,
  onToggleMirrors,
  wipersOn,
  onToggleWipers,
  windowsDown,
  onToggleWindow,
  suspensionMode,
  onCycleSuspension,
  mascotRetracted,
  onToggleMascot,
  functionsPanelOpen,
  onToggleFunctionsPanel,
  turnSignal,
  onToggleTurnSignal,
  driveGear,
  onChangeDriveGear,
  brakeActive,
  onChangeBrake,
  onResetDrivePose,
  steerAngleDeg,
  onChangeSteer,
  swatchIndex,
  onSelectSwatch,
  arrivalRollActive,
  onToggleArrivalRoll,
  animationsPanelOpen,
  onToggleAnimationsPanel,
  activeClipName,
  animPlaying,
  animLoop,
  animSpeed,
  onSelectClip,
  onToggleAnimPlaying,
  onToggleAnimLoop,
  onChangeAnimSpeed,
  onStopAnimations,
  exportingLabel,
  onExportCurrent,
  onExportAllZip,
}: ShowroomDockProps) {
  const doorKeys: DoorKey[] = selectedSpec.doorCount === 4 ? ['FL', 'FR', 'RL', 'RR'] : ['FL', 'FR'];
  const allWindowsDown = doorKeys.every((k) => windowsDown[k]);

  const visibleClips = ANIMATION_CLIP_NAMES.filter((name) => {
    if ((name === 'MascotRetract' || name === 'MascotDeploy') && selectedSpec.hasHoodOrnament !== 'ecstasy') {
      return false;
    }
    return true;
  });

  return (
    <div
      className={`fixed bottom-4 left-1/2 z-20 w-[min(1080px,96vw)] -translate-x-1/2 transition-transform duration-300 ease-out pointer-events-none ${
        collapsed ? 'translate-y-[calc(100%-26px)]' : 'translate-y-0'
      }`}
    >
      {/* Collapse / Expand Handle */}
      <div className="flex justify-center pointer-events-auto">
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Show Controls' : 'Hide Controls'}
          className="flex items-center gap-1.5 px-3.5 py-1 text-[11px] font-medium tracking-wide text-[#CBD5E1] bg-[#12151B] border border-b-0 border-white/15 rounded-t-md hover:text-white focus-visible:outline-2 focus-visible:outline-[#D4AF6A] transition-colors whitespace-nowrap shrink-0"
        >
          {collapsed ? <ChevronUp className="w-3.5 h-3.5 text-[#D4AF6A]" /> : <ChevronDown className="w-3.5 h-3.5 text-[#D4AF6A]" />}
          <span>{collapsed ? 'Show Controls (H)' : 'Hide Controls (H)'}</span>
        </button>
      </div>

      {/* Main Unified Dock */}
      <div className="pointer-events-auto bg-[#12151B]/[0.96] border border-white/15 rounded-lg shadow-2xl px-3.5 py-3 flex flex-col gap-2.5">
        {/* Row 1: 10-Vehicle Fleet Selector */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {VEHICLE_COLLECTION.map(({ spec }) => {
            const isSelected = spec.id === selectedSpec.id;
            const isJulian = spec.role === 'arrival';
            return (
              <button
                key={spec.id}
                type="button"
                onClick={() => onSelectVehicle(spec.id)}
                className={`px-2.5 py-1.5 rounded text-left transition-colors whitespace-nowrap shrink-0 border focus-visible:outline-2 focus-visible:outline-[#D4AF6A] ${
                  isSelected
                    ? isJulian
                      ? 'bg-[#D4AF6A]/15 border-[#D4AF6A] text-[#F7E7C4]'
                      : 'bg-white/10 border-white/30 text-white'
                    : isJulian
                      ? 'bg-[#171A21] border-[#D4AF6A]/35 text-[#D4AF6A] hover:border-[#D4AF6A]/70'
                      : 'bg-[#171A21] border-white/8 text-[#9CA3AF] hover:text-white hover:border-white/20'
                }`}
              >
                <span className="font-mono-tabular text-[11px] opacity-70 mr-1.5">
                  {String(spec.index).padStart(2, '0')}
                </span>
                <span className="text-xs font-medium">
                  {isJulian ? 'S-Class · Julian' : spec.name}
                </span>
              </button>
            );
          })}
        </div>

        <div className="h-px bg-white/10" />

        {/* Collapsible Live Car Functions Tray */}
        {functionsPanelOpen && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0B0D10] border border-white/10 rounded p-2.5">
              {/* Boot & Luggage Controls */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={onToggleTrunk}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                    trunkOpen
                      ? 'bg-[#D4AF6A]/20 border-[#D4AF6A] text-[#F7E7C4]'
                      : 'bg-[#171A21] border-white/10 text-[#CBD5E1] hover:text-white'
                  }`}
                >
                  {trunkOpen
                    ? selectedSpec.bodyType === 'suv'
                      ? 'Close Tailgate'
                      : 'Close Boot'
                    : selectedSpec.bodyType === 'suv'
                      ? 'Open Tailgate'
                      : 'Open Boot'}
                </button>

                <button
                  type="button"
                  onClick={() => onToggleBootLoaded(true)}
                  className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                    bootLoaded
                      ? 'bg-[#D4AF6A] border-[#D4AF6A] text-[#0B0D10]'
                      : 'bg-[#171A21] border-white/10 text-[#CBD5E1] hover:text-white'
                  }`}
                >
                  <Luggage className="w-3.5 h-3.5" />
                  <span>Load Boot</span>
                </button>

                <button
                  type="button"
                  disabled={!bootLoaded}
                  onClick={() => onToggleBootLoaded(false)}
                  className="px-2.5 py-1 text-[11px] font-medium rounded border bg-[#171A21] border-white/10 text-[#CBD5E1] hover:text-white disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
                >
                  Unload
                </button>
              </div>

              {/* Lighting Modes: High Beam, DRL, Interior Ambient */}
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={onToggleDrl}
                  className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                    drlOn
                      ? 'bg-white/15 border-[#D4AF6A]/60 text-[#F7E7C4]'
                      : 'bg-[#171A21] border-white/10 text-[#9CA3AF] hover:text-white'
                  }`}
                >
                  DRL
                </button>
                <button
                  type="button"
                  onClick={onToggleHighBeams}
                  className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                    highBeamsOn
                      ? 'bg-sky-400/20 border-sky-400 text-sky-200'
                      : 'bg-[#171A21] border-white/10 text-[#9CA3AF] hover:text-white'
                  }`}
                >
                  High Beam
                </button>
                <button
                  type="button"
                  onClick={onToggleAmbient}
                  className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                    ambientOn
                      ? 'bg-[#D4AF6A]/15 border-[#D4AF6A]/60 text-[#F7E7C4]'
                      : 'bg-[#171A21] border-white/10 text-[#9CA3AF] hover:text-white'
                  }`}
                >
                  Cabin Glow
                </button>
              </div>

              {/* Mirrors, Wipers, Suspension, Mascot & Per-Door Windows */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={onToggleMirrors}
                  className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                    mirrorsFolded
                      ? 'bg-white/15 border-[#D4AF6A]/60 text-white'
                      : 'bg-[#171A21] border-white/10 text-[#CBD5E1] hover:text-white'
                  }`}
                >
                  {mirrorsFolded ? 'Unfold Mirrors' : 'Fold Mirrors'}
                </button>

                <button
                  type="button"
                  onClick={onToggleWipers}
                  className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                    wipersOn
                      ? 'bg-white/15 border-[#D4AF6A]/60 text-[#F7E7C4]'
                      : 'bg-[#171A21] border-white/10 text-[#CBD5E1] hover:text-white'
                  }`}
                >
                  Wipers
                </button>

                <button
                  type="button"
                  onClick={onCycleSuspension}
                  className="px-2 py-1 text-[11px] font-medium rounded border bg-[#171A21] border-white/10 text-[#CBD5E1] hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  Ride: {suspensionMode === 'normal' ? 'Normal' : suspensionMode === 'access' ? 'Access' : 'High'}
                </button>

                {selectedSpec.hasHoodOrnament === 'ecstasy' && (
                  <button
                    type="button"
                    onClick={onToggleMascot}
                    className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                      mascotRetracted
                        ? 'bg-white/15 border-[#D4AF6A]/60 text-[#F7E7C4]'
                        : 'bg-[#171A21] border-white/10 text-[#CBD5E1] hover:text-white'
                    }`}
                  >
                    {mascotRetracted ? 'Deploy Spirit' : 'Retract Spirit'}
                  </button>
                )}

                <div className="flex items-center gap-0.5 bg-[#171A21] border border-white/10 rounded p-0.5">
                  <button
                    type="button"
                    onClick={() => onToggleWindow('ALL')}
                    className={`px-1.5 py-0.5 text-[11px] font-medium rounded-sm transition-colors ${
                      allWindowsDown ? 'bg-[#D4AF6A] text-[#0B0D10]' : 'text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    Win
                  </button>
                  {doorKeys.map((dk) => (
                    <button
                      key={dk}
                      type="button"
                      onClick={() => onToggleWindow(dk)}
                      className={`px-1.5 py-0.5 text-[10px] font-mono-tabular rounded-sm transition-colors ${
                        windowsDown[dk] ? 'bg-white/20 text-white' : 'text-[#9CA3AF] hover:text-white'
                      }`}
                    >
                      {dk}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="h-px bg-white/10" />
          </>
        )}

        {/* Collapsible Keyframed Animations Panel */}
        {animationsPanelOpen && (
          <>
            <div className="flex flex-col gap-2 bg-[#0B0D10] border border-white/10 rounded p-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Film className="w-3.5 h-3.5 text-[#D4AF6A]" />
                  <span className="text-xs font-semibold tracking-wide text-white">
                    Animations
                  </span>
                  {activeClipName && (
                    <span className="text-[11px] font-mono-tabular text-[#D4AF6A] px-1.5 py-0.5 rounded bg-[#D4AF6A]/10 border border-[#D4AF6A]/30">
                      {activeClipName}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={!activeClipName}
                    onClick={onToggleAnimPlaying}
                    className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 ${
                      activeClipName && animPlaying
                        ? 'bg-[#D4AF6A] border-[#D4AF6A] text-[#0B0D10]'
                        : 'bg-[#171A21] border-white/15 text-[#E5E7EB] hover:text-white'
                    }`}
                  >
                    {activeClipName && animPlaying ? (
                      <>
                        <Pause className="w-3 h-3" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3" />
                        <span>Play</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={onToggleAnimLoop}
                    className={`flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                      animLoop
                        ? 'bg-white/15 border-[#D4AF6A]/60 text-[#F7E7C4]'
                        : 'bg-[#171A21] border-white/10 text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    <Repeat className="w-3 h-3" />
                    <span>Loop</span>
                  </button>

                  <label className="flex items-center gap-1.5 text-[11px] text-[#9CA3AF] bg-[#171A21] border border-white/10 rounded px-2 py-1">
                    <span>Speed</span>
                    <input
                      type="range"
                      min={0.25}
                      max={2}
                      step={0.25}
                      value={animSpeed}
                      onChange={(e) => onChangeAnimSpeed(Number(e.target.value))}
                      className="w-16 accent-[#D4AF6A] cursor-pointer"
                      aria-label="Animation Playback Speed"
                    />
                    <span className="font-mono-tabular w-9 text-right text-[#E5E7EB]">
                      {animSpeed.toFixed(2).replace(/\.00$/, '')}x
                    </span>
                  </label>

                  <button
                    type="button"
                    disabled={!activeClipName}
                    onClick={onStopAnimations}
                    title="Reset Pose & Return to Manual Control"
                    className="flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border bg-[#171A21] border-white/10 text-[#9CA3AF] hover:text-white disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-7 gap-1">
                {visibleClips.map((clipName) => {
                  const isActive = activeClipName === clipName;
                  return (
                    <button
                      key={clipName}
                      type="button"
                      onClick={() => onSelectClip(clipName)}
                      className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors truncate focus-visible:outline-2 focus-visible:outline-[#D4AF6A] ${
                        isActive
                          ? 'bg-[#D4AF6A] border-[#D4AF6A] text-[#0B0D10]'
                          : 'bg-[#171A21] border-white/10 text-[#CBD5E1] hover:text-white hover:border-white/25'
                      }`}
                    >
                      {clipName}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="h-px bg-white/10" />
          </>
        )}

        {/* Row 2: Stage Modes, Camera Presets, Articulation, Paint Swatches, & Export */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 p-0.5 bg-[#0B0D10] border border-white/10 rounded">
            {(
              [
                { id: 'studio', label: 'Studio' },
                { id: 'garage', label: 'Garage (9)' },
                { id: 'arrival', label: 'Arrival Court' },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => onChangeSceneMode(mode.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                  sceneMode === mode.id
                    ? 'bg-[#D4AF6A] text-[#0B0D10]'
                    : 'text-[#9CA3AF] hover:text-white'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 bg-[#0B0D10] border border-white/10 rounded p-0.5">
            <Camera className="w-3.5 h-3.5 text-[#9CA3AF] ml-1.5 mr-0.5 shrink-0" />
            {CAMERA_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onCameraPreset(p.id)}
                className="px-2 py-1 text-xs text-[#CBD5E1] hover:text-white hover:bg-white/10 rounded-sm transition-colors whitespace-nowrap shrink-0"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleDoors}
              className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                doorsOpen
                  ? 'bg-white/15 border-[#D4AF6A]/60 text-white'
                  : 'bg-[#0B0D10] border-white/10 text-[#9CA3AF] hover:text-white'
              }`}
            >
              {doorsOpen ? 'Close Doors' : 'Open Doors'}
            </button>

            <button
              type="button"
              onClick={onToggleLights}
              className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                lightsOn
                  ? 'bg-white/15 border-[#D4AF6A]/60 text-[#F7E7C4]'
                  : 'bg-[#0B0D10] border-white/10 text-[#9CA3AF] hover:text-white'
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Lights</span>
            </button>

            <div className="flex items-center bg-[#0B0D10] border border-white/10 rounded p-0.5">
              <button
                type="button"
                title="Left Indicator"
                aria-label="Left Indicator"
                onClick={() => onToggleTurnSignal('left')}
                className={`p-1 rounded-sm transition-colors ${
                  turnSignal === 'left'
                    ? 'bg-amber-500/25 text-amber-400'
                    : 'text-[#9CA3AF] hover:text-white'
                }`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Hazard Lights"
                aria-label="Hazard Lights"
                onClick={() => onToggleTurnSignal('hazard')}
                className={`p-1 rounded-sm transition-colors ${
                  turnSignal === 'hazard'
                    ? 'bg-amber-500/25 text-amber-400'
                    : 'text-[#9CA3AF] hover:text-white'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Right Indicator"
                aria-label="Right Indicator"
                onClick={() => onToggleTurnSignal('right')}
                className={`p-1 rounded-sm transition-colors ${
                  turnSignal === 'right'
                    ? 'bg-amber-500/25 text-amber-400'
                    : 'text-[#9CA3AF] hover:text-white'
                }`}
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-0.5 bg-[#0B0D10] border border-white/10 rounded p-0.5">
              <button
                type="button"
                onClick={() => onChangeDriveGear(driveGear === 'reverse' ? 'park' : 'reverse')}
                className={`px-2 py-1 text-[11px] font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                  driveGear === 'reverse'
                    ? 'bg-white/90 text-[#0B0D10]'
                    : 'text-[#9CA3AF] hover:text-white'
                }`}
                title="Reverse Gear + Reverse Lights"
              >
                Rev
              </button>
              <button
                type="button"
                onClick={() => onChangeBrake(!brakeActive)}
                className={`px-2 py-1 text-[11px] font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                  brakeActive
                    ? 'bg-red-600 text-white'
                    : 'text-[#9CA3AF] hover:text-white'
                }`}
                title="Hold / Toggle Brake & Brake Lights (Space)"
              >
                Brake
              </button>
              <button
                type="button"
                onClick={() => onChangeDriveGear(driveGear === 'drive' ? 'park' : 'drive')}
                className={`px-2 py-1 text-[11px] font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                  driveGear === 'drive'
                    ? 'bg-[#D4AF6A] text-[#0B0D10]'
                    : 'text-[#9CA3AF] hover:text-white'
                }`}
                title="Forward Drive & Wheel Spin"
              >
                Drive
              </button>
              <button
                type="button"
                onClick={onResetDrivePose}
                title="Reset Vehicle Position"
                aria-label="Reset Vehicle Position"
                className="p-1 text-[#9CA3AF] hover:text-white rounded-sm transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            {sceneMode === 'arrival' && (
              <button
                type="button"
                onClick={onToggleArrivalRoll}
                className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                  arrivalRollActive
                    ? 'bg-[#D4AF6A] border-[#D4AF6A] text-[#0B0D10]'
                    : 'bg-[#0B0D10] border-white/10 text-[#CBD5E1] hover:text-white'
                }`}
              >
                {arrivalRollActive ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span>Arrival Drive</span>
              </button>
            )}

            <label className="hidden sm:flex items-center gap-1.5 text-[11px] text-[#9CA3AF] bg-[#0B0D10] border border-white/10 rounded px-2 py-1">
              <span>Steer</span>
              <input
                type="range"
                min={-28}
                max={28}
                step={1}
                value={steerAngleDeg}
                onChange={(e) => onChangeSteer(Number(e.target.value))}
                className="w-16 accent-[#D4AF6A] cursor-pointer"
                aria-label="Steering Angle"
              />
              <span className="font-mono-tabular w-7 text-right text-[#E5E7EB]">
                {steerAngleDeg}°
              </span>
            </label>

            <div className="flex items-center gap-1.5 bg-[#0B0D10] border border-white/10 rounded px-2 py-1">
              {selectedSpec.swatches.map((sw, idx) => (
                <button
                  key={sw.name}
                  type="button"
                  title={sw.name}
                  aria-label={`Select paint ${sw.name}`}
                  onClick={() => onSelectSwatch(idx)}
                  className={`w-4 h-4 rounded-sm border transition-transform ${
                    swatchIndex === idx
                      ? 'border-[#D4AF6A] scale-115'
                      : 'border-white/25 hover:scale-105'
                  }`}
                  style={{ backgroundColor: sw.hex }}
                />
              ))}
            </div>
          </div>

          {/* 3D Asset Export, Functions & Animations Actions */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleFunctionsPanel}
              aria-expanded={functionsPanelOpen}
              className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                functionsPanelOpen || trunkOpen || bootLoaded || mirrorsFolded || wipersOn
                  ? 'bg-[#D4AF6A]/15 border-[#D4AF6A] text-[#F7E7C4]'
                  : 'bg-[#1D222B] border-white/15 text-[#CBD5E1] hover:text-white hover:border-white/30'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#D4AF6A]" />
              <span>Functions</span>
            </button>

            <button
              type="button"
              onClick={onToggleAnimationsPanel}
              aria-expanded={animationsPanelOpen}
              className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                animationsPanelOpen || activeClipName
                  ? 'bg-[#D4AF6A]/15 border-[#D4AF6A] text-[#F7E7C4]'
                  : 'bg-[#1D222B] border-white/15 text-[#CBD5E1] hover:text-white hover:border-white/30'
              }`}
            >
              <Film className="w-3.5 h-3.5 text-[#D4AF6A]" />
              <span>Clips</span>
            </button>

            <button
              type="button"
              disabled={Boolean(exportingLabel)}
              onClick={() => onExportCurrent(true)}
              className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded bg-[#1D222B] border border-white/15 text-[#F3F4F6] hover:border-[#D4AF6A]/60 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-[#D4AF6A]" />
              <span>Export .GLB</span>
            </button>

            <button
              type="button"
              disabled={Boolean(exportingLabel)}
              onClick={() => onExportCurrent(false)}
              className="hidden md:flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded bg-[#1D222B] border border-white/15 text-[#CBD5E1] hover:text-white hover:border-white/30 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <span>.GLTF</span>
            </button>

            <button
              type="button"
              disabled={Boolean(exportingLabel)}
              onClick={onExportAllZip}
              className="flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded bg-[#D4AF6A] text-[#0B0D10] hover:bg-[#DFBE7D] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <FolderArchive className="w-3.5 h-3.5" />
              <span>{exportingLabel ?? 'All 10 (.ZIP)'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
