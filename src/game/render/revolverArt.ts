export function drawSideRevolver(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  rotation: number,
  flipX: boolean,
  hammerCock = 0,
  muzzleFlash = 0,
  sawedOff = false,
  cylPhase = 0
): void {
  g.save();
  g.translate(x, y);
  g.rotate(rotation);
  g.scale(flipX ? -scale : scale, scale);

  // Walnut grip with contoured palm swell & diamond checkering
  const gripGrad = g.createLinearGradient(-32, 6, -8, 36);
  gripGrad.addColorStop(0, '#5a311c');
  gripGrad.addColorStop(0.5, '#3b1e10');
  gripGrad.addColorStop(1, '#200f08');
  g.fillStyle = gripGrad;
  g.strokeStyle = '#120804';
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(-17, 4);
  g.quadraticCurveTo(-29, 13, -34, 34);
  g.quadraticCurveTo(-26, 39, -18, 37);
  g.quadraticCurveTo(-12, 22, -5, 10);
  g.closePath();
  g.fill();
  g.stroke();

  // Subtle grip checkering lines
  g.strokeStyle = 'rgba(0,0,0,0.34)';
  g.lineWidth = 0.8;
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.moveTo(-27 + i * 2.5, 16 + i * 4);
    g.lineTo(-17 + i * 1.5, 24 + i * 3);
    g.stroke();
  }

  // Brass medallion rivet
  g.fillStyle = '#d4ab63';
  g.beginPath();
  g.arc(-22.5, 22.5, 2.3, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#4a3514';
  g.lineWidth = 0.8;
  g.stroke();

  // Cocking hammer (pivots sharply back when thumbing!)
  g.save();
  g.translate(-12, -2);
  g.rotate(-0.14 - hammerCock * 0.82);
  const hamGrad = g.createLinearGradient(-10, -12, 4, 2);
  hamGrad.addColorStop(0, '#a3adb8');
  hamGrad.addColorStop(1, '#3d434b');
  g.fillStyle = hamGrad;
  g.strokeStyle = '#15181c';
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(-10, -9);
  g.lineTo(-5, -13);
  g.lineTo(3, -3);
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();

  // Trigger guard + curved trigger
  g.strokeStyle = '#3c424b';
  g.lineWidth = 2.3;
  g.beginPath();
  g.arc(-1.5, 13.5, 7.2, 0, Math.PI);
  g.stroke();
  g.strokeStyle = '#8b949e';
  g.lineWidth = 1.8;
  g.beginPath();
  g.moveTo(-1, 8);
  g.quadraticCurveTo(-4, 12, -2, 16);
  g.stroke();

  // Blued steel sculpted frame
  const metalGrad = g.createLinearGradient(0, -10, 0, 12);
  metalGrad.addColorStop(0, '#9ba5b0');
  metalGrad.addColorStop(0.32, '#5a616c');
  metalGrad.addColorStop(0.68, '#30343b');
  metalGrad.addColorStop(1, '#1c1f24');
  g.fillStyle = metalGrad;
  g.strokeStyle = '#0f1114';
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(-17, -5);
  g.lineTo(-12, -8);
  g.lineTo(15, -8);
  g.lineTo(15, 10);
  g.lineTo(-14, 10);
  g.closePath();
  g.fill();
  g.stroke();

  // Rotating fluted cylinder (6-chamber realism)
  const cylGrad = g.createLinearGradient(0, -8, 0, 8);
  cylGrad.addColorStop(0, '#b0b8c2');
  cylGrad.addColorStop(0.45, '#59606a');
  cylGrad.addColorStop(1, '#22252b');
  g.fillStyle = cylGrad;
  g.fillRect(-7.5, -7.5, 18.5, 15.5);
  g.strokeRect(-7.5, -7.5, 18.5, 15.5);

  // Moving flutes according to cylPhase
  const fluteShift = ((cylPhase % 1) + 1) % 1;
  g.fillStyle = 'rgba(0,0,0,0.42)';
  for (let i = 0; i < 3; i++) {
    const fy = -6 + ((i * 5 + fluteShift * 5) % 14);
    if (fy >= -6 && fy <= 5.5) {
      g.fillRect(-5.5, fy, 14.5, 2.3);
    }
  }
  // Specular glint on top of cylinder
  g.fillStyle = 'rgba(255,255,255,0.28)';
  g.fillRect(-6, -6.5, 15, 1.5);

  // Octagonal barrel — shorter & jagged with glowing crimson-hot cut if SAWED-OFF!
  const barrelLen = sawedOff ? 25 : 38;
  g.fillStyle = metalGrad;
  g.fillRect(15, -7.5, barrelLen, 9.5);
  g.strokeRect(15, -7.5, barrelLen, 9.5);

  // Under-barrel ejector rod housing
  g.fillStyle = '#383d45';
  g.fillRect(15, 2, Math.min(26, barrelLen - 2), 3.6);

  if (sawedOff) {
    // Jagged sawed-off steel muzzle + crimson-orange heat glow (2x damage visual!)
    g.strokeStyle = '#ff6b35';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(15 + barrelLen, -7.5);
    g.lineTo(15 + barrelLen + 2, -4.5);
    g.lineTo(15 + barrelLen - 1, -2);
    g.lineTo(15 + barrelLen + 2.5, 0.5);
    g.lineTo(15 + barrelLen, 2.5);
    g.stroke();

    const hotGrad = g.createRadialGradient(
      15 + barrelLen,
      -2.5,
      1,
      15 + barrelLen,
      -2.5,
      14
    );
    hotGrad.addColorStop(0, 'rgba(255, 130, 50, 0.72)');
    hotGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');
    g.fillStyle = hotGrad;
    g.beginPath();
    g.arc(15 + barrelLen, -2.5, 14, 0, Math.PI * 2);
    g.fill();
  } else {
    // Classic front blade sight
    g.fillStyle = '#1f2228';
    g.beginPath();
    g.moveTo(15 + barrelLen - 6, -7.5);
    g.lineTo(15 + barrelLen - 1, -7.5);
    g.lineTo(15 + barrelLen - 2.5, -13);
    g.closePath();
    g.fill();
  }

  // Top specular highlight along barrel rib
  g.strokeStyle = 'rgba(255,255,255,0.4)';
  g.lineWidth = 1.1;
  g.beginPath();
  g.moveTo(16, -5.5);
  g.lineTo(15 + barrelLen - 2, -5.5);
  g.stroke();

  // Dynamic Muzzle Flash (starburst + shockwave core)
  if (muzzleFlash > 0.04) {
    const mx = 15 + barrelLen + 3;
    const my = -3;
    g.save();
    g.translate(mx, my);
    const baseR = (sawedOff ? 40 : 28) + muzzleFlash * (sawedOff ? 42 : 28);
    const fGrad = g.createRadialGradient(0, 0, 2, 0, 0, baseR);
    fGrad.addColorStop(0, 'rgba(255, 255, 245, 1)');
    fGrad.addColorStop(0.28, `rgba(255, 210, 95, ${muzzleFlash})`);
    fGrad.addColorStop(0.65, `rgba(255, 95, 25, ${muzzleFlash * 0.65})`);
    fGrad.addColorStop(1, 'rgba(220, 30, 0, 0)');
    g.fillStyle = fGrad;
    g.beginPath();
    g.arc(0, 0, baseR, 0, Math.PI * 2);
    g.fill();

    // Directional flame cone
    g.fillStyle = `rgba(255, 240, 180, ${muzzleFlash * 0.9})`;
    g.beginPath();
    g.moveTo(0, -4);
    g.lineTo(baseR * 1.45, -10);
    g.lineTo(baseR * 0.9, 0);
    g.lineTo(baseR * 1.45, 10);
    g.lineTo(0, 4);
    g.closePath();
    g.fill();
    g.restore();
  }

  g.restore();
}

