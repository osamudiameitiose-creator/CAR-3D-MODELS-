import * as THREE from 'three';
import type { VehicleId } from './types';

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy = 8,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates crisp 512x512 manufacturer emblems for front/rear badges and wheel center caps.
 */
export function createManufacturerBadgeTexture(id: VehicleId, anisotropy = 8): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.clearRect(0, 0, 512, 512);

  const cx = 256;
  const cy = 256;

  const drawMetallicRing = (r: number, lineW: number, colorA = '#f8fafc', colorB = '#8e97a4') => {
    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, colorA);
    grad.addColorStop(0.5, colorB);
    grad.addColorStop(1, colorA);
    ctx.strokeStyle = grad;
    ctx.lineWidth = lineW;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  };

  switch (id) {
    case 'rolls-royce-phantom': {
      ctx.fillStyle = '#11141b';
      ctx.fillRect(68, 36, 376, 440);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 14;
      ctx.strokeRect(80, 48, 352, 416);
      ctx.lineWidth = 4;
      ctx.strokeRect(98, 66, 316, 380);

      ctx.fillStyle = '#f1f5f9';
      ctx.font = 'bold 34px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('ROLLS', cx, 114);
      ctx.font = '700 205px Georgia, serif';
      ctx.fillText('R', cx - 34, 326);
      ctx.fillText('R', cx + 34, 348);
      ctx.font = 'bold 34px Georgia, serif';
      ctx.fillText('ROYCE', cx, 418);
      break;
    }

    case 'bentley-continental-gt': {
      ctx.fillStyle = '#0e1117';
      ctx.beginPath();
      ctx.arc(cx, cy, 224, 0, Math.PI * 2);
      ctx.fill();
      drawMetallicRing(218, 12, '#ffffff', '#94a3b8');

      // Sculpted layered feathers
      ctx.fillStyle = '#eef2f6';
      for (let side = -1; side <= 1; side += 2) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(side, 1);
        for (let i = 0; i < 8; i++) {
          ctx.beginPath();
          ctx.moveTo(64, -36 + i * 10);
          ctx.lineTo(202 - i * 14, -52 + i * 13);
          ctx.lineTo(194 - i * 14, -40 + i * 13);
          ctx.lineTo(64, -26 + i * 10);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.fillStyle = '#0a0d12';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 74, 90, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 10;
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 112px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('B', cx, cy + 5);
      break;
    }

    case 'mercedes-maybach-gls': {
      ctx.fillStyle = '#0e1015';
      ctx.beginPath();
      ctx.arc(cx, cy, 220, 0, Math.PI * 2);
      ctx.fill();
      drawMetallicRing(212, 16, '#f6e8b8', '#b8964e');

      ctx.strokeStyle = '#f6e8b8';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(cx, 108);
      ctx.quadraticCurveTo(384, 128, 368, 356);
      ctx.quadraticCurveTo(cx, 388, 144, 356);
      ctx.quadraticCurveTo(128, 128, cx, 108);
      ctx.stroke();

      ctx.fillStyle = '#f6e8b8';
      ctx.font = 'bold 124px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('M', cx - 28, 300);
      ctx.fillText('M', cx + 28, 300);
      break;
    }

    case 'range-rover-autobiography': {
      ctx.fillStyle = '#0a3d29';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 232, 142, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e5e7eb';
      ctx.lineWidth = 14;
      ctx.stroke();
      ctx.strokeStyle = '#9ca3af';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 212, 124, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 44px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('LAND', cx - 34, cy - 14);
      ctx.fillText('ROVER', cx + 30, cy + 44);
      break;
    }

    case 'bmw-7-series': {
      ctx.fillStyle = '#090b0f';
      ctx.beginPath();
      ctx.arc(cx, cy, 228, 0, Math.PI * 2);
      ctx.fill();
      drawMetallicRing(224, 12, '#ffffff', '#94a3b8');
      drawMetallicRing(148, 8, '#ffffff', '#94a3b8');

      const r = 142;
      const drawQ = (start: number, end: number, color: string) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, start, end);
        ctx.closePath();
        ctx.fill();
      };
      drawQ(Math.PI, Math.PI * 1.5, '#1c69d4');
      drawQ(Math.PI * 1.5, Math.PI * 2, '#f8fafc');
      drawQ(0, Math.PI * 0.5, '#1c69d4');
      drawQ(Math.PI * 0.5, Math.PI, '#f8fafc');

      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 46px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('B', 142, 134);
      ctx.fillText('M', cx, 88);
      ctx.fillText('W', 370, 134);
      break;
    }

    case 'porsche-911': {
      ctx.fillStyle = '#d4af37';
      ctx.beginPath();
      ctx.moveTo(92, 52);
      ctx.lineTo(420, 52);
      ctx.lineTo(404, 296);
      ctx.quadraticCurveTo(cx, 448, cx, 468);
      ctx.quadraticCurveTo(cx, 448, 108, 296);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = 10;
      ctx.stroke();

      const drawQuarter = (x: number, y: number, w: number, h: number) => {
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = i % 2 === 0 ? '#991b1b' : '#111827';
          ctx.fillRect(x, y + (h / 4) * i, w, h / 4);
        }
      };
      drawQuarter(260, 112, 120, 148);
      drawQuarter(132, 260, 124, 132);

      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 10;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(136, 144 + i * 32);
        ctx.lineTo(236, 132 + i * 32);
        ctx.stroke();
      }
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(204, 184, 104, 132);
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 7;
      ctx.strokeRect(204, 184, 104, 132);
      ctx.fillStyle = '#111827';
      ctx.font = 'bold 30px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PORSCHE', cx, 92);
      break;
    }

    case 'ferrari-roma': {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(108, 56);
      ctx.lineTo(404, 56);
      ctx.lineTo(384, 296);
      ctx.quadraticCurveTo(cx, 448, cx, 464);
      ctx.quadraticCurveTo(cx, 448, 128, 296);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 10;
      ctx.stroke();

      ctx.fillStyle = '#15803d';
      ctx.fillRect(120, 68, 90, 28);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(210, 68, 92, 28);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(302, 68, 90, 28);

      ctx.fillStyle = '#0a0a0a';
      ctx.beginPath();
      ctx.moveTo(212, 356);
      ctx.quadraticCurveTo(200, 256, 244, 192);
      ctx.lineTo(276, 148);
      ctx.lineTo(308, 164);
      ctx.lineTo(284, 204);
      ctx.quadraticCurveTo(324, 248, 304, 320);
      ctx.lineTo(324, 376);
      ctx.lineTo(284, 372);
      ctx.lineTo(268, 312);
      ctx.lineTo(236, 368);
      ctx.closePath();
      ctx.fill();

      ctx.font = 'bold 42px serif';
      ctx.fillText('S   F', cx, 412);
      break;
    }

    case 'lamborghini-urus': {
      ctx.fillStyle = '#0c0d10';
      ctx.beginPath();
      ctx.moveTo(92, 52);
      ctx.lineTo(420, 52);
      ctx.lineTo(400, 308);
      ctx.lineTo(cx, 464);
      ctx.lineTo(112, 308);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 14;
      ctx.stroke();

      ctx.fillStyle = '#eab308';
      ctx.font = 'bold 34px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('LAMBORGHINI', cx, 112);

      ctx.beginPath();
      ctx.moveTo(160, 316);
      ctx.lineTo(216, 228);
      ctx.lineTo(308, 208);
      ctx.lineTo(352, 248);
      ctx.lineTo(328, 336);
      ctx.lineTo(292, 288);
      ctx.lineTo(228, 308);
      ctx.lineTo(192, 352);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(312, 212);
      ctx.lineTo(356, 176);
      ctx.stroke();
      break;
    }

    case 'aston-martin-dbx': {
      // Sculpted silver Aston Martin wings silhouette with feathered vanes & green center plate
      ctx.save();
      ctx.translate(cx, cy);

      const wingGrad = ctx.createLinearGradient(-230, -90, 230, 90);
      wingGrad.addColorStop(0, '#cbd5e1');
      wingGrad.addColorStop(0.5, '#ffffff');
      wingGrad.addColorStop(1, '#94a3b8');

      // Outer sculpted wing outline
      ctx.fillStyle = wingGrad;
      ctx.beginPath();
      ctx.moveTo(0, -68);
      ctx.lineTo(232, -68);
      ctx.quadraticCurveTo(212, 8, 136, 46);
      ctx.lineTo(54, 72);
      ctx.lineTo(-54, 72);
      ctx.lineTo(-136, 46);
      ctx.quadraticCurveTo(-212, 8, -232, -68);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 7;
      ctx.stroke();

      // Engraved feather lines left & right
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 5;
      for (const side of [-1, 1]) {
        for (let row = 0; row < 5; row++) {
          const y0 = -48 + row * 21;
          const xOuter = (214 - row * 22) * side;
          const xInner = 46 * side;
          ctx.beginPath();
          ctx.moveTo(xInner, y0 + 14);
          ctx.lineTo(xOuter, y0);
          ctx.stroke();
        }
      }

      // British Racing Green central shield bar
      ctx.fillStyle = '#064e3b';
      ctx.fillRect(-108, -28, 216, 48);
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 5;
      ctx.strokeRect(-108, -28, 216, 48);

      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 26px "Plus Jakarta Sans", Georgia, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ASTON MARTIN', 0, -3);
      ctx.restore();
      break;
    }

    case 'mercedes-s-class-julian': {
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.arc(cx, cy, 224, 0, Math.PI * 2);
      ctx.fill();
      drawMetallicRing(218, 14, '#ffffff', '#94a3b8');

      ctx.strokeStyle = '#1e3a8a';
      ctx.lineWidth = 24;
      ctx.beginPath();
      ctx.arc(cx, cy, 184, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#f1f5f9';
      for (let i = 0; i < 3; i++) {
        const angle = -Math.PI / 2 + (i * Math.PI * 2) / 3;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(0, -162);
        ctx.lineTo(24, -18);
        ctx.lineTo(0, 0);
        ctx.lineTo(-24, -18);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      drawMetallicRing(164, 7, '#f8fafc', '#cbd5e1');
      break;
    }
  }

  return finalizeTexture(canvas, true, anisotropy);
}

