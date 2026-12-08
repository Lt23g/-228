import type { InjuryType } from '../../shared/types';
import type { OpponentVisual } from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Draws realistic multi-layered hematomas, swollen black eyes, split lips,
 * nosebleeds, jagged cuts, and wet specular blood trickles on a character's face.
 * Coordinates are in head-local space (center 0,0; radius ~26x33 * s).
 */
export function drawCharacterInjuries(
  g: CanvasRenderingContext2D,
  injuries: InjuryType[],
  bloodLevel: number,
  s: number,
  time: number
): void {
  if (injuries.length === 0 && bloodLevel <= 0.01) return;

  g.save();

  // 1. Bruises & hematomas (underneath blood cuts)
  for (const inj of injuries) {
    if (inj === 'blackEyeL' || inj === 'blackEyeR') {
      const ex = inj === 'blackEyeL' ? -10.5 * s : 10.5 * s;
      const ey = -2 * s;
      // Outer sickly ochre/greenish-yellow bruise perimeter
      const outer = g.createRadialGradient(ex, ey + 2 * s, 2 * s, ex, ey + 2 * s, 12.5 * s);
      outer.addColorStop(0, 'rgba(54, 18, 48, 0.85)');
      outer.addColorStop(0.55, 'rgba(38, 28, 62, 0.68)');
      outer.addColorStop(0.82, 'rgba(116, 98, 44, 0.36)');
      outer.addColorStop(1, 'rgba(116, 98, 44, 0)');
      g.fillStyle = outer;
      g.beginPath();
      g.ellipse(ex, ey + 2 * s, 11.5 * s, 8.8 * s, inj === 'blackEyeL' ? -0.15 : 0.15, 0, Math.PI * 2);
      g.fill();

      // Puffy lower eyelid ridge
      g.strokeStyle = 'rgba(42, 14, 34, 0.65)';
      g.lineWidth = 1.6 * s;
      g.beginPath();
      g.arc(ex, ey + 2.5 * s, 6.2 * s, 0.15 * Math.PI, 0.85 * Math.PI);
      g.stroke();
    } else if (inj === 'bruiseJaw') {
      const bg = g.createRadialGradient(13 * s, 14 * s, 2 * s, 13 * s, 14 * s, 11 * s);
      bg.addColorStop(0, 'rgba(58, 22, 46, 0.72)');
      bg.addColorStop(0.6, 'rgba(48, 34, 66, 0.45)');
      bg.addColorStop(1, 'rgba(108, 92, 42, 0)');
      g.fillStyle = bg;
      g.beginPath();
      g.ellipse(13 * s, 14 * s, 10 * s, 8 * s, 0.3, 0, Math.PI * 2);
      g.fill();
    }
  }

  // 2. Cuts, lacerations, nosebleed & wet arterial blood trickles
  const wetPulse = 0.85 + Math.sin(time * 2.2) * 0.12;
  for (const inj of injuries) {
    if (inj === 'cheekCut') {
      // Jagged cheek laceration with dark coagulated rim & wet crimson center
      g.strokeStyle = 'rgba(48, 4, 6, 0.92)';
      g.lineWidth = 2.6 * s;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(8 * s, 4 * s);
      g.lineTo(14 * s, 9 * s);
      g.lineTo(18 * s, 12 * s);
      g.stroke();

      g.strokeStyle = `rgba(148, 12, 16, ${wetPulse})`;
      g.lineWidth = 1.4 * s;
      g.stroke();

      // Gravity blood trickle running down cheek & jaw
      g.strokeStyle = 'rgba(115, 8, 11, 0.88)';
      g.lineWidth = 1.6 * s;
      g.beginPath();
      g.moveTo(14 * s, 9.5 * s);
      g.quadraticCurveTo(13.5 * s, 17 * s, 12.5 * s, 26 * s);
      g.stroke();
      // Wet specular dot on bead
      g.fillStyle = 'rgba(255, 190, 185, 0.45)';
      g.beginPath();
      g.arc(12.2 * s, 25.5 * s, 0.8 * s, 0, Math.PI * 2);
      g.fill();
    } else if (inj === 'foreheadGraze') {
      // Dark bullet graze high on temple/forehead
      const gGrad = g.createRadialGradient(-10 * s, -17 * s, 1 * s, -10 * s, -17 * s, 7.5 * s);
      gGrad.addColorStop(0, 'rgba(60, 4, 6, 0.95)');
      gGrad.addColorStop(0.55, 'rgba(128, 12, 16, 0.72)');
      gGrad.addColorStop(1, 'rgba(128, 12, 16, 0)');
      g.fillStyle = gGrad;
      g.beginPath();
      g.ellipse(-10 * s, -17 * s, 7 * s, 4.2 * s, -0.35, 0, Math.PI * 2);
      g.fill();

      // Dual blood streams coursing past brow & temple
      g.strokeStyle = 'rgba(108, 7, 10, 0.9)';
      g.lineWidth = 1.8 * s;
      g.beginPath();
      g.moveTo(-11 * s, -16 * s);
      g.quadraticCurveTo(-15 * s, -6 * s, -16 * s, 8 * s);
      g.moveTo(-8 * s, -15 * s);
      g.quadraticCurveTo(-7 * s, -9 * s, -8.5 * s, -2 * s);
      g.stroke();
    } else if (inj === 'lipSplit') {
      // Swollen dark split on lower lip + chin dribble
      g.fillStyle = 'rgba(72, 6, 9, 0.95)';
      g.beginPath();
      g.ellipse(4 * s, 19.5 * s, 3.2 * s, 2 * s, 0.1, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(130, 10, 14, 0.9)';
      g.lineWidth = 1.5 * s;
      g.beginPath();
      g.moveTo(4 * s, 20.5 * s);
      g.quadraticCurveTo(3.5 * s, 25.5 * s, 4.5 * s, 30.5 * s);
      g.stroke();
    } else if (inj === 'nosebleed') {
      g.strokeStyle = 'rgba(126, 8, 12, 0.92)';
      g.lineWidth = 1.9 * s;
      g.beginPath();
      g.moveTo(-1.5 * s, 8.5 * s);
      g.lineTo(-2 * s, 17 * s);
      g.moveTo(2 * s, 9 * s);
      g.lineTo(1.5 * s, 15.5 * s);
      g.stroke();
    } else if (inj === 'neckScratch') {
      g.strokeStyle = 'rgba(110, 8, 12, 0.85)';
      g.lineWidth = 1.6 * s;
      g.beginPath();
      g.moveTo(-7 * s, 31 * s);
      g.lineTo(5 * s, 37 * s);
      g.moveTo(-5 * s, 34 * s);
      g.lineTo(6 * s, 39 * s);
      g.stroke();
    }
  }

  // 3. Ambient arterial spatter flecks across face when heavily wounded
  if (bloodLevel > 0.25) {
    const flecks = [
      [-17, 5, 1.8],
      [-13, 14, 1.3],
      [16, -6, 1.6],
      [19, 3, 1.2],
      [6, -13, 1.5],
      [-4, 24, 2.0],
      [10, 21, 1.4]
    ];
    const showCount = Math.min(flecks.length, Math.ceil(bloodLevel * flecks.length));
    for (let i = 0; i < showCount; i++) {
      const [fx, fy, fr] = flecks[i];
      g.fillStyle = i % 2 === 0 ? 'rgba(92, 6, 9, 0.86)' : 'rgba(134, 11, 15, 0.78)';
      g.beginPath();
      g.ellipse(fx * s, fy * s, fr * s, fr * 1.25 * s, i * 0.4, 0, Math.PI * 2);
      g.fill();
    }
  }

  g.restore();
}

/**
 * Draws heavy linked steel handcuffs clamped over a character's wrists on the table.
 */
export function drawHandcuffsOnWrists(
  g: CanvasRenderingContext2D,
  s: number,
  rattle: number,
  time: number
): void {
  const rx = rattle > 0 ? Math.sin(time * 55) * 4.5 * rattle * s : 0;
  const ry = rattle > 0 ? Math.cos(time * 48) * 2.5 * rattle * s : 0;

  g.save();
  g.translate(rx, ry);

  // Steel chain links connecting the two cuffs across the center
  const leftCuffX = -26 * s;
  const rightCuffX = 26 * s;
  const cuffY = 9 * s;

  g.strokeStyle = '#9aa4b2';
  g.lineWidth = 2.6 * s;
  for (let i = 0; i < 5; i++) {
    const t = (i + 0.5) / 5;
    const lx = leftCuffX + (rightCuffX - leftCuffX) * t;
    const sag = Math.sin(t * Math.PI) * (7 - rattle * 4) * s;
    g.beginPath();
    g.ellipse(lx, cuffY + sag, 4.8 * s, 2.6 * s, i % 2 === 0 ? 0.25 : -0.25, 0, Math.PI * 2);
    g.stroke();
  }

  // Draw left & right steel bracelets over wrists
  const drawBracelet = (cx: number) => {
    const grad = g.createLinearGradient(cx - 12 * s, cuffY - 9 * s, cx + 12 * s, cuffY + 9 * s);
    grad.addColorStop(0, '#cfd7e2');
    grad.addColorStop(0.5, '#687280');
    grad.addColorStop(1, '#2d333b');

    g.strokeStyle = grad;
    g.lineWidth = 4.8 * s;
    g.beginPath();
    g.ellipse(cx, cuffY, 12.5 * s, 9.5 * s, 0, 0, Math.PI * 2);
    g.stroke();

    // Dark keyhole lock housing
    g.fillStyle = '#3a404a';
    g.strokeStyle = '#12151a';
    g.lineWidth = 1.2 * s;
    g.beginPath();
    g.roundRect(cx - 4.5 * s, cuffY - 12 * s, 9 * s, 6 * s, 2 * s);
    g.fill();
    g.stroke();

    // Keyhole dot
    g.fillStyle = '#090a0d';
    g.beginPath();
    g.arc(cx, cuffY - 9 * s, 1.4 * s, 0, Math.PI * 2);
    g.fill();

    // Metallic glint
    g.strokeStyle = 'rgba(255,255,255,0.55)';
    g.lineWidth = 1.2 * s;
    g.beginPath();
    g.arc(cx, cuffY, 12.5 * s, -2.5, -1.6);
    g.stroke();
  };

  drawBracelet(leftCuffX);
  drawBracelet(rightCuffX);
  g.restore();
}

/**
 * 2-Segment IK articulated arm (shoulder -> elbow -> hand) for realistic aiming animations.
 */
export function drawArticulatedArm(
  g: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  hx: number,
  hy: number,
  s: number,
  coatColor: string,
  shirtColor: string,
  skinColor: string,
  bendSign = 1
): void {
  const dx = hx - sx;
  const dy = hy - sy;
  const dist = Math.hypot(dx, dy);
  const L1 = 56 * s;
  const L2 = 54 * s;
  const clampedDist = clamp(dist, 14 * s, (L1 + L2) * 0.98);

  // Law of cosines for natural elbow bend
  const cosAngle = clamp(
    (L1 * L1 + clampedDist * clampedDist - L2 * L2) / (2 * L1 * clampedDist),
    -1,
    1
  );
  const baseAngle = Math.atan2(dy, dx);
  const elbowAngle = baseAngle + bendSign * Math.acos(cosAngle);
  const ex = sx + Math.cos(elbowAngle) * L1;
  const ey = sy + Math.sin(elbowAngle) * L1;

  g.save();
  // Drop shadow under arm
  g.strokeStyle = 'rgba(0,0,0,0.42)';
  g.lineWidth = 24 * s;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(sx, sy + 5 * s);
  g.lineTo(ex, ey + 5 * s);
  g.lineTo(hx, hy + 5 * s);
  g.stroke();

  // Outer coat sleeve
  g.strokeStyle = coatColor;
  g.lineWidth = 21 * s;
  g.beginPath();
  g.moveTo(sx, sy);
  g.lineTo(ex, ey);
  g.lineTo(hx, hy);
  g.stroke();

  // Sleeve rim lighting
  g.strokeStyle = 'rgba(255, 224, 175, 0.12)';
  g.lineWidth = 3 * s;
  g.beginPath();
  g.moveTo(sx, sy - 6 * s);
  g.lineTo(ex, ey - 5 * s);
  g.lineTo(hx, hy - 4 * s);
  g.stroke();

  // Shirt cuff right before wrist
  const wristAngle = Math.atan2(hy - ey, hx - ex);
  const cuffX = hx - Math.cos(wristAngle) * 11 * s;
  const cuffY = hy - Math.sin(wristAngle) * 11 * s;
  g.save();
  g.translate(cuffX, cuffY);
  g.rotate(wristAngle);
  g.fillStyle = shirtColor;
  g.strokeStyle = 'rgba(0,0,0,0.5)';
  g.lineWidth = 1.2;
  g.fillRect(-4 * s, -8.5 * s, 8 * s, 17 * s);
  g.strokeRect(-4 * s, -8.5 * s, 8 * s, 17 * s);
  g.restore();

  // Detailed hand gripping
  g.fillStyle = skinColor;
  g.strokeStyle = '#382218';
  g.lineWidth = 1.5;
  g.beginPath();
  g.arc(hx, hy, 10.5 * s, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.restore();
}

export function drawDetailedOpponent(
  g: CanvasRenderingContext2D,
  opp: OpponentVisual,
  cx: number,
  cy: number,
  s: number,
  time: number,
  lampAngle: number,
  pointerX: number,
  pointerY: number,
  pointerInside: boolean,
  isShooter: boolean,
  isShooterSelf: boolean,
  isShooterCocking: boolean,
  isCurrentTurn: boolean,
  muzzleRoomLight: number
): void {
  const breath = opp.alive ? Math.sin(opp.breathPhase) * 2.6 * s : 0;
  const slumpEased = opp.slump * opp.slump * (3 - 2 * opp.slump);
  const slumpRot = slumpEased * (opp.slotIndex % 2 === 0 ? -0.38 : 0.38);

  g.save();
  g.translate(cx, cy);
  g.rotate(slumpRot);

  // Subtle ambient turn glow behind active player
  if (isCurrentTurn && opp.alive) {
    const glow = g.createRadialGradient(0, -68 * s, 10, 0, -68 * s, 104 * s);
    glow.addColorStop(0, 'rgba(222, 169, 88, 0.22)');
    glow.addColorStop(1, 'rgba(222, 169, 88, 0)');
    g.fillStyle = glow;
    g.beginPath();
    g.arc(0, -68 * s, 104 * s, 0, Math.PI * 2);
    g.fill();
  }

  // Authentic slatted dark oak cellar chair backrest behind opponent
  g.save();
  g.fillStyle = 'rgba(0,0,0,0.44)';
  g.beginPath();
  g.ellipse(0, -32 * s, 58 * s, 68 * s, 0, 0, Math.PI * 2);
  g.fill();

  const chairGrad = g.createLinearGradient(0, -108 * s, 0, 12 * s);
  chairGrad.addColorStop(0, '#2a1a13');
  chairGrad.addColorStop(0.5, '#1a100c');
  chairGrad.addColorStop(1, '#0d0806');
  g.fillStyle = chairGrad;
  g.strokeStyle = 'rgba(210, 165, 110, 0.12)';
  g.lineWidth = 1.4 * s;
  // Side posts
  g.beginPath();
  g.roundRect(-56 * s, -98 * s, 9 * s, 112 * s, 3 * s);
  g.roundRect(47 * s, -98 * s, 9 * s, 112 * s, 3 * s);
  g.fill();
  g.stroke();
  // Carved top rail
  g.beginPath();
  g.moveTo(-58 * s, -92 * s);
  g.quadraticCurveTo(0, -106 * s, 58 * s, -92 * s);
  g.lineTo(56 * s, -78 * s);
  g.quadraticCurveTo(0, -90 * s, -56 * s, -78 * s);
  g.closePath();
  g.fill();
  g.stroke();
  // Vertical slats
  for (const sx of [-30, 0, 30]) {
    g.fillRect((sx - 4) * s, -84 * s, 8 * s, 92 * s);
  }
  g.restore();

  // Coat shoulders with shaded depth
  const coatGrad = g.createLinearGradient(0, -56 * s, 0, 20 * s);
  coatGrad.addColorStop(0, opp.coatColor);
  coatGrad.addColorStop(1, '#0c0a0b');
  g.fillStyle = coatGrad;
  g.strokeStyle = 'rgba(0,0,0,0.75)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(-66 * s, 18 * s);
  g.quadraticCurveTo(-61 * s, -44 * s + breath, -23 * s, -54 * s + breath);
  g.lineTo(23 * s, -54 * s + breath);
  g.quadraticCurveTo(61 * s, -44 * s + breath, 66 * s, 18 * s);
  g.closePath();
  g.fill();
  g.stroke();

  // Shoulder rim highlight from swinging lamp
  const rimShift = Math.sin(lampAngle) * 14 * s;
  g.strokeStyle = `rgba(255, 215, 150, ${0.16 + muzzleRoomLight * 0.45})`;
  g.lineWidth = 2.2 * s;
  g.beginPath();
  g.moveTo(-52 * s + rimShift * 0.3, -24 * s + breath);
  g.quadraticCurveTo(-36 * s, -50 * s + breath, -20 * s, -53 * s + breath);
  g.moveTo(20 * s, -53 * s + breath);
  g.quadraticCurveTo(36 * s, -50 * s + breath, 52 * s + rimShift * 0.3, -24 * s + breath);
  g.stroke();

  // Shirt V & collar
  g.fillStyle = opp.shirtColor;
  g.beginPath();
  g.moveTo(-19 * s, -54 * s + breath);
  g.lineTo(0, -10 * s + breath);
  g.lineTo(19 * s, -54 * s + breath);
  g.closePath();
  g.fill();

  // Lapels & folds
  g.strokeStyle = 'rgba(255,255,255,0.09)';
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(-19 * s, -54 * s + breath);
  g.lineTo(-27 * s, -24 * s + breath);
  g.lineTo(0, -8 * s + breath);
  g.lineTo(27 * s, -24 * s + breath);
  g.lineTo(19 * s, -54 * s + breath);
  g.stroke();

  // Tie for Viktor / Trench collar for Anton
  if (opp.avatar === 'fedora') {
    g.fillStyle = '#731e1b';
    g.beginPath();
    g.moveTo(-4.5 * s, -48 * s + breath);
    g.lineTo(4.5 * s, -48 * s + breath);
    g.lineTo(6.5 * s, -12 * s + breath);
    g.lineTo(0, -5 * s + breath);
    g.lineTo(-6.5 * s, -12 * s + breath);
    g.closePath();
    g.fill();
  }

  // Bloodstains soaked into shirt & coat lapels when damaged!
  if (opp.bloodLevel > 0.15) {
    const stainAlpha = clamp(opp.bloodLevel * 0.82, 0, 0.85);
    const bGrad = g.createRadialGradient(4 * s, -28 * s + breath, 2 * s, 4 * s, -24 * s + breath, 26 * s);
    bGrad.addColorStop(0, `rgba(98, 7, 10, ${stainAlpha})`);
    bGrad.addColorStop(0.55, `rgba(62, 5, 8, ${stainAlpha * 0.72})`);
    bGrad.addColorStop(1, 'rgba(40, 3, 5, 0)');
    g.fillStyle = bGrad;
    g.beginPath();
    g.ellipse(4 * s, -24 * s + breath, 22 * s, 19 * s, 0.2, 0, Math.PI * 2);
    g.fill();
  }

  // Neck with shadow under chin
  g.fillStyle = '#9c7258';
  g.fillRect(-10.5 * s, -68 * s + breath, 21 * s, 20 * s);
  g.fillStyle = 'rgba(0,0,0,0.34)';
  g.beginPath();
  g.ellipse(0, -61 * s + breath, 12 * s, 6 * s, 0, 0, Math.PI * 2);
  g.fill();

  // Head transform (recoil snap + self-aim tilt + panic tremble)
  let headTilt = opp.recoil * 0.34 * opp.recoilDir;
  if (isShooter && isShooterSelf) {
    headTilt -= 0.15;
  } else if (opp.expression === 'panic') {
    headTilt += Math.sin(time * 22) * 0.032;
  }

  g.save();
  g.translate(opp.recoil * 8 * opp.recoilDir * s, -94 * s + breath - opp.recoil * 7 * s);
  g.rotate(headTilt);

  // Ears with inner fold
  g.fillStyle = '#b4876a';
  g.strokeStyle = 'rgba(30, 16, 12, 0.5)';
  g.lineWidth = 1.2;
  g.beginPath();
  g.ellipse(-26.5 * s, 2 * s, 5.5 * s, 9.5 * s, 0, 0, Math.PI * 2);
  g.ellipse(26.5 * s, 2 * s, 5.5 * s, 9.5 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();

  // Sculpted head contour with noir chiaroscuro lighting
  const faceGrad = g.createRadialGradient(
    rimShift * 0.25,
    -16 * s,
    4 * s,
    0,
    5 * s,
    39 * s
  );
  faceGrad.addColorStop(0, opp.hitFlash > 0.1 ? '#ffdad4' : opp.skinColor);
  faceGrad.addColorStop(0.68, '#a07458');
  faceGrad.addColorStop(1, '#5c3c2c');
  g.fillStyle = faceGrad;
  g.strokeStyle = 'rgba(18, 10, 8, 0.72)';
  g.lineWidth = 1.7;
  g.beginPath();
  // Slightly angular jawline for realism
  g.moveTo(-26 * s, -8 * s);
  g.bezierCurveTo(-27 * s, -34 * s, 27 * s, -34 * s, 26 * s, -8 * s);
  g.bezierCurveTo(26 * s, 12 * s, 18 * s, 29 * s, 0, 33.5 * s);
  g.bezierCurveTo(-18 * s, 29 * s, -26 * s, 12 * s, -26 * s, -8 * s);
  g.closePath();
  g.fill();
  g.stroke();

  // Cheekbone & brow ridge shading
  g.fillStyle = 'rgba(42, 22, 16, 0.18)';
  g.beginPath();
  g.ellipse(-15 * s, 8 * s, 6 * s, 9 * s, 0.25, 0, Math.PI * 2);
  g.ellipse(15 * s, 8 * s, 6 * s, 9 * s, -0.25, 0, Math.PI * 2);
  g.fill();

  // Subtle stubble on Boris & Anton
  if (opp.avatar === 'scar' || opp.avatar === 'trench') {
    g.fillStyle = 'rgba(22, 16, 14, 0.22)';
    g.beginPath();
    g.moveTo(-21 * s, 10 * s);
    g.quadraticCurveTo(0, 36 * s, 21 * s, 10 * s);
    g.quadraticCurveTo(10 * s, 22 * s, 0, 22 * s);
    g.quadraticCurveTo(-10 * s, 22 * s, -21 * s, 10 * s);
    g.fill();
  }

  // Hair for non-hat avatars
  if (opp.avatar === 'scar' || opp.avatar === 'trench') {
    g.fillStyle = opp.hairColor;
    g.beginPath();
    g.moveTo(-26.5 * s, -9 * s);
    g.quadraticCurveTo(-25 * s, -38 * s, 0, -37 * s);
    g.quadraticCurveTo(25 * s, -38 * s, 26.5 * s, -9 * s);
    g.quadraticCurveTo(14 * s, -23 * s, 0, -21 * s);
    g.quadraticCurveTo(-14 * s, -23 * s, -26.5 * s, -9 * s);
    g.fill();
  }

  // Boris's old signature scar
  if (opp.avatar === 'scar') {
    g.strokeStyle = '#752929';
    g.lineWidth = 2.4 * s;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-14.5 * s, -15 * s);
    g.lineTo(-7.5 * s, 12 * s);
    g.stroke();
    // Old stitch marks
    g.lineWidth = 1.1 * s;
    for (let i = 0; i < 4; i++) {
      const t = 0.2 + i * 0.2;
      const sx = -14.5 * s + 7 * s * t;
      const sy = -15 * s + 27 * s * t;
      g.beginPath();
      g.moveTo(sx - 2.3 * s, sy + 0.5 * s);
      g.lineTo(sx + 2.3 * s, sy - 0.5 * s);
      g.stroke();
    }
  }

  // Dynamic gaze tracking
  let lookX = 0;
  let lookY = 0;
  if (isShooter && isShooterSelf) {
    lookX = 2.8 * s;
    lookY = -0.5 * s;
  } else if (pointerInside) {
    lookX = clamp((pointerX - cx) / 220, -1, 1) * 2.5 * s;
    lookY = clamp((pointerY - (cy - 94 * s)) / 220, -1, 1) * 1.6 * s;
  }

  // Eyes (with black-eye swelling if bruised!)
  const hasBlackEyeL = opp.injuries.includes('blackEyeL');
  const hasBlackEyeR = opp.injuries.includes('blackEyeR');
  const eyesClosed = !opp.alive || opp.isBlinking || isShooterCocking || opp.expression === 'hurt';
  const eyeY = -3.5 * s;

  // Draw injuries under/around eyes first
  drawCharacterInjuries(g, opp.injuries, opp.bloodLevel, s, time);

  const drawEye = (ex: number, swollen: boolean) => {
    if (eyesClosed) {
      g.strokeStyle = '#1f1310';
      g.lineWidth = 2.3 * s;
      g.beginPath();
      if (isShooterCocking || opp.expression === 'hurt') {
        g.moveTo(ex - 6 * s, eyeY - 2 * s);
        g.lineTo(ex + 5 * s, eyeY + 1.2 * s);
        g.moveTo(ex - 5 * s, eyeY + 2 * s);
        g.lineTo(ex + 6 * s, eyeY - 1.2 * s);
      } else {
        g.moveTo(ex - 5.5 * s, eyeY);
        g.quadraticCurveTo(ex, eyeY + 2.4 * s, ex + 5.5 * s, eyeY);
      }
      g.stroke();
    } else {
      const baseH = opp.expression === 'panic' ? 5.4 * s : 3.7 * s;
      const eyeH = swollen ? baseH * 0.58 : baseH;
      // Sclera (slightly bloodshot if injured)
      g.fillStyle = swollen || opp.bloodLevel > 0.3 ? '#ebd8d3' : '#f2ece3';
      g.beginPath();
      g.ellipse(ex, eyeY, 5.7 * s, eyeH, 0, 0, Math.PI * 2);
      g.fill();

      // Iris & pupil
      const pupilR = (opp.expression === 'panic' ? 1.7 : 2.35) * s;
      g.fillStyle = '#33241c';
      g.beginPath();
      g.arc(ex + lookX, eyeY + lookY, pupilR * 1.15, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#0d0908';
      g.beginPath();
      g.arc(ex + lookX, eyeY + lookY, pupilR * 0.72, 0, Math.PI * 2);
      g.fill();
      // Catchlight glint from swinging lamp
      g.fillStyle = 'rgba(255,245,220,0.75)';
      g.beginPath();
      g.arc(ex + lookX - 0.8 * s, eyeY + lookY - 0.8 * s, 0.85 * s, 0, Math.PI * 2);
      g.fill();

      // Upper lid shadow
      g.strokeStyle = 'rgba(26, 14, 10, 0.72)';
      g.lineWidth = 1.4 * s;
      g.beginPath();
      g.arc(ex, eyeY, 5.7 * s, Math.PI * 1.12, Math.PI * 1.88);
      g.stroke();
    }
  };

  drawEye(-10.5 * s, hasBlackEyeL);
  drawEye(10.5 * s, hasBlackEyeR);

  // Subtle tired under-eye creases & nasolabial grit for noir realism
  g.strokeStyle = 'rgba(42, 22, 16, 0.28)';
  g.lineWidth = 1.1 * s;
  g.beginPath();
  g.arc(-10.5 * s, eyeY + 2.2 * s, 6.2 * s, 0.2 * Math.PI, 0.8 * Math.PI);
  g.stroke();
  g.beginPath();
  g.arc(10.5 * s, eyeY + 2.2 * s, 6.2 * s, 0.2 * Math.PI, 0.8 * Math.PI);
  g.stroke();
  g.beginPath();
  g.moveTo(-6 * s, 9.5 * s);
  g.quadraticCurveTo(-11 * s, 14 * s, -10 * s, 20 * s);
  g.moveTo(6 * s, 9.5 * s);
  g.quadraticCurveTo(11 * s, 14 * s, 10 * s, 20 * s);
  g.stroke();

  // Expressive eyebrows
  g.strokeStyle = opp.hairColor;
  g.lineWidth = 2.7 * s;
  g.lineCap = 'round';
  const browRaise =
    opp.expression === 'panic' ? -4.2 * s : opp.expression === 'nervous' ? -2.2 * s : 0;
  const browFrown = opp.avatar === 'scar' ? 2.6 * s : 0.6 * s;
  g.beginPath();
  g.moveTo(-16.5 * s, -11.5 * s + browRaise);
  g.lineTo(-4.8 * s, -10 * s + browRaise + browFrown);
  g.moveTo(16.5 * s, -11.5 * s + browRaise);
  g.lineTo(4.8 * s, -10 * s + browRaise + browFrown);
  g.stroke();

  // Sculpted nose + nostril shadow
  g.strokeStyle = 'rgba(60, 34, 24, 0.6)';
  g.lineWidth = 1.6 * s;
  g.beginPath();
  g.moveTo(0, -4 * s);
  g.lineTo(-2.2 * s, 8 * s);
  g.quadraticCurveTo(0, 10.5 * s, 3.2 * s, 8.5 * s);
  g.stroke();

  // Mouth expressions
  g.strokeStyle = '#381c16';
  g.lineWidth = 2.1 * s;
  g.beginPath();
  if (!opp.alive) {
    g.fillStyle = '#240f0d';
    g.ellipse(0, 19 * s, 5.5 * s, 3.2 * s, 0, 0, Math.PI * 2);
    g.fill();
  } else if (opp.expression === 'smirk') {
    g.moveTo(-8 * s, 18.5 * s);
    g.quadraticCurveTo(2 * s, 21 * s, 11.5 * s, 14 * s);
    g.stroke();
  } else if (opp.expression === 'panic' || opp.expression === 'hurt') {
    g.fillStyle = '#2b100e';
    g.ellipse(0, 19.5 * s, 7 * s, 4.8 * s, 0, 0, Math.PI * 2);
    g.fill();
    // Gritted teeth edge
    g.fillStyle = '#dcd2c4';
    g.fillRect(-4.5 * s, 16 * s, 9 * s, 2 * s);
  } else if (opp.expression === 'nervous') {
    g.moveTo(-8.5 * s, 18.5 * s);
    g.quadraticCurveTo(0, 15.5 * s, 8.5 * s, 19 * s);
    g.stroke();
  } else {
    g.moveTo(-8 * s, 18.2 * s);
    g.quadraticCurveTo(0, 19.5 * s, 8 * s, 17.6 * s);
    g.stroke();
  }

  // Sergey's lit cigarette in corner of mouth
  if (opp.avatar === 'cap' && opp.alive) {
    g.save();
    g.translate(9 * s, 18 * s);
    g.rotate(0.22);
    g.fillStyle = '#e5ded4';
    g.fillRect(0, -1.6 * s, 15 * s, 3.2 * s);
    g.fillStyle = '#ff6a1a';
    g.fillRect(14 * s, -1.6 * s, 2.8 * s, 3.2 * s);
    g.restore();
  }

  // Glasses (Sergey's wireframes crack when injured! Anton's dark shades reflect the lamp!)
  if (opp.avatar === 'cap') {
    g.strokeStyle = '#cbc3b2';
    g.lineWidth = 1.6 * s;
    g.beginPath();
    g.arc(-10.5 * s, eyeY, 7.2 * s, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.arc(10.5 * s, eyeY, 7.2 * s, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.moveTo(-3.3 * s, eyeY);
    g.lineTo(3.3 * s, eyeY);
    g.stroke();
    if (opp.injuries.length > 0) {
      // Cracked glass lines on left lens
      g.strokeStyle = 'rgba(255,255,255,0.68)';
      g.lineWidth = 0.9 * s;
      g.beginPath();
      g.moveTo(-14 * s, eyeY - 4 * s);
      g.lineTo(-10 * s, eyeY);
      g.lineTo(-6 * s, eyeY + 5 * s);
      g.moveTo(-10 * s, eyeY);
      g.lineTo(-15 * s, eyeY + 3 * s);
      g.stroke();
    }
  } else if (opp.avatar === 'trench') {
    g.fillStyle = 'rgba(10, 12, 18, 0.93)';
    g.strokeStyle = '#757c8a';
    g.lineWidth = 1.5 * s;
    const drawShade = (sx: number) => {
      g.beginPath();
      g.roundRect(sx - 9.2 * s, eyeY - 5.2 * s, 18.4 * s, 10.6 * s, 3 * s);
      g.fill();
      g.stroke();
      g.strokeStyle = 'rgba(255, 224, 165, 0.42)';
      g.lineWidth = 1.7 * s;
      g.beginPath();
      g.moveTo(sx - 5 * s + lampAngle * 14, eyeY - 3 * s);
      g.lineTo(sx - 1 * s + lampAngle * 14, eyeY + 3 * s);
      g.stroke();
      g.strokeStyle = '#757c8a';
    };
    drawShade(-10.5 * s);
    drawShade(10.5 * s);
    g.beginPath();
    g.moveTo(-1.3 * s, eyeY - 1 * s);
    g.lineTo(1.3 * s, eyeY - 1 * s);
    g.stroke();
  }

  // Nervous cold sweat droplet rolling down temple
  const isStressed =
    opp.alive &&
    (opp.expression === 'nervous' ||
      opp.expression === 'panic' ||
      opp.cuffedTurns > 0 ||
      (isShooter && isShooterSelf));
  if (isStressed) {
    const sy = -18 * s + opp.sweatDrop * 26 * s;
    const sa = Math.sin(opp.sweatDrop * Math.PI) * 0.85;
    g.fillStyle = `rgba(185, 228, 255, ${sa})`;
    g.beginPath();
    g.ellipse(-19.5 * s, sy, 2.1 * s, 3.8 * s, 0, 0, Math.PI * 2);
    g.fill();
  }

  // Hats (Fedora / Flat Cap) with cast shadow across upper forehead
  if (opp.avatar === 'fedora') {
    g.fillStyle = 'rgba(0,0,0,0.34)';
    g.beginPath();
    g.ellipse(0, -18 * s, 25 * s, 5 * s, 0, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = '#1b1d27';
    g.strokeStyle = '#0c0d12';
    g.lineWidth = 1.6;
    g.beginPath();
    g.ellipse(0, -21 * s, 42 * s, 8.5 * s, -0.05, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    g.beginPath();
    g.moveTo(-24 * s, -21 * s);
    g.lineTo(-19 * s, -45 * s);
    g.quadraticCurveTo(0, -50 * s, 19 * s, -45 * s);
    g.lineTo(24 * s, -21 * s);
    g.closePath();
    g.fill();
    g.stroke();

    g.fillStyle = '#b9863b';
    g.fillRect(-22 * s, -28.5 * s, 44 * s, 5.2 * s);
  } else if (opp.avatar === 'cap') {
    g.fillStyle = '#2d352e';
    g.strokeStyle = '#141815';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(-28 * s, -18 * s);
    g.quadraticCurveTo(0, -47 * s, 28 * s, -18 * s);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = '#1b201c';
    g.beginPath();
    g.ellipse(4 * s, -18 * s, 30 * s, 5.8 * s, 0.06, 0, Math.PI * 2);
    g.fill();
  }

  g.restore(); // End head

  // Hands resting on table (closer together when handcuffed!)
  if (!isShooter) {
    const handX = opp.cuffedTurns > 0 ? 26 * s : 39 * s;
    g.fillStyle = opp.skinColor;
    g.strokeStyle = '#3b2419';
    g.lineWidth = 1.5;
    g.beginPath();
    g.ellipse(-handX, 9 * s, 13 * s, 8.2 * s, 0.18, 0, Math.PI * 2);
    g.ellipse(handX, 9 * s, 13 * s, 8.2 * s, -0.18, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    if (opp.cuffedTurns > 0 && opp.alive) {
      drawHandcuffsOnWrists(g, s, opp.cuffRattle, time);
    }
  }

  // Visible tactical items resting on the table edge directly in front of this opponent
  if (opp.alive && opp.items.length > 0) {
    const shown = opp.items.slice(0, 4);
    const gap = 18 * s;
    const startX = -((shown.length - 1) * gap) / 2;
    const iy = 23 * s;
    for (let i = 0; i < shown.length; i++) {
      const it = shown[i];
      const ix = startX + i * gap;
      g.save();
      g.translate(ix, iy);
      g.scale(s * 0.78, s * 0.78);
      // Contact shadow
      g.fillStyle = 'rgba(0,0,0,0.45)';
      g.beginPath();
      g.ellipse(0, 5, 9, 3.2, 0, 0, Math.PI * 2);
      g.fill();

      if (it === 'handcuffs') {
        g.strokeStyle = '#cbd5e1';
        g.lineWidth = 2;
        g.beginPath();
        g.arc(-4.5, 0, 4, 0, Math.PI * 2);
        g.stroke();
        g.beginPath();
        g.arc(4.5, 0, 4, 0, Math.PI * 2);
        g.stroke();
      } else if (it === 'hacksaw') {
        g.strokeStyle = '#e85d3f';
        g.lineWidth = 2.2;
        g.beginPath();
        g.moveTo(-7, 2);
        g.lineTo(-7, -4);
        g.lineTo(7, -4);
        g.lineTo(7, 2);
        g.stroke();
        g.strokeStyle = '#cbd5e1';
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(-7, 2);
        g.lineTo(7, 2);
        g.stroke();
      } else if (it === 'magnifier') {
        g.strokeStyle = '#d4a359';
        g.lineWidth = 2;
        g.beginPath();
        g.arc(-2, -2, 4.5, 0, Math.PI * 2);
        g.stroke();
        g.beginPath();
        g.moveTo(1.5, 1.5);
        g.lineTo(6.5, 5.5);
        g.stroke();
      } else if (it === 'beer') {
        g.fillStyle = '#8b4513';
        g.fillRect(-3.5, -6, 7, 10);
        g.fillStyle = '#d4a359';
        g.fillRect(-2.5, -2, 5, 4);
      } else if (it === 'cigarette') {
        g.fillStyle = '#9e2b22';
        g.fillRect(-4.5, -5, 9, 10);
        g.fillStyle = '#f1eadf';
        g.fillRect(-4.5, -1, 9, 3.5);
      } else if (it === 'inverter') {
        g.fillStyle = '#334155';
        g.strokeStyle = '#60a5fa';
        g.lineWidth = 1.2;
        g.fillRect(-5.5, -4, 11, 8);
        g.strokeRect(-5.5, -4, 11, 8);
      } else if (it === 'adrenaline') {
        g.strokeStyle = '#4ade80';
        g.lineWidth = 2.4;
        g.beginPath();
        g.moveTo(-5, 3);
        g.lineTo(5, -3);
        g.stroke();
      }
      g.restore();
    }
  }

  g.restore();
}
