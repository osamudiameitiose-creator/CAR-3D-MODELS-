import JSZip from 'jszip';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { resetVehicleToRestPose } from './animations';
import type { VehicleAssetHandle } from './types';
import { VEHICLE_COLLECTION } from './vehicles/registry';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function formatVehicleExportBase(spec: { index: number; name: string }): string {
  const padded = String(spec.index).padStart(2, '0');
  const cleanName = spec.name
    .replace(/[—–]/g, '-')
    .replace(/['’()]/g, '')
    .trim()
    .replace(/\s+/g, '_');
  return `${padded}_${cleanName}`;
}

function collectNodeNames(root: THREE.Object3D): string[] {
  const names: string[] = [];
  root.traverse((obj) => {
    if (obj.name) names.push(obj.name);
  });
  return names;
}

function countTriangles(root: THREE.Object3D): number {
  let tris = 0;
  root.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (m.isMesh && m.geometry) {
      const idx = m.geometry.getIndex();
      tris += idx ? idx.count / 3 : (m.geometry.getAttribute('position')?.count ?? 0) / 3;
    }
  });
  return Math.round(tris);
}

function countSeats(nodeNames: string[]): number {
  return nodeNames.filter((n) => /^Seat_(FL|FR|RL|RR)$/.test(n) || /_Seat_(FL|FR|RL|RR)$/.test(n)).length;
}

/**
 * Exports a single standalone vehicle asset to binary .glb or JSON .gltf.
 * Resets all animated nodes to rest pose, preserves 1 unit = 1 meter scale,
 * bottom-center pivot (0,0,0), PBR materials, embedded textures, and all AnimationClips.
 */
export async function exportVehicleAsset(
  handle: VehicleAssetHandle,
  filenameBase: string,
  binary = true,
): Promise<string[]> {
  resetVehicleToRestPose(handle);
  handle.root.position.set(0, 0, 0);
  handle.root.rotation.set(0, 0, 0);
  handle.root.updateMatrixWorld(true);

  const exporter = new GLTFExporter();
  const result = await exporter.parseAsync(handle.root, {
    binary,
    onlyVisible: true,
    animations: handle.clips,
  });

  const clipNames = handle.clips.map((c) => c.name);
  const nodeNames = collectNodeNames(handle.root);
  const triangleCount = countTriangles(handle.root);
  const seatCount = countSeats(nodeNames);
  const byteLength =
    binary && result instanceof ArrayBuffer
      ? result.byteLength
      : new TextEncoder().encode(JSON.stringify(result)).byteLength;

  console.log(
    `[Cross Estate Export] ${handle.spec.name} (${filenameBase}.${binary ? 'glb' : 'gltf'}) | seats=${seatCount} | tris=${triangleCount} | size=${(byteLength / (1024 * 1024)).toFixed(2)} MB`,
  );
  console.log(`[Cross Estate Export] ${handle.spec.name} clips (${clipNames.length}):`, clipNames);
  console.log(`[Cross Estate Export] ${handle.spec.name} nodes (${nodeNames.length}):`, nodeNames);

  if (binary && result instanceof ArrayBuffer) {
    triggerDownload(new Blob([result], { type: 'model/gltf-binary' }), `${filenameBase}.glb`);
  } else {
    const json = JSON.stringify(result, null, 2);
    triggerDownload(new Blob([json], { type: 'model/gltf+json' }), `${filenameBase}.gltf`);
  }
  return clipNames;
}

/**
 * Builds and exports all 10 individual vehicle .glb files + a Cross Estate integration manifest
 * inside a single clean .zip archive, each embedding all AnimationClips.
 */