/**
 * Generates crisp tracked chrome/dark manufacturer wordmark lettering for hoods & tailgates.
 */
export function createMarqueWordmarkTexture(
  text: string,
  darkInk = false,
  anisotropy = 8,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 160);
  ctx.clearRect(0, 0, 1024, 160);

  const grad = ctx.createLinearGradient(0, 20, 0, 140);
  if (darkInk) {
    grad.addColorStop(0, '#1e293b');
    grad.addColorStop(0.5, '#090b0f');
    grad.addColorStop(1, '#334155');
  } else {
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.5, '#cbd5e1');
    grad.addColorStop(1, '#f8fafc');
  }

  ctx.fillStyle = grad;
  ctx.font = '600 62px "Plus Jakarta Sans", Georgia, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Manually letter-space cleanly for authentic automotive decklid badging
  const chars = text.split('');
  const step = Math.min(72, 860 / Math.max(1, chars.length));
  const startX = 512 - ((chars.length - 1) * step) / 2;
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], startX + i * step, 82);
  }

  return finalizeTexture(canvas, true, anisotropy);
}

/**
 * Generates sleek chrome/metallic rear model designation lettering (e.g., "S 580", "PHANTOM", "DBX707").
 */
export function createModelLetteringTexture(
  text: string,
  darkInk = false,
  anisotropy = 8,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 112);
  ctx.clearRect(0, 0, 512, 112);

  const grad = ctx.createLinearGradient(0, 14, 0, 96);
  if (darkInk) {
    grad.addColorStop(0, '#1e293b');
    grad.addColorStop(0.5, '#090b0f');
    grad.addColorStop(1, '#475569');
  } else {
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.5, '#cbd5e1');
    grad.addColorStop(1, '#f8fafc');
  }

  ctx.fillStyle = grad;
  const isItalic = /Roma|Carrera/i.test(text);
  ctx.font = `${isItalic ? 'italic ' : ''}700 50px "Plus Jakarta Sans", Georgia, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 56, 460);

  return finalizeTexture(canvas, true, anisotropy);
}

/**
 * Generates radial brushed & cross-drilled metallic brake rotor texture.
 */
export function createBrakeRotorTexture(anisotropy = 8): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#9ca3af';
  ctx.fillRect(0, 0, 512, 512);

  const cx = 256;
  const cy = 256;

  // Radial brushed concentric lathe rings
  for (let r = 80; r < 248; r += 3) {
    ctx.strokeStyle = r % 6 === 0 ? '#b8c0cc' : '#7d8592';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Dark center hat
  ctx.fillStyle = '#252932';
  ctx.beginPath();
  ctx.arc(cx, cy, 94, 0, Math.PI * 2);
  ctx.fill();

  // Cross-drilled cooling holes in spiral vanes
  ctx.fillStyle = '#181b20';
  for (let i = 0; i < 20; i++) {
    const baseAngle = (i / 20) * Math.PI * 2;
    for (let ring = 0; ring < 3; ring++) {
      const rr = 126 + ring * 38;
      const a = baseAngle + ring * 0.11;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return finalizeTexture(canvas, true, anisotropy);
}

/**
 * Generates crisp Cross Estate license plate texture.
 */
export function createLicensePlateTexture(
  plateText: string,
  isJulian: boolean,
  anisotropy = 8,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 128);

  if (isJulian) {
    ctx.fillStyle = '#0d0f14';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#d4af6a';
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, 502, 118);

    ctx.fillStyle = '#d4af6a';
    ctx.fillRect(10, 10, 50, 108);
    ctx.fillStyle = '#0d0f14';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CE', 35, 58);
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('01', 35, 84);

    ctx.fillStyle = '#f7e7c4';
    ctx.font = '700 42px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(plateText, 286, 66);
  } else {
    ctx.fillStyle = '#f3f4f6';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 504, 120);

    ctx.fillStyle = '#181c24';
    ctx.fillRect(8, 8, 52, 112);
    ctx.fillStyle = '#d4af6a';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CE', 34, 56);
    ctx.fillStyle = '#e5e7eb';
    ctx.font = '600 12px sans-serif';
    ctx.fillText('ESTATE', 34, 82);

    ctx.fillStyle = '#111827';
    ctx.font = '700 46px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(plateText, 286, 66);
  }

  return finalizeTexture(canvas, true, anisotropy);
}

/**
 * Generates deep, realistic tyre tread bump map (linear space).
 */
export function createTyreTreadBumpTexture(anisotropy = 8): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#d8d8d8';
  ctx.fillRect(0, 0, 512, 512);

  // Circumferential rain grooves
  ctx.fillStyle = '#141414';
  for (const x of [112, 198, 314, 400]) {
    ctx.fillRect(x, 0, 20, 512);
  }

  // Asymmetric performance shoulder tread blocks
  ctx.strokeStyle = '#1e1e1e';
  ctx.lineWidth = 11;
  for (let y = -64; y < 576; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(185, y + 32);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(512, y);
    ctx.lineTo(327, y + 32);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(222, y);
    ctx.lineTo(290, y + 16);
    ctx.stroke();
  }

  return finalizeTexture(canvas, false, anisotropy, 6, 1);
}

/**
 * Diamond-quilted luxury leather bump texture with contrast stitch pattern.
 */
export function createQuiltedLeatherBumpTexture(anisotropy = 8): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#dcdcdc';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#2d2d2d';
  ctx.lineWidth = 3;
  const step = 32;
  for (let i = -256; i < 512; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 256, 256);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i, 256);
    ctx.lineTo(i + 256, 0);
    ctx.stroke();
  }

  ctx.fillStyle = '#686868';
  for (let x = 8; x < 256; x += 16) {
    for (let y = 8; y < 256; y += 16) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  return finalizeTexture(canvas, false, anisotropy, 3, 3);
}

/**
 * Carbon fiber weave texture.
 */
export function createCarbonFiberTexture(anisotropy = 8): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#121417';
  ctx.fillRect(0, 0, 128, 128);

  const cell = 16;
  for (let y = 0; y < 128; y += cell) {
    for (let x = 0; x < 128; x += cell) {
      const parity = ((x / cell) + (y / cell)) % 2 === 0;
      const g = ctx.createLinearGradient(x, y, x + cell, y + cell);
      if (parity) {
        g.addColorStop(0, '#2c3139');
        g.addColorStop(1, '#14171c');
      } else {
        g.addColorStop(0, '#14171c');
        g.addColorStop(1, '#262b33');
      }
      ctx.fillStyle = g;
      ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
    }
  }

  return finalizeTexture(canvas, true, anisotropy, 6, 6);
}

/**
 * Open-pore dark walnut wood veneer texture.
 */
export function createWalnutVeneerTexture(anisotropy = 8): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#3b2114';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 65; i++) {
    const y = (i / 65) * 256;
    ctx.strokeStyle = i % 3 === 0 ? '#241209' : '#56321f';
    ctx.lineWidth = 1.5 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + Math.sin(i) * 8, 170, y - Math.cos(i) * 8, 256, y);
    ctx.stroke();
  }

  return finalizeTexture(canvas, true, anisotropy, 2, 1);
}

/**
 * Digital Cockpit Gauge Cluster Texture.
 */
export function createDigitalClusterTexture(accentHex: string, anisotropy = 8): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 192);
  ctx.fillStyle = '#05070b';
  ctx.fillRect(0, 0, 512, 192);

  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 1;
  for (let x = 0; x < 512; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 192);
    ctx.stroke();
  }

  const drawDial = (cx: number, cy: number, r: number, label: string, val: string) => {
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 2.25);
    ctx.stroke();

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 1.45);
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(val, cx, cy + 4);

    ctx.fillStyle = '#9ca3af';
    ctx.font = '12px sans-serif';
    ctx.fillText(label, cx, cy + 26);
  };

  drawDial(118, 102, 62, 'KM/H', '0');
  drawDial(394, 102, 62, 'RPM x1000', '0.8');

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(220, 148);
  ctx.lineTo(256, 52);
  ctx.lineTo(292, 148);
  ctx.stroke();

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CROSS ESTATE', 256, 172);

  return finalizeTexture(canvas, true, anisotropy);
}

/**
 * Soft radial contact shadow plane texture.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.clearRect(0, 0, 512, 512);

  const grad = ctx.createRadialGradient(256, 256, 40, 256, 256, 250);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.88)');
  grad.addColorStop(0.45, 'rgba(0, 0, 0, 0.56)');
  grad.addColorStop(0.78, 'rgba(0, 0, 0, 0.16)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  return finalizeTexture(canvas, true, 4);
}

/**
 * Dark architectural travertine stone floor texture.
 */
export function createTravertineFloorTexture(anisotropy = 8): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#181b21';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = '#0f1115';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 512; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.03)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 36; i++) {
    const y = (i * 17) % 512;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(160, y + ((i % 5) - 2) * 14, 340, y - ((i % 7) - 3) * 10, 512, y);
    ctx.stroke();
  }

  return finalizeTexture(canvas, true, anisotropy, 12, 12);
}

/**
 * Fine natural pebbled grain leather bump texture (linear space).
 */
export function createLeatherGrainBumpTexture(anisotropy = 8): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#c8c8c8';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1400; i++) {
    const x = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1 * 256;
    const y = ((Math.sin(i * 78.233) * 19341.123) % 1 + 1) % 1 * 256;
    const r = 1.1 + (i % 3) * 0.55;
    ctx.fillStyle = i % 2 === 0 ? '#9c9c9c' : '#e2e2e2';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(canvas, false, anisotropy, 5, 5);
}

/**
 * Deep-pile automotive boot / cabin carpet weave texture.
 */
export function createBootCarpetTexture(anisotropy = 8): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#181a1f';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? '#1e2128' : '#13151a';
    ctx.fillRect(0, y, 256, 1.5);
  }
  for (let i = 0; i < 900; i++) {
    const x = ((Math.sin(i * 31.7) * 15731.3) % 1 + 1) % 1 * 256;
    const y = ((Math.sin(i * 91.3) * 28411.7) % 1 + 1) % 1 * 256;
    ctx.fillStyle = i % 3 === 0 ? '#272b34' : '#0f1014';
    ctx.fillRect(x, y, 2, 2);
  }

  return finalizeTexture(canvas, true, anisotropy, 6, 6);
}