export function drawFrontRevolver(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  cylAngle: number,
  muzzleFlash = 0,
  sawedOff = false,
  skinColor = '#b98d70'
): void {
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);

  // Gripping hand & knuckles behind grip
  g.fillStyle = skinColor;
  g.strokeStyle = '#382218';
  g.lineWidth = 1.6;
  g.beginPath();
  g.ellipse(0, 18, 16, 13, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();

  // Knuckle highlights
  g.fillStyle = 'rgba(255,255,255,0.14)';
  for (let i = -1; i <= 1; i++) {
    g.beginPath();
    g.arc(i * 6.5, 15, 2.5, 0, Math.PI * 2);
    g.fill();
  }

  // Front view of heavy steel cylinder with 6 shadowed chambers
  const cylGrad = g.createRadialGradient(-4, -2, 2, 0, 2, 18);
  cylGrad.addColorStop(0, '#78818c');
  cylGrad.addColorStop(0.7, '#3f454e');
  cylGrad.addColorStop(1, '#1c1f24');
  g.fillStyle = cylGrad;
  g.strokeStyle = '#0d0f12';
  g.lineWidth = 1.8;
  g.beginPath();
  g.arc(0, 2, 17, 0, Math.PI * 2);
  g.fill();
  g.stroke();

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + cylAngle;
    const cx = Math.cos(a) * 10;
    const cy = 2 + Math.sin(a) * 10;
    g.fillStyle = '#0e1014';
    g.beginPath();
    g.arc(cx, cy, 3.4, 0, Math.PI * 2);
    g.fill();
    // Subtle brass glint deep inside some chambers
    g.fillStyle = 'rgba(180, 145, 80, 0.25)';
    g.beginPath();
    g.arc(cx, cy, 1.5, 0, Math.PI * 2);
    g.fill();
  }

  // Ominous rifled barrel bore pointing straight at the viewer
  g.fillStyle = sawedOff ? '#8d4332' : '#707882';
  g.strokeStyle = sawedOff ? '#ff6a33' : '#101216';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(0, -10.5, sawedOff ? 11 : 10, 0, Math.PI * 2);
  g.fill();
  g.stroke();

  // Deep pitch-black bore
  g.fillStyle = '#050507';
  g.beginPath();
  g.arc(0, -10.5, sawedOff ? 7.2 : 6.2, 0, Math.PI * 2);
  g.fill();

  // Inner metallic rim reflection
  g.strokeStyle = 'rgba(255,255,255,0.28)';
  g.lineWidth = 1;
  g.beginPath();
  g.arc(0, -10.5, sawedOff ? 8.8 : 7.8, -Math.PI * 0.8, -Math.PI * 0.2);
  g.stroke();

  // Front sight post (absent when sawed-off!)
  if (!sawedOff) {
    g.fillStyle = '#202329';
    g.fillRect(-2.2, -24, 4.4, 6.5);
  }

  // Blinding front muzzle flash
  if (muzzleFlash > 0.04) {
    const r = (sawedOff ? 68 : 48) + muzzleFlash * 68;
    const fg = g.createRadialGradient(0, -10.5, 4, 0, -10.5, r);
    fg.addColorStop(0, 'rgba(255,255,248,1)');
    fg.addColorStop(0.35, `rgba(255,195,70,${muzzleFlash})`);
    fg.addColorStop(1, 'rgba(255,65,15,0)');
    g.fillStyle = fg;
    g.beginPath();
    g.arc(0, -10.5, r, 0, Math.PI * 2);
    g.fill();
  }

  g.restore();
}

