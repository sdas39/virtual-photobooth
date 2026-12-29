import type {
  FilterId,
  PairedPhoto,
  StripCustomization,
  TemplateId,
} from '@/types/photobooth';
import { getFilterConfig } from './filters';

export interface TemplateMeta {
  id: TemplateId;
  name: string;
  subtitle: string;
  accent: string;
}

export const TEMPLATES: TemplateMeta[] = [
  { id: 'four-cut', name: 'Four Cut', subtitle: 'Classic coral', accent: '#FF6B81' },
  { id: 'digicam', name: 'Digicam', subtitle: 'Retro 2000s', accent: '#3B3B40' },
  { id: 'film', name: 'Film', subtitle: '35mm sprockets', accent: '#1F1D1B' },
  { id: 'boarding-pass', name: 'Boarding Pass', subtitle: 'Long-distance', accent: '#E63946' },
  { id: 'soft-mono', name: 'Soft Mono', subtitle: 'Editorial B&W', accent: '#222222' },
  { id: 'cover-couple', name: 'Cover Couple', subtitle: 'Magazine', accent: '#D62839' },
  { id: 'on-call', name: 'On Call', subtitle: 'Video call', accent: '#2D6A4F' },
];

export function cityToAirportCode(city: string, fallback: string): string {
  const cleaned = city.trim().toUpperCase().replace(/[^A-Z]/g, '');
  if (!cleaned) return fallback;

  const known: Record<string, string> = {
    NEWYORK: 'NYC',
    LOSANGELES: 'LAX',
    SANFRANCISCO: 'SFO',
    CHICAGO: 'ORD',
    LONDON: 'LDN',
    PARIS: 'PAR',
    TOKYO: 'TYO',
    SEOUL: 'SEL',
    SINGAPORE: 'SIN',
    SYDNEY: 'SYD',
    MELBOURNE: 'MEL',
    TORONTO: 'YYZ',
    VANCOUVER: 'YVR',
    MUMBAI: 'BOM',
    DELHI: 'DEL',
    NEWDELHI: 'DEL',
    BENGALURU: 'BLR',
    BANGALORE: 'BLR',
    HYDERABAD: 'HYD',
    CHENNAI: 'MAA',
    DUBAI: 'DXB',
    BERLIN: 'BER',
    AMSTERDAM: 'AMS',
    MADRID: 'MAD',
    ROME: 'ROM',
    MILAN: 'MIL',
    BANGKOK: 'BKK',
    MANILA: 'MNL',
    JAKARTA: 'JKT',
    TAIPEI: 'TPE',
    HONGKONG: 'HKG',
    BEIJING: 'PEK',
    SHANGHAI: 'SHA',
    AUSTIN: 'AUS',
    SEATTLE: 'SEA',
    BOSTON: 'BOS',
    MIAMI: 'MIA',
  };

  if (known[cleaned]) return known[cleaned];
  if (cleaned.length <= 3) return cleaned.padEnd(3, 'X');
  // Take first letter + next two consonants if available, else first 3 letters
  const consonants = cleaned.slice(1).replace(/[AEIOU]/g, '');
  if (consonants.length >= 2) {
    return `${cleaned[0]}${consonants[0]}${consonants[1]}`;
  }
  return cleaned.slice(0, 3);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  filterId: FilterId
) {
  const imgRatio = img.width / img.height;
  const targetRatio = dw / dh;

  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (imgRatio > targetRatio) {
    sw = img.height * targetRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / targetRatio;
    sy = (img.height - sh) / 2;
  }

  const filterCfg = getFilterConfig(filterId);

  ctx.save();
  ctx.beginPath();
  ctx.rect(dx, dy, dw, dh);
  ctx.clip();

  const supportsCtxFilter = typeof ctx.filter === 'string';
  if (supportsCtxFilter) {
    ctx.filter = filterCfg.cssFilter;
  }

  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);

  if (supportsCtxFilter) {
    ctx.filter = 'none';
  } else if (filterId === 'mono') {
    // Fallback grayscale for browsers without ctx.filter
    const frame = ctx.getImageData(dx, dy, dw, dh);
    const data = frame.data;
    for (let i = 0; i < data.length; i += 4) {
      const avg = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      const contrasted = Math.min(255, Math.max(0, (avg - 128) * 1.15 + 128));
      data[i] = contrasted;
      data[i + 1] = contrasted;
      data[i + 2] = contrasted;
    }
    ctx.putImageData(frame, dx, dy);
  }

  if (filterCfg.tintColor) {
    ctx.fillStyle = filterCfg.tintColor;
    ctx.fillRect(dx, dy, dw, dh);
  }

  ctx.restore();
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawBarcode(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color = '#222222',
  seed = 17
) {
  ctx.save();
  ctx.fillStyle = color;
  let cursor = x;
  let idx = 0;
  while (cursor < x + w - 3) {
    const barW = ((idx * 7 + seed) % 4) + 2;
    const gap = ((idx * 5 + seed) % 3) + 2;
    if (cursor + barW <= x + w) {
      ctx.fillRect(cursor, y, barW, h);
    }
    cursor += barW + gap;
    idx++;
  }
  ctx.restore();
}