export async function exportAllVehiclesBundle(
  isSoftwareGl: boolean,
  onProgress?: (completed: number, total: number, currentName: string) => void,
): Promise<void> {
  const zip = new JSZip();
  const exporter = new GLTFExporter();
  const manifestVehicles: Array<Record<string, unknown>> = [];

  for (let i = 0; i < VEHICLE_COLLECTION.length; i++) {
    const entry = VEHICLE_COLLECTION[i];
    onProgress?.(i, VEHICLE_COLLECTION.length, entry.spec.name);

    const handle: VehicleAssetHandle = entry.build({
      isSoftwareGl,
      anisotropy: 4,
    });

    resetVehicleToRestPose(handle);
    handle.root.position.set(0, 0, 0);
    handle.root.rotation.set(0, 0, 0);
    handle.root.updateMatrixWorld(true);

    const glbBuffer = await exporter.parseAsync(handle.root, {
      binary: true,
      onlyVisible: true,
      animations: handle.clips,
    });

    const fileName = `${formatVehicleExportBase(entry.spec)}.glb`;
    let byteLength = 0;

    if (glbBuffer instanceof ArrayBuffer) {
      byteLength = glbBuffer.byteLength;
      zip.file(fileName, glbBuffer);
    }

    const clipNames = handle.clips.map((c) => c.name);
    const nodeNames = collectNodeNames(handle.root);
    const triangleCount = countTriangles(handle.root);
    const seatCount = countSeats(nodeNames);
    console.log(
      `[Cross Estate Export] ${entry.spec.name} (${fileName}) | seats=${seatCount} | tris=${triangleCount} | size=${(byteLength / (1024 * 1024)).toFixed(2)} MB`,
    );
    console.log(`[Cross Estate Export] ${entry.spec.name} clips (${clipNames.length}):`, clipNames);
    console.log(`[Cross Estate Export] ${entry.spec.name} nodes (${nodeNames.length}):`, nodeNames);

    manifestVehicles.push({
      index: entry.spec.index,
      id: entry.spec.id,
      fileName,
      name: entry.spec.name,
      marque: entry.spec.marque,
      modelCode: entry.spec.modelCode,
      role: entry.spec.role,
      plateText: entry.spec.plateText,
      seatCount,
      triangleCount,
      fileSizeBytes: byteLength,
      dimensionsMeters: entry.spec.dimensions,
      scale: '1 Three.js unit = 1.0 meter',
      pivot: 'bottom-center (y=0 ground flush, +Z forward)',
      garageBayPositionMeters:
        entry.spec.role === 'garage'
          ? { x: entry.garageSlot[0], y: 0, z: entry.garageSlot[1], rotationYRad: entry.garageSlot[2] }
          : null,
      arrivalForecourtPositionMeters:
        entry.spec.role === 'arrival' ? { x: 0, y: 0, z: 0, rotationYRad: 0 } : null,
      articulatedParts: {
        body: handle.bodyGroup.name,
        hood: handle.hoodGroup.name,
        trunkOrTailgate: handle.trunkGroup.name,
        doors: handle.doors.map((d) => d.pivot.name),
        frontSteerKnuckles: handle.frontSteerKnuckles.map((k) => k.name),
        wheels: handle.wheelsSpin.map((w) => w.name),
        steeringWheel: handle.steeringWheel?.name ?? null,
      },
      animations: handle.clips.map((c) => ({
        name: c.name,
        durationSec: Number(c.duration.toFixed(3)),
      })),
    });

    handle.dispose();
  }

  onProgress?.(VEHICLE_COLLECTION.length, VEHICLE_COLLECTION.length, 'Packaging ZIP...');

  zip.file(
    'cross-estate-manifest.json',
    JSON.stringify(
      {
        project: 'Cross Estate Mansion — 3D Luxury Vehicle Collection',
        exportedAt: new Date().toISOString(),
        coordinateSystem: 'Right-handed Y-up, +Z forward, 1 unit = 1 meter',
        totalVehicles: manifestVehicles.length,
        vehicles: manifestVehicles,
      },
      null,
      2,
    ),
  );

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  triggerDownload(zipBlob, 'cross-estate-3d-vehicles-glb.zip');
}