export function drawCylinderWidget(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  cylAngle: number,
  currentChamber: number,
  firedCount: number,
  remainingChambers: number,
  sawedOff: boolean,
  knownChamber: 'live' | 'blank' | null
): void {
  const r = Math.max(25, Math.min(40, Math.min(w, h) * 0.058));
  const cx = w - r - 18;
  const cy = r + 74;

  g.save();
  g.translate(cx, cy);

  // Backing ring
  g.fillStyle = 'rgba(10, 8, 10, 0.82)';
  g.strokeStyle = sawedOff
    ? 'rgba(232, 72, 60, 0.85)'
    : 'rgba(212, 165, 92, 0.42)';
  g.lineWidth = sawedOff ? 2.2 : 1.5;
  g.beginPath();
  g.arc(0, 0, r + 9, 0, Math.PI * 2);
  g.fill();
  g.stroke();

  // Top active chamber pointer
  g.fillStyle = knownChamber === 'live' ? '#ef4444' : knownChamber === 'blank' ? '#38bdf8' : '#e8483c';
  g.beginPath();
  g.moveTo(0, -r - 1);
  g.lineTo(-5.5, -r - 11);
  g.lineTo(5.5, -r - 11);
  g.closePath();
  g.fill();

  // Rotating machined steel cylinder
  g.save();
  g.rotate(cylAngle);

  const mGrad = g.createRadialGradient(-r * 0.28, -r * 0.28, 3, 0, 0, r);
  mGrad.addColorStop(0, '#adb6c2');
  mGrad.addColorStop(0.5, '#545b66');
  mGrad.addColorStop(1, '#202329');
  g.fillStyle = mGrad;
  g.strokeStyle = '#0d0f13';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(0, 0, r, 0, Math.PI * 2);
  g.fill();
  g.stroke();

  // Subtle flute notches around perimeter
  for (let i = 0; i < 6; i++) {
    const notchAng = -Math.PI / 2 + ((i + 0.5) * Math.PI * 2) / 6;
    g.fillStyle = '#181a1f';
    g.beginPath();
    g.arc(Math.cos(notchAng) * r, Math.sin(notchAng) * r, r * 0.12, 0, Math.PI * 2);
    g.fill();
  }

  // 6 Chambers
  for (let i = 0; i < 6; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI * 2) / 6;
    const hx = Math.cos(ang) * (r * 0.57);
    const hy = Math.sin(ang) * (r * 0.57);
    const hr = r * 0.21;

    const stepsBehind = (currentChamber - i + 6) % 6;
    const isChecked = stepsBehind > 0 && stepsBehind <= firedCount;
    const isCurrent = i === currentChamber;

    if (isCurrent && knownChamber === 'live') {
      // Gleaming brass primer revealed by magnifier!
      g.fillStyle = '#d4a13c';
      g.strokeStyle = '#ff6b57';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(hx, hy, hr, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = '#8f6218';
      g.beginPath();
      g.arc(hx, hy, hr * 0.45, 0, Math.PI * 2);
      g.fill();
    } else if (isCurrent && knownChamber === 'blank') {
      g.fillStyle = '#0c151c';
      g.strokeStyle = '#38bdf8';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(hx, hy, hr, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    } else {
      g.fillStyle = isChecked ? '#0a0b0e' : '#2a231b';
      g.strokeStyle = isChecked ? 'rgba(255,255,255,0.12)' : 'rgba(217,167,90,0.48)';
      g.lineWidth = 1.4;
      g.beginPath();
      g.arc(hx, hy, hr, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      if (!isChecked) {
        g.fillStyle = 'rgba(217, 167, 90, 0.42)';
        g.beginPath();
        g.arc(hx, hy, hr * 0.35, 0, Math.PI * 2);
        g.fill();
      }
    }
  }

  // Center spindle star
  g.fillStyle = '#181b20';
  g.strokeStyle = '#9aa3af';
  g.lineWidth = 1.5;
  g.beginPath();
  g.arc(0, 0, r * 0.2, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.restore();

  // Compact tabular counter below
  g.fillStyle = sawedOff ? '#ff8e80' : '#d9cfc2';
  g.font = '700 11px "JetBrains Mono", monospace';
  g.textAlign = 'center';
  g.fillText(sawedOff ? `${remainingChambers}/6 · ×2` : `${remainingChambers}/6`, 0, r + 23);
  g.restore();
}