function drawHeart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  const topCurveHeight = size * 0.3;
  ctx.moveTo(cx, cy + topCurveHeight);
  ctx.bezierCurveTo(cx, cy, cx - size / 2, cy, cx - size / 2, cy + topCurveHeight);
  ctx.bezierCurveTo(
    cx - size / 2,
    cy + (size + topCurveHeight) / 2,
    cx,
    cy + (size + topCurveHeight) / 1.15,
    cx,
    cy + size
  );
  ctx.bezierCurveTo(
    cx,
    cy + (size + topCurveHeight) / 1.15,
    cx + size / 2,
    cy + (size + topCurveHeight) / 2,
    cx + size / 2,
    cy + topCurveHeight
  );
  ctx.bezierCurveTo(cx + size / 2, cy, cx, cy, cx, cy + topCurveHeight);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export interface RenderStripOptions {
  photos: PairedPhoto[];
  customization: StripCustomization;
  hostName: string;
  guestName: string;
  copyOwner: 'host' | 'guest';
}

export async function renderPhotoStripToCanvas(
  canvas: HTMLCanvasElement,
  options: RenderStripOptions
): Promise<void> {
  const { photos, customization, hostName, guestName, copyOwner } = options;
  const { template, filter, caption, city1, city2, dateTime } = customization;

  const W = 900;
  const H = 2440;
  canvas.width = W;
  canvas.height = H;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Preload all 8 images (4 host + 4 guest)
  const loadedPairs = await Promise.all(
    photos.slice(0, 4).map(async (p) => {
      const [hostImg, guestImg] = await Promise.all([
        loadImage(p.hostDataUrl),
        loadImage(p.guestDataUrl),
      ]);
      return { hostImg, guestImg };
    })
  );

  const effectiveFilter: FilterId = template === 'soft-mono' ? 'mono' : filter;
  const displayCaption = caption.trim() || 'Our next photo, from the same place';
  const name1 = hostName.trim() || 'Partner 1';
  const name2 = guestName.trim() || 'Partner 2';
  const ownerName = copyOwner === 'host' ? name1 : name2;
  const code1 = cityToAirportCode(city1, 'YOU');
  const code2 = cityToAirportCode(city2, 'ME');
  const routeText =
    copyOwner === 'host' ? `${code1}  →  ${code2}` : `${code2}  →  ${code1}`;

  // Background & frame styling per template
  if (template === 'four-cut') {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#FFF7F2');
    grad.addColorStop(1, '#FFE8EC');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Outer coral border
    ctx.strokeStyle = '#FF6B81';
    ctx.lineWidth = 18;
    ctx.strokeRect(24, 24, W - 48, H - 48);
  } else if (template === 'digicam') {
    ctx.fillStyle = '#E9E9EC';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#25262B';
    drawRoundedRect(ctx, 26, 26, W - 52, H - 52, 34);
    ctx.fill();
  } else if (template === 'film') {
    ctx.fillStyle = '#171615';
    ctx.fillRect(0, 0, W, H);
  } else if (template === 'boarding-pass') {
    ctx.fillStyle = '#FFF7F2';
    ctx.fillRect(0, 0, W, H);
    // Top coral airline header band
    ctx.fillStyle = '#E63946';
    ctx.fillRect(0, 0, W, 165);
  } else if (template === 'soft-mono') {
    ctx.fillStyle = '#F7F6F3';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#222222';
    ctx.lineWidth = 3;
    ctx.strokeRect(32, 32, W - 64, H - 64);
  } else if (template === 'cover-couple') {
    ctx.fillStyle = '#FFF9F6';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#E63946';
    ctx.lineWidth = 6;
    ctx.strokeRect(28, 28, W - 56, H - 56);
  } else if (template === 'on-call') {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#181A20');
    grad.addColorStop(1, '#232630');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  // Header area (top ~200px)
  if (template === 'four-cut') {
    drawHeart(ctx, W / 2, 76, 30, '#E63946');
    ctx.fillStyle = '#222222';
    ctx.font = '700 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('VIRTUAL PHOTOBOOTH', W / 2, 152);
  } else if (template === 'digicam') {
    ctx.fillStyle = '#FF6B81';
    ctx.beginPath();
    ctx.arc(88, 100, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F5F5F7';
    ctx.font = '600 28px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('REC  [4K]  1/125  F2.8', 118, 110);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#9CA3AF';
    ctx.fillText('BATT 98%', W - 76, 110);
  } else if (template === 'film') {
    ctx.fillStyle = '#EAB308';
    ctx.font = '600 26px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('VP-COLOR 400   35MM', 110, 104);
    ctx.textAlign = 'right';
    ctx.fillText(`${name1.toUpperCase()} + ${name2.toUpperCase()}`, W - 110, 104);
  } else if (template === 'boarding-pass') {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 30px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('BOARDING PASS', 56, 72);
    ctx.font = '600 22px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.fillText('VIRTUAL PHOTOBOOTH AIRLINES • FLT VP04', 56, 116);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 40px monospace';
    ctx.fillText(routeText, W - 56, 104);
  } else if (template === 'soft-mono') {
    ctx.fillStyle = '#222222';
    ctx.font = '600 40px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${name1} & ${name2}`, W / 2, 118);
    ctx.fillStyle = '#666666';
    ctx.font = '500 20px monospace';
    ctx.fillText('ARCHIVE EDITION • 4 FRAMES', W / 2, 158);
  } else if (template === 'cover-couple') {
    ctx.fillStyle = '#E63946';
    ctx.font = '900 74px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('TOGETHER', W / 2, 126);
    ctx.fillStyle = '#222222';
    ctx.font = '600 20px monospace';
    ctx.fillText(`THE LONG-DISTANCE ISSUE  •  ${dateTime}`, W / 2, 166);
  } else if (template === 'on-call') {
    // Green connected dot + call header
    ctx.fillStyle = '#34D399';
    ctx.beginPath();
    ctx.arc(76, 102, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 30px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${name1} & ${name2}`, 102, 112);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#9CA3AF';
    ctx.font = '500 24px monospace';
    ctx.fillText(`${code1} ↔ ${code2}`, W - 64, 112);
  }

  // Draw the 4 paired photos
  const startY = 200;
  const sideMargin = template === 'film' ? 105 : 64;
  const frameW = W - sideMargin * 2;
  const frameH = 425;
  const gapY = 34;

  for (let i = 0; i < 4; i++) {
    const pair = loadedPairs[i];
    if (!pair) continue;

    const fy = startY + i * (frameH + gapY);
    const halfGap = 8;
    const halfW = (frameW - halfGap) / 2;

    // Frame shadow / backing
    ctx.save();
    if (template === 'four-cut' || template === 'cover-couple' || template === 'soft-mono') {
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, sideMargin - 8, fy - 8, frameW + 16, frameH + 16, 14);
      ctx.fill();
    } else if (template === 'on-call') {
      ctx.fillStyle = '#2B2F3A';
      drawRoundedRect(ctx, sideMargin - 4, fy - 4, frameW + 8, frameH + 8, 20);
      ctx.fill();
    }
    ctx.restore();

    // Left photo (host) & Right photo (guest)
    drawCoverImage(ctx, pair.hostImg, sideMargin, fy, halfW, frameH, effectiveFilter);
    drawCoverImage(
      ctx,
      pair.guestImg,
      sideMargin + halfW + halfGap,
      fy,
      halfW,
      frameH,
      effectiveFilter
    );

    // Template-specific per-frame details
    if (template === 'digicam') {
      ctx.fillStyle = '#FF9F1C';
      ctx.font = '600 20px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`'26  0${i + 1}`, sideMargin + frameW - 16, fy + frameH - 18);
    } else if (template === 'film') {
      // Sprockets on left & right
      ctx.fillStyle = '#FFF7F2';
      for (let s = 0; s < 5; s++) {
        const sy = fy + 24 + s * 86;
        drawRoundedRect(ctx, 26, sy, 46, 32, 6);
        ctx.fill();
        drawRoundedRect(ctx, W - 72, sy, 46, 32, 6);
        ctx.fill();
      }
      ctx.fillStyle = '#EAB308';
      ctx.font = '600 20px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`0${i + 1}A`, sideMargin + 12, fy + frameH + 22);
    } else if (template === 'on-call') {
      // Subtle corner name pills on first frame
      if (i === 0) {
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        drawRoundedRect(ctx, sideMargin + 14, fy + frameH - 46, 150, 32, 16);
        ctx.fill();
        drawRoundedRect(ctx, sideMargin + halfW + halfGap + 14, fy + frameH - 46, 150, 32, 16);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '600 17px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(name1.slice(0, 14), sideMargin + 89, fy + frameH - 24);
        ctx.fillText(name2.slice(0, 14), sideMargin + halfW + halfGap + 89, fy + frameH - 24);
      }
    }
  }

  // Footer area (below 4th photo: ~2030 to 2440)
  const footerY = startY + 4 * frameH + 3 * gapY + 46;

  if (template === 'boarding-pass') {
    // Dashed tear line
    ctx.save();
    ctx.strokeStyle = '#E63946';
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(44, footerY);
    ctx.lineTo(W - 44, footerY);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#222222';
    ctx.font = '600 20px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`PASSENGER: ${ownerName.toUpperCase()}`, 64, footerY + 56);
    ctx.fillText(`WITH: ${(copyOwner === 'host' ? name2 : name1).toUpperCase()}`, 64, footerY + 90);

    ctx.textAlign = 'right';
    ctx.fillText(dateTime, W - 64, footerY + 56);
    ctx.fillStyle = '#E63946';
    ctx.fillText(routeText, W - 64, footerY + 90);

    ctx.fillStyle = '#222222';
    ctx.font = 'italic 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`"${displayCaption}"`, W / 2, footerY + 152);

    drawBarcode(ctx, 180, footerY + 185, W - 360, 68, '#222222', 29);
  } else if (template === 'on-call') {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '500 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`"${displayCaption}"`, W / 2, footerY + 48);

    ctx.fillStyle = '#9CA3AF';
    ctx.font = '500 20px monospace';
    ctx.fillText(`${ownerName}'s copy  •  ${dateTime}`, W / 2, footerY + 92);

    // Call control circles
    const btnY = footerY + 172;
    const centers = [W / 2 - 120, W / 2, W / 2 + 120];
    centers.forEach((cx, idx) => {
      ctx.fillStyle = idx === 1 ? '#E63946' : '#374151';
      ctx.beginPath();
      ctx.arc(cx, btnY, 34, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 18px sans-serif';
    ctx.fillText('MIC', centers[0], btnY + 6);
    ctx.fillText('END', centers[1], btnY + 6);
    ctx.fillText('CAM', centers[2], btnY + 6);
  } else {
    const isDark = template === 'digicam' || template === 'film';
    const primaryText = isDark ? '#FFF7F2' : '#222222';
    const mutedText = isDark ? 'rgba(255,247,242,0.72)' : 'rgba(34,34,34,0.65)';

    ctx.fillStyle = primaryText;
    ctx.font = 'italic 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`"${displayCaption}"`, W / 2, footerY + 54);

    ctx.fillStyle = template === 'soft-mono' ? '#222222' : '#FF6B81';
    ctx.font = '700 24px sans-serif';
    ctx.fillText(`${name1}  ♥  ${name2}`, W / 2, footerY + 114);

    ctx.fillStyle = mutedText;
    ctx.font = '500 20px monospace';
    ctx.fillText(
      `${dateTime}   •   ${ownerName}'s copy`,
      W / 2,
      footerY + 158
    );

    if (template === 'cover-couple') {
      drawBarcode(ctx, W - 260, footerY + 195, 196, 54, '#222222', 11);
      ctx.fillStyle = '#E63946';
      ctx.font = '700 20px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`${code1} ♥ ${code2}`, 64, footerY + 230);
    } else if (template === 'four-cut') {
      drawHeart(ctx, W / 2, footerY + 194, 24, '#E63946');
    }
  }
}
