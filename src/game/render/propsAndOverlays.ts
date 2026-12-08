import { ITEMS_META } from '../../shared/profiles';
import type {
  ItemAnim,
  OpponentVisual,
  ScreenBloodDrop,
  SideAnim
} from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeOutCubic(t: number): number {
  const c = clamp(t, 0, 1);
  return 1 - Math.pow(1 - c, 3);
}

function easeInOutQuad(t: number): number {
  const c = clamp(t, 0, 1);
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

export function drawVodkaDeskProp(
  g: CanvasRenderingContext2D,
  w: number,
  tableY: number,
  vodkaLeft: number,
  hovered: boolean,
  drinking: boolean
): void {
  const propScale = clamp(w / 720, 0.68, 1);
  const bx = Math.max(40, w * 0.095);
  const by = tableY + 72;

  g.save();
  g.translate(bx, by);
  g.scale(propScale, propScale);
  g.translate(-bx, -by);
  if (hovered) {
    g.strokeStyle = 'rgba(110, 231, 183, 0.55)';
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(bx + 8, by + 16, 48, 17, 0, 0, Math.PI * 2);
    g.stroke();
  }

  // Contact shadows
  g.fillStyle = 'rgba(0,0,0,0.55)';
  g.beginPath();
  g.ellipse(bx - 10, by + 16, 32, 11, 0, 0, Math.PI * 2);
  g.ellipse(bx + 35, by + 22, 17, 6.5, 0, 0, Math.PI * 2);
  g.fill();

  const liquidRatio = clamp(vodkaLeft / 6, 0, 1);
  g.save();
  g.translate(bx - 10, by + 12);

  // Glass bottle silhouette
  g.fillStyle = 'rgba(182, 222, 212, 0.2)';
  g.strokeStyle = 'rgba(210, 245, 235, 0.52)';
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(-17, 0);
  g.lineTo(-17, -58);
  g.quadraticCurveTo(-17, -74, -7, -82);
  g.lineTo(-7, -106);
  g.lineTo(7, -106);
  g.lineTo(7, -82);
  g.quadraticCurveTo(17, -74, 17, -58);
  g.lineTo(17, 0);
  g.closePath();
  g.fill();
  g.stroke();

  if (liquidRatio > 0) {
    const lh = 58 * liquidRatio;
    g.fillStyle = 'rgba(218, 248, 242, 0.28)';
    g.fillRect(-15, -lh, 30, lh);
    // Liquid meniscus highlight
    g.strokeStyle = 'rgba(240, 255, 252, 0.45)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(-15, -lh);
    g.lineTo(15, -lh);
    g.stroke();
  }

  // Red foil seal & cap
  g.fillStyle = '#9e2b22';
  g.fillRect(-8, -112, 16, 9);

  // Vintage worn label
  g.fillStyle = '#e8dcc8';
  g.fillRect(-14, -52, 28, 32);
  g.strokeStyle = '#8f2920';
  g.lineWidth = 1;
  g.strokeRect(-12, -50, 24, 28);
  g.fillStyle = '#822018';
  g.font = '700 7px Oswald, sans-serif';
  g.textAlign = 'center';
  g.fillText('УДАЧА', 0, -38);
  g.fillStyle = '#1f1c19';
  g.font = '700 8px "JetBrains Mono", monospace';
  g.fillText('40°', 0, -26);

  // Specular streak
  g.strokeStyle = 'rgba(255,255,255,0.44)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(-11, -56);
  g.lineTo(-11, -8);
  g.stroke();
  g.restore();

  // Faceted shot glass
  if (!drinking) {
    g.save();
    g.translate(bx + 35, by + 20);
    g.fillStyle = 'rgba(205, 235, 230, 0.24)';
    g.strokeStyle = 'rgba(225, 250, 245, 0.58)';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(-11.5, -24);
    g.lineTo(11.5, -24);
    g.lineTo(8.5, 0);
    g.lineTo(-8.5, 0);
    g.closePath();
    g.fill();
    g.stroke();

    if (vodkaLeft > 0) {
      g.fillStyle = 'rgba(225, 252, 250, 0.36)';
      g.beginPath();
      g.moveTo(-9.5, -17);
      g.lineTo(9.5, -17);
      g.lineTo(7.5, -2);
      g.lineTo(-7.5, -2);
      g.closePath();
      g.fill();
    }
    g.restore();
  }

  if (hovered) {
    g.font = '600 12px Manrope, sans-serif';
    g.fillStyle = '#d6fff0';
    g.textAlign = 'center';
    g.fillText('Водка «Удача 40°»', bx + 8, by - 110);
  }
  g.restore();
}

export function drawSmokeDeskProp(
  g: CanvasRenderingContext2D,
  w: number,
  tableY: number,
  hovered: boolean
): void {
  const propScale = clamp(w / 720, 0.68, 1);
  const sx = Math.min(w - 46, w * 0.905);
  const sy = tableY + 76;

  g.save();
  g.translate(sx, sy);
  g.scale(propScale, propScale);
  g.translate(-sx, -sy);
  if (hovered) {
    g.strokeStyle = 'rgba(245, 175, 95, 0.55)';
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(sx + 6, sy + 14, 56, 18, 0, 0, Math.PI * 2);
    g.stroke();
  }

  g.fillStyle = 'rgba(0,0,0,0.52)';
  g.beginPath();
  g.ellipse(sx, sy + 14, 48, 13, 0, 0, Math.PI * 2);
  g.fill();

  // Heavy glass ashtray
  g.save();
  g.translate(sx - 24, sy + 10);
  g.fillStyle = 'rgba(64, 68, 72, 0.72)';
  g.strokeStyle = 'rgba(190, 195, 200, 0.42)';
  g.lineWidth = 1.5;
  g.beginPath();
  g.ellipse(0, 0, 23, 10.5, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.fillStyle = '#423f3d';
  g.beginPath();
  g.ellipse(0, 1, 15, 5.8, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#d9cfc0';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(-6, 1);
  g.lineTo(10, -4);
  g.stroke();
  g.strokeStyle = '#c47b3b';
  g.beginPath();
  g.moveTo(5, -2.5);
  g.lineTo(10, -4);
  g.stroke();
  g.restore();

  // Pack of cigarettes
  g.save();
  g.translate(sx + 16, sy - 4);
  g.rotate(0.14);
  g.fillStyle = '#8b241e';
  g.strokeStyle = '#240b09';
  g.lineWidth = 1.4;
  g.beginPath();
  g.roundRect(-16, -24, 30, 42, 3);
  g.fill();
  g.stroke();
  g.fillStyle = '#ece3d5';
  g.fillRect(-15, -10, 28, 12);
  g.fillStyle = '#d4a359';
  g.fillRect(-6, -33, 5, 10);
  g.fillStyle = '#f2ece2';
  g.fillRect(-6, -26, 5, 4);
  g.restore();

  // Brass Zippo lighter
  g.save();
  g.translate(sx + 44, sy + 6);
  g.rotate(-0.18);
  const brGrad = g.createLinearGradient(-8, -16, 8, 12);
  brGrad.addColorStop(0, '#e3be76');
  brGrad.addColorStop(0.5, '#9e7a3c');
  brGrad.addColorStop(1, '#5e451e');
  g.fillStyle = brGrad;
  g.strokeStyle = '#291e0c';
  g.lineWidth = 1.2;
  g.beginPath();
  g.roundRect(-8, -15, 16, 26, 2);
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(-8, -5);
  g.lineTo(8, -5);
  g.stroke();
  g.restore();

  if (hovered) {
    g.font = '600 12px Manrope, sans-serif';
    g.fillStyle = '#ffe5c2';
    g.textAlign = 'center';
    g.fillText('Закурить', sx + 4, sy - 44);
  }
  g.restore();
}

export function drawOpponentBadge(
  g: CanvasRenderingContext2D,
  opp: OpponentVisual,
  x: number,
  y: number,
  s: number,
  isTurn: boolean,
  isHover: boolean,
  targetMode: 'none' | 'shoot' | 'handcuffs' | 'adrenaline',
  compact = false
): void {
  g.save();
  const displayName = compact ? opp.shortName : opp.name;
  const fontSize = compact ? 11 : Math.round(13 * Math.max(0.84, s));
  g.font = `600 ${fontSize}px Manrope, sans-serif`;
  const tw = g.measureText(displayName).width;
  const bw = Math.max(tw + (compact ? 16 : 28), compact ? 86 : 118);
  const hasCuffs = opp.cuffedTurns > 0 && opp.alive;
  const bh = hasCuffs ? (compact ? 44 : 50) : compact ? 35 : 40;
  const bx = x - bw / 2;
  const by = y - bh / 2;

  const hoverBg =
    targetMode === 'handcuffs'
      ? 'rgba(51, 65, 85, 0.94)'
      : targetMode === 'adrenaline'
      ? 'rgba(20, 83, 45, 0.94)'
      : 'rgba(138, 28, 22, 0.92)';

  g.fillStyle = !opp.alive
    ? 'rgba(14, 12, 14, 0.72)'
    : isHover
    ? hoverBg
    : 'rgba(12, 10, 12, 0.88)';
  g.strokeStyle = !opp.alive
    ? 'rgba(110, 100, 96, 0.28)'
    : isTurn
    ? 'rgba(235, 190, 112, 0.9)'
    : isHover
    ? '#fca5a5'
    : 'rgba(202, 158, 92, 0.34)';
  g.lineWidth = isTurn || isHover ? 1.8 : 1;

  g.beginPath();
  g.roundRect(bx, by, bw, bh, 6);
  g.fill();
  g.stroke();

  g.fillStyle = opp.alive ? '#f4eadc' : '#7a726d';
  g.textAlign = 'center';
  g.textBaseline = 'top';
  g.fillText(displayName, x, by + (compact ? 4 : 5));

  if (opp.alive) {
    // Draw crisp vector vitality sockets (filled crimson hearts + hollow sockets) + item count
    const heartGap = compact ? 10.5 : 13;
    const totalHeartsW = (opp.maxHp - 1) * heartGap;
    const hasItems = opp.items.length > 0;
    const startX = x - totalHeartsW / 2 - (hasItems ? (compact ? 13 : 18) : 0);
    const hy = by + (compact ? 23 : 28);
    const hs = compact ? 0.82 : 1;
    for (let i = 0; i < opp.maxHp; i++) {
      const hx = startX + i * heartGap;
      const filled = i < opp.hp;
      g.save();
      g.translate(hx, hy);
      g.scale(hs, hs);
      g.beginPath();
      g.moveTo(0, 4.2);
      g.bezierCurveTo(-5.5, 0.5, -5.8, -4.2, -2.6, -4.4);
      g.bezierCurveTo(-0.9, -4.5, 0, -2.9, 0, -1.9);
      g.bezierCurveTo(0, -2.9, 0.9, -4.5, 2.6, -4.4);
      g.bezierCurveTo(5.8, -4.2, 5.5, 0.5, 0, 4.2);
      g.closePath();
      if (filled) {
        g.fillStyle = '#e85549';
        g.fill();
      } else {
        g.strokeStyle = 'rgba(232, 85, 73, 0.45)';
        g.lineWidth = 1.2;
        g.stroke();
      }
      g.restore();
    }
    if (hasItems) {
      g.font = `700 ${compact ? 9 : 11}px "JetBrains Mono", monospace`;
      g.fillStyle = '#c9b9a6';
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.fillText(`${opp.items.length} пр.`, startX + totalHeartsW + (compact ? 7 : 10), hy + 0.5);
      g.textAlign = 'center';
      g.textBaseline = 'top';
    }

    if (hasCuffs) {
      g.font = '700 10px Manrope, sans-serif';
      g.fillStyle = '#cbd5e1';
      g.fillText('В НАРУЧНИКАХ', x, by + 36);
    }
  } else {
    g.fillStyle = '#8f847d';
    g.font = '700 10px Oswald, sans-serif';
    g.fillText('ВЫБЫЛ', x, by + 23);
  }
  g.restore();
}

export function drawTargetReticle(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  hovered: boolean,
  time: number,
  driftX: number,
  driftY: number,
  mode: 'none' | 'shoot' | 'handcuffs' | 'adrenaline'
): void {
  const rx = x + driftX * (hovered ? 1.0 : 0.42);
  const ry = y + driftY * (hovered ? 1.0 : 0.42);
  const r = (hovered ? 35 : 28) * s + Math.sin(time * 7.5) * 2.8;

  const color =
    mode === 'handcuffs'
      ? hovered
        ? '#cbd5e1'
        : 'rgba(148, 163, 184, 0.72)'
      : mode === 'adrenaline'
      ? hovered
        ? '#4ade80'
        : 'rgba(74, 222, 128, 0.72)'
      : hovered
      ? '#f04b3e'
      : 'rgba(235, 190, 112, 0.72)';

  g.save();
  g.translate(rx, ry);
  g.strokeStyle = color;
  g.lineWidth = hovered ? 2.4 : 1.6;

  g.beginPath();
  g.arc(0, 0, r, 0, Math.PI * 2);
  g.stroke();

  const gap = r * 0.42;
  const ext = r * 1.32;
  g.beginPath();
  g.moveTo(-ext, 0);
  g.lineTo(-gap, 0);
  g.moveTo(gap, 0);
  g.lineTo(ext, 0);
  g.moveTo(0, -ext);
  g.lineTo(0, -gap);
  g.moveTo(0, gap);
  g.lineTo(0, ext);
  g.stroke();

  if (hovered) {
    g.fillStyle = color;
    g.beginPath();
    g.arc(0, 0, 3.2, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

export function drawSpeechBubble(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  canvasW: number
): void {
  g.save();
  g.font = '600 13px Manrope, sans-serif';
  const padX = 12;
  const tw = g.measureText(text).width;
  const bw = Math.min(canvasW - 24, tw + padX * 2);
  const bh = 28;
  const clampedX = clamp(x, bw / 2 + 10, canvasW - bw / 2 - 10);
  const by = Math.max(12, y - bh / 2);

  g.fillStyle = 'rgba(244, 236, 222, 0.96)';
  g.strokeStyle = 'rgba(34, 24, 18, 0.85)';
  g.lineWidth = 1.5;

  g.beginPath();
  g.roundRect(clampedX - bw / 2, by, bw, bh, 8);
  g.fill();
  g.stroke();

  const tipX = clamp(x, clampedX - bw / 2 + 14, clampedX + bw / 2 - 14);
  g.beginPath();
  g.moveTo(tipX - 6, by + bh);
  g.lineTo(tipX, by + bh + 7);
  g.lineTo(tipX + 6, by + bh);
  g.closePath();
  g.fill();

  g.fillStyle = '#181210';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, clampedX, by + bh / 2, bw - 16);
  g.restore();
}

export function drawItemActionOverlay(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  tableY: number,
  anim: ItemAnim,
  opponents: OpponentVisual[],
  time: number
): void {
  const p = clamp(anim.time / anim.dur, 0, 1);

  if (anim.item === 'handcuffs') {
    // Steel cuffs arc from actor to target wrists and snap shut!
    const actorOpp = opponents.find(o => o.id === anim.actorId);
    const targetOpp = opponents.find(o => o.id === anim.targetId);
    const startX = actorOpp ? actorOpp.screenX : w * 0.5;
    const startY = actorOpp ? actorOpp.screenY - 12 : h * 0.88;
    const endX = targetOpp ? targetOpp.screenX : w * 0.5;
    const endY = targetOpp ? targetOpp.screenY + 12 : h * 0.82;

    const flight = easeOutCubic(Math.min(1, p * 1.45));
    const cx = lerp(startX, endX, flight);
    const cy = lerp(startY, endY, flight) - Math.sin(flight * Math.PI) * 90;
    const rot = (1 - flight) * 5.2;

    g.save();
    g.translate(cx, cy);
    g.rotate(rot);
    const sc = lerp(1.25, 0.9, flight);
    g.scale(sc, sc);
    g.strokeStyle = '#cbd5e1';
    g.lineWidth = 4.5;
    g.beginPath();
    g.arc(-18, 0, 13, 0, Math.PI * 2);
    g.arc(18, 0, 13, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(-5, 0);
    g.lineTo(5, 0);
    g.stroke();
    g.restore();
    return;
  }

  if (anim.item === 'magnifier' && anim.isLocalPlayer) {
    // Ornate brass magnifying glass sweeps over the revolver in center table
    const lift = p < 0.25 ? easeOutCubic(p / 0.25) : p > 0.78 ? 1 - easeInOutQuad((p - 0.78) / 0.22) : 1;
    const lx = lerp(w * 0.75, w * 0.5, lift);
    const ly = lerp(h * 1.05, tableY + 34, lift);

    g.save();
    g.translate(lx, ly);

    // Handle
    g.strokeStyle = '#4a2b17';
    g.lineWidth = 14;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(42, 42);
    g.lineTo(106, 106);
    g.stroke();

    // Magnified interior view of chamber
    g.fillStyle = anim.peekResult === 'live' ? 'rgba(65, 18, 12, 0.92)' : 'rgba(12, 22, 32, 0.92)';
    g.beginPath();
    g.arc(0, 0, 56, 0, Math.PI * 2);
    g.fill();

    if (anim.peekResult === 'live') {
      // Gleaming brass cartridge base & copper primer!
      const bGrad = g.createRadialGradient(-10, -10, 4, 0, 0, 34);
      bGrad.addColorStop(0, '#fce08b');
      bGrad.addColorStop(0.6, '#b8832a');
      bGrad.addColorStop(1, '#5e3d0c');
      g.fillStyle = bGrad;
      g.beginPath();
      g.arc(0, 0, 32, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#c86442';
      g.beginPath();
      g.arc(0, 0, 12, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ffd5d0';
      g.font = '700 13px Oswald, sans-serif';
      g.textAlign = 'center';
      g.fillText('БОЕВОЙ', 0, 46);
    } else if (anim.peekResult === 'blank') {
      g.fillStyle = '#070b10';
      g.beginPath();
      g.arc(0, 0, 26, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(125, 211, 252, 0.45)';
      g.lineWidth = 2;
      g.stroke();
      g.fillStyle = '#bae6fd';
      g.font = '700 13px Oswald, sans-serif';
      g.textAlign = 'center';
      g.fillText('ПУСТО', 0, 46);
    }

    // Brass rim & lens sheen
    const rimGrad = g.createLinearGradient(-56, -56, 56, 56);
    rimGrad.addColorStop(0, '#f0cc7e');
    rimGrad.addColorStop(0.5, '#9c7330');
    rimGrad.addColorStop(1, '#4f3812');
    g.strokeStyle = rimGrad;
    g.lineWidth = 7;
    g.beginPath();
    g.arc(0, 0, 56, 0, Math.PI * 2);
    g.stroke();

    g.strokeStyle = 'rgba(255,255,255,0.28)';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(0, 0, 46, -2.5, -1.5);
    g.stroke();
    g.restore();
    return;
  }

  if (anim.item === 'hacksaw') {
    // Steel hacksaw rasping back and forth over the revolver center!
    const gx = w * 0.5;
    const gy = tableY + 46;
    const strokeOsc = Math.sin(time * 38) * 26;
    g.save();
    g.translate(gx + strokeOsc, gy - 14);
    g.rotate(-0.18);

    // Saw frame
    g.strokeStyle = '#9aa4b2';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(-48, 8);
    g.lineTo(-48, -24);
    g.lineTo(44, -24);
    g.lineTo(44, 8);
    g.stroke();
    // Serrated blade
    g.strokeStyle = '#dce4ee';
    g.lineWidth = 2.6;
    g.beginPath();
    g.moveTo(-48, 8);
    g.lineTo(44, 8);
    g.stroke();
    // Wooden handle
    g.fillStyle = '#6b361a';
    g.fillRect(42, -16, 26, 26);
    g.restore();
    return;
  }

  if (anim.item === 'inverter') {
    // Electric polarity arc across revolver cylinder
    const gx = w * 0.5;
    const gy = tableY + 52;
    const intensity = Math.sin(p * Math.PI);
    g.save();
    const glow = g.createRadialGradient(gx, gy, 4, gx, gy, 62);
    glow.addColorStop(0, `rgba(56, 189, 248, ${0.65 * intensity})`);
    glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    g.fillStyle = glow;
    g.beginPath();
    g.arc(gx, gy, 62, 0, Math.PI * 2);
    g.fill();

    // Crackling arcs
    g.strokeStyle = `rgba(186, 230, 253, ${intensity})`;
    g.lineWidth = 2.2;
    for (let k = 0; k < 3; k++) {
      g.beginPath();
      g.moveTo(gx - 38, gy + (k - 1) * 10);
      for (let step = 1; step <= 5; step++) {
        g.lineTo(
          gx - 38 + step * 15,
          gy + (Math.random() - 0.5) * 24
        );
      }
      g.stroke();
    }
    g.restore();
    return;
  }

  if (anim.item === 'beer') {
    // Dark amber beer bottle swig + eject label
    const lift = p < 0.35 ? easeOutCubic(p / 0.35) : p > 0.72 ? 1 - easeInOutQuad((p - 0.72) / 0.28) : 1;
    const bx = lerp(w * 0.22, w * 0.45, lift);
    const by = lerp(h * 1.05, h * 0.66, lift);
    const tilt = p > 0.28 && p < 0.72 ? easeInOutQuad((p - 0.28) / 0.44) * 1.05 : 0;

    g.save();
    g.translate(bx, by);
    g.rotate(tilt);
    g.fillStyle = '#4a250c';
    g.strokeStyle = '#1f0d03';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-20, 44);
    g.lineTo(-20, -20);
    g.quadraticCurveTo(-20, -40, -9, -52);
    g.lineTo(-9, -86);
    g.lineTo(9, -86);
    g.lineTo(9, -52);
    g.quadraticCurveTo(20, -40, 20, -20);
    g.lineTo(20, 44);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = '#d4a147';
    g.fillRect(-17, -14, 34, 30);
    g.restore();
    return;
  }

  if (anim.item === 'adrenaline' && anim.stolenItem) {
    // Green adrenaline pulse + stolen item badge flying from victim to actor
    const targetOpp = opponents.find(o => o.id === anim.targetId);
    const actorOpp = opponents.find(o => o.id === anim.actorId);
    const sx = targetOpp ? targetOpp.screenX : w * 0.5;
    const sy = targetOpp ? targetOpp.headY + 24 : h * 0.45;
    const ex = actorOpp ? actorOpp.screenX : w * 0.5;
    const ey = actorOpp ? actorOpp.screenY - 10 : h * 0.88;
    const e = easeInOutQuad(p);
    const ix = lerp(sx, ex, e);
    const iy = lerp(sy, ey, e) - Math.sin(e * Math.PI) * 65;

    g.save();
    g.fillStyle = 'rgba(16, 48, 28, 0.92)';
    g.strokeStyle = '#4ade80';
    g.lineWidth = 2;
    g.beginPath();
    g.roundRect(ix - 56, iy - 16, 112, 32, 6);
    g.fill();
    g.stroke();
    g.fillStyle = '#dcfce7';
    g.font = '700 12px Oswald, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(ITEMS_META[anim.stolenItem].name.toUpperCase(), ix, iy);
    g.restore();
  }
}

export function drawSideActionOverlay(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  sa: SideAnim,
  time: number
): void {
  const p = clamp(sa.time / sa.dur, 0, 1);

  if (sa.kind === 'vodka') {
    let lift = 0;
    let tilt = 0;
    if (p < 0.35) {
      lift = easeOutCubic(p / 0.35);
    } else if (p < 0.68) {
      lift = 1;
      tilt = easeInOutQuad((p - 0.35) / 0.33);
    } else {
      lift = 1 - easeInOutQuad((p - 0.68) / 0.32);
      tilt = 1 - easeInOutQuad((p - 0.68) / 0.32);
    }

    const gx = lerp(w * 0.16, w * 0.48, lift);
    const gy = lerp(h * 0.96, h * 0.64, lift);

    g.save();
    g.translate(gx, gy);
    g.rotate(tilt * 1.15);
    const sc = clamp(Math.min(w, h) / 360, 1.0, 1.55);
    g.scale(sc, sc);

    // Back fingers gripping behind glass
    g.fillStyle = '#9c7157';
    g.strokeStyle = '#3b2419';
    g.lineWidth = 1.8;
    for (const fy of [-10, 2, 13]) {
      g.beginPath();
      g.roundRect(-34, fy, 22, 11, 5);
      g.fill();
      g.stroke();
    }

    // Crystal faceted Russian shot glass (гранёный стаканчик)
    const glassGrad = g.createLinearGradient(-26, -42, 26, 24);
    glassGrad.addColorStop(0, 'rgba(220, 248, 244, 0.34)');
    glassGrad.addColorStop(0.5, 'rgba(175, 215, 212, 0.16)');
    glassGrad.addColorStop(1, 'rgba(225, 250, 246, 0.3)');
    g.fillStyle = glassGrad;
    g.strokeStyle = 'rgba(235, 255, 250, 0.78)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-25, -42);
    g.lineTo(25, -42);
    g.lineTo(18.5, 24);
    g.lineTo(-18.5, 24);
    g.closePath();
    g.fill();
    g.stroke();

    // Thick heavy glass base
    g.fillStyle = 'rgba(215, 245, 240, 0.38)';
    g.beginPath();
    g.moveTo(-19.5, 13);
    g.lineTo(19.5, 13);
    g.lineTo(18.5, 24);
    g.lineTo(-18.5, 24);
    g.closePath();
    g.fill();

    // Liquid vodka slosh inside
    const liq = Math.max(0, 1 - tilt * 1.15);
    if (liq > 0.05) {
      const topY = lerp(12, -29, liq);
      const wave = Math.sin(time * 9) * 2.2;
      g.fillStyle = 'rgba(225, 255, 252, 0.44)';
      g.beginPath();
      g.moveTo(-21, topY + wave);
      g.quadraticCurveTo(0, topY - wave, 21, topY + wave);
      g.lineTo(18, 13);
      g.lineTo(-18, 13);
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      g.lineWidth = 1.3;
      g.beginPath();
      g.moveTo(-21, topY + wave);
      g.quadraticCurveTo(0, topY - wave, 21, topY + wave);
      g.stroke();
    }

    // Vertical crystal cut facets & rim reflection
    g.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    g.lineWidth = 1.4;
    for (const fx of [-13, -4, 5, 14]) {
      g.beginPath();
      g.moveTo(fx, -34);
      g.lineTo(fx * 0.78, 13);
      g.stroke();
    }
    g.strokeStyle = 'rgba(255, 255, 255, 0.7)';
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(0, -42, 25, 4.2, 0, 0, Math.PI * 2);
    g.stroke();

    // Shaded thumb wrapping front of glass
    const thumbGrad = g.createLinearGradient(-32, -8, -10, 18);
    thumbGrad.addColorStop(0, '#d5a88b');
    thumbGrad.addColorStop(1, '#9c6e53');
    g.fillStyle = thumbGrad;
    g.strokeStyle = '#3b2419';
    g.lineWidth = 1.8;
    g.beginPath();
    g.ellipse(-20, 4, 14, 9.5, -0.35, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.restore();
    return;
  }

  // Cigarette + Zippo lighter flame
  const showCig =
    p < 0.18 ? easeOutCubic(p / 0.18) : p > 0.82 ? 1 - easeInOutQuad((p - 0.82) / 0.18) : 1;
  const inhaleGlow = p > 0.3 && p < 0.62 ? Math.sin(((p - 0.3) / 0.32) * Math.PI) : 0;

  const cx = lerp(w * 0.84, w * 0.6, showCig);
  const cy = lerp(h * 1.06, h * 0.74, showCig);

  g.save();
  g.translate(cx, cy);
  g.rotate(-0.34);

  g.fillStyle = '#c4987b';
  g.strokeStyle = '#3b2419';
  g.lineWidth = 2;
  g.beginPath();
  g.ellipse(42, 16, 26, 13, 0.25, 0, Math.PI * 2);
  g.fill();
  g.stroke();

  g.fillStyle = '#c9823c';
  g.fillRect(24, -6, 36, 12);
  g.fillStyle = '#efe9df';
  g.fillRect(-52, -6, 76, 12);
  g.fillStyle = '#4a4643';
  g.fillRect(-62, -6, 10, 12);

  const emberIntensity = 0.55 + inhaleGlow * 0.45;
  g.fillStyle = `rgba(255, ${Math.round(90 + inhaleGlow * 100)}, 20, ${emberIntensity})`;
  g.fillRect(-56, -6, 7, 12);

  const eRad = 18 + inhaleGlow * 28;
  const eg = g.createRadialGradient(-55, 0, 2, -55, 0, eRad);
  eg.addColorStop(0, `rgba(255, 190, 70, ${0.7 + inhaleGlow * 0.3})`);
  eg.addColorStop(0.5, `rgba(255, 80, 15, ${0.35 + inhaleGlow * 0.35})`);
  eg.addColorStop(1, 'rgba(255, 50, 0, 0)');
  g.fillStyle = eg;
  g.beginPath();
  g.arc(-55, 0, eRad, 0, Math.PI * 2);
  g.fill();
  g.restore();

  if (p > 0.08 && p < 0.52) {
    const lp = p < 0.2 ? (p - 0.08) / 0.12 : p > 0.4 ? 1 - (p - 0.4) / 0.12 : 1;
    const lx = w * 0.53;
    const ly = lerp(h * 1.1, h * 0.8, easeOutCubic(lp));

    g.save();
    g.translate(lx, ly);
    g.fillStyle = '#b48c46';
    g.strokeStyle = '#2d200a';
    g.lineWidth = 2;
    g.beginPath();
    g.roundRect(-18, 0, 36, 56, 4);
    g.fill();
    g.stroke();

    g.save();
    g.translate(-18, 0);
    g.rotate(-1.9);
    g.fillStyle = '#997434';
    g.fillRect(0, -18, 36, 18);
    g.strokeRect(0, -18, 36, 18);
    g.restore();

    g.fillStyle = '#757b84';
    g.fillRect(-10, -16, 20, 16);

    if (p > 0.21) {
      const flH = 34 + Math.sin(time * 42) * 5;
      const flSway = Math.sin(time * 28) * 3;
      const fg = g.createRadialGradient(flSway, -28, 3, flSway, -28, 52);
      fg.addColorStop(0, 'rgba(255, 220, 120, 0.7)');
      fg.addColorStop(1, 'rgba(255, 110, 20, 0)');
      g.fillStyle = fg;
      g.beginPath();
      g.arc(flSway, -28, 52, 0, Math.PI * 2);
      g.fill();

      g.fillStyle = '#ff9922';
      g.beginPath();
      g.moveTo(0, -16);
      g.quadraticCurveTo(-11, -28, flSway, -16 - flH);
      g.quadraticCurveTo(11, -28, 0, -16);
      g.fill();

      g.fillStyle = '#fff5cc';
      g.beginPath();
      g.moveTo(0, -17);
      g.quadraticCurveTo(-5, -24, flSway * 0.5, -17 - flH * 0.55);
      g.quadraticCurveTo(5, -24, 0, -17);
      g.fill();
    }
    g.restore();
  }
}

/**
 * Draws realistic dark arterial blood splatters & wet gravity drips on the viewer's screen edges
 * when the local player has taken damage.
 */
export function drawScreenBloodOverlay(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  drops: ScreenBloodDrop[]
): void {
  if (drops.length === 0) return;
  g.save();
  for (const d of drops) {
    if (d.alpha <= 0.01) continue;
    const cx = d.x * w;
    const cy = d.y * h;

    // Gravity drip trail
    if (d.dripLen > 1) {
      const dripGrad = g.createLinearGradient(cx, cy, cx, cy + d.dripLen);
      dripGrad.addColorStop(0, `rgba(110, 6, 10, ${d.alpha * 0.85})`);
      dripGrad.addColorStop(0.85, `rgba(82, 4, 7, ${d.alpha * 0.92})`);
      dripGrad.addColorStop(1, `rgba(138, 12, 16, ${d.alpha})`);
      g.strokeStyle = dripGrad;
      g.lineWidth = Math.max(2, d.r * 0.34);
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.sin(d.seed * 7) * 2.5, cy + d.dripLen);
      g.stroke();

      // Heavy tear bead at tip of drip
      g.fillStyle = `rgba(128, 9, 13, ${d.alpha})`;
      g.beginPath();
      g.arc(cx + Math.sin(d.seed * 7) * 2.5, cy + d.dripLen, Math.max(2.2, d.r * 0.28), 0, Math.PI * 2);
      g.fill();
    }

    // Irregular coagulating arterial blot
    const blotGrad = g.createRadialGradient(cx, cy, d.r * 0.15, cx, cy, d.r);
    blotGrad.addColorStop(0, `rgba(128, 10, 14, ${d.alpha * 0.92})`);
    blotGrad.addColorStop(0.65, `rgba(84, 5, 8, ${d.alpha * 0.85})`);
    blotGrad.addColorStop(1, `rgba(48, 2, 4, 0)`);
    g.fillStyle = blotGrad;
    g.beginPath();
    g.ellipse(cx, cy, d.r, d.r * (0.78 + (d.seed % 0.4)), d.seed * Math.PI, 0, Math.PI * 2);
    g.fill();

    // Wet specular catchlight
    g.fillStyle = `rgba(255, 200, 195, ${d.alpha * 0.25})`;
    g.beginPath();
    g.ellipse(cx - d.r * 0.22, cy - d.r * 0.22, d.r * 0.18, d.r * 0.1, -0.5, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}
