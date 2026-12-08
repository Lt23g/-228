import { getCurrentActorId } from '../../shared/gameRules';
import type { GameEvent, ItemType, ParticipantState, PublicMatchState } from '../../shared/types';
import { soundEngine } from '../soundEngine';
import { drawArticulatedArm, drawDetailedOpponent } from './characterArt';
import {
  drawItemActionOverlay,
  drawOpponentBadge,
  drawScreenBloodOverlay,
  drawSideActionOverlay,
  drawSmokeDeskProp,
  drawSpeechBubble,
  drawTargetReticle,
  drawVodkaDeskProp
} from './propsAndOverlays';
import { drawCylinderWidget, drawFrontRevolver, drawSideRevolver } from './revolverArt';
import type {
  ActiveAnim,
  BloodParticle,
  DustParticle,
  FlyingShell,
  OpponentVisual,
  Rect,
  RendererCallbacks,
  ScreenBloodDrop,
  SideAnim,
  SmokeParticle,
  SparkParticle,
  VisualSnapshot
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

function hitRect(px: number, py: number, r: Rect): boolean {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

const SMOKE_POOL_SIZE = 120;
const SPARK_POOL_SIZE = 90;
const BLOOD_POOL_SIZE = 140;
const SHELL_POOL_SIZE = 16;

export class NoirTableRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private offCanvas: HTMLCanvasElement;
  private offCtx: CanvasRenderingContext2D;
  private bgCache: HTMLCanvasElement;
  private bgCtx: CanvasRenderingContext2D;
  private tableCache: HTMLCanvasElement;
  private tableCtx: CanvasRenderingContext2D;
  private vignetteCache: HTMLCanvasElement;
  private vignetteCtx: CanvasRenderingContext2D;
  private lampGlowSprite: HTMLCanvasElement;
  private decalCanvas: HTMLCanvasElement;
  private decalCtx: CanvasRenderingContext2D;

  private callbacks: RendererCallbacks;
  private snapshot: VisualSnapshot = {
    match: null,
    localPlayerId: 'player',
    targetMode: 'none',
    paused: false
  };

  private opponents: OpponentVisual[] = [];
  private activeAnim: ActiveAnim = null;
  private sideAnim: SideAnim | null = null;

  private rafId: number | null = null;
  private yieldTimerId: ReturnType<typeof setTimeout> | null = null;
  private destroyed = false;
  private lastTs = 0;
  private width = 1280;
  private height = 720;
  private dpr = 1;

  // World motion & cinematic FX
  private time = 0;
  private lampAngle = 0;
  private hitstop = 0;
  private trauma = 0; // decays smoothly; camera shake uses trauma^2
  private flashAlpha = 0;
  private muzzleRoomLight = 0;
  private bloodFlash = 0;
  private chromaticHit = 0;
  private cylAngle = 0;
  private cylTargetAngle = 0;
  private cylSpinVel = 0;
  private hammerAngle = 0;
  private hiccupTimer = 5;
  private hiccupKick = 0;
  private heartbeatTimer = 0;

  // Pointer & hover
  private pointer = { x: 0, y: 0, inside: false };
  private hoveredOpponentId: string | null = null;
  private hoveredDeskItem: 'vodka' | 'smoke' | null = null;
  private hasDecals = false;

  // Pre-allocated zero-GC particle pools
  private dust: DustParticle[] = [];
  private smokePool: SmokeParticle[] = [];
  private sparkPool: SparkParticle[] = [];
  private bloodPool: BloodParticle[] = [];
  private shellPool: FlyingShell[] = [];
  private screenBlood: ScreenBloodDrop[] = [];

  private resizeObserver: ResizeObserver | null = null;

  constructor(canvas: HTMLCanvasElement, callbacks: RendererCallbacks) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    this.ctx = ctx;

    this.offCanvas = document.createElement('canvas');
    this.offCtx = this.offCanvas.getContext('2d')!;
    this.bgCache = document.createElement('canvas');
    this.bgCtx = this.bgCache.getContext('2d')!;
    this.tableCache = document.createElement('canvas');
    this.tableCtx = this.tableCache.getContext('2d')!;
    this.vignetteCache = document.createElement('canvas');
    this.vignetteCtx = this.vignetteCache.getContext('2d')!;
    this.lampGlowSprite = document.createElement('canvas');
    this.lampGlowSprite.width = 256;
    this.lampGlowSprite.height = 128;
    const lg = this.lampGlowSprite.getContext('2d')!;
    const lGrad = lg.createRadialGradient(128, 64, 4, 128, 64, 124);
    lGrad.addColorStop(0, 'rgba(255, 224, 155, 0.14)');
    lGrad.addColorStop(0.55, 'rgba(240, 185, 105, 0.05)');
    lGrad.addColorStop(1, 'rgba(240, 185, 105, 0)');
    lg.fillStyle = lGrad;
    lg.fillRect(0, 0, 256, 128);
    this.decalCanvas = document.createElement('canvas');
    this.decalCtx = this.decalCanvas.getContext('2d')!;

    this.callbacks = callbacks;
    this.initPools();
    this.bindEvents();
    this.resize();
    this.startLoop();
  }

  private initPools(): void {
    this.dust = Array.from({ length: 52 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.7 + Math.random() * 1.9,
      vx: (Math.random() - 0.5) * 0.011,
      vy: -0.004 - Math.random() * 0.01,
      alpha: 0.14 + Math.random() * 0.34
    }));

    this.smokePool = Array.from({ length: SMOKE_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      r: 10,
      grow: 16,
      alpha: 0.4,
      life: 0,
      maxLife: 1.5,
      tint: 'gun'
    }));

    this.sparkPool = Array.from({ length: SPARK_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.3,
      color: '#ffdd77',
      size: 2
    }));

    this.bloodPool = Array.from({ length: BLOOD_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      r: 3,
      life: 0,
      maxLife: 0.55,
      dark: false,
      stampOnEnd: false
    }));

    this.shellPool = Array.from({ length: SHELL_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      rot: 0,
      vrot: 0,
      isLive: true,
      bounced: false,
      life: 0
    }));
  }

  public clearPersistentGore(): void {
    this.decalCtx.clearRect(0, 0, this.width, this.height);
    this.hasDecals = false;
    this.screenBlood = [];
    for (const b of this.bloodPool) b.active = false;
    for (const s of this.shellPool) s.active = false;
  }

  public syncSnapshot(next: VisualSnapshot): void {
    const prevMatchId = this.snapshot.match?.id;
    this.snapshot = next;

    if (next.match && next.match.id !== prevMatchId) {
      this.clearPersistentGore();
      this.activeAnim = null;
      this.sideAnim = null;
      this.opponents = [];
      this.cylSpinVel = 16;
    }

    if (!next.match) {
      this.opponents = [];
      return;
    }

    // Build ordered list of opponents (everyone except localPlayerId, starting after localPlayerId in turnOrder)
    const all = next.match.participants;
    const localIdx = all.findIndex(p => p.id === next.localPlayerId);
    const orderedOpps: ParticipantState[] = [];
    if (localIdx !== -1) {
      for (let i = 1; i < all.length; i++) {
        orderedOpps.push(all[(localIdx + i) % all.length]);
      }
    } else {
      orderedOpps.push(...all);
    }

    const existingMap = new Map(this.opponents.map(o => [o.id, o]));
    this.opponents = orderedOpps.map((p, idx) => {
      const prev = existingMap.get(p.id);
      if (prev) {
        prev.slotIndex = idx;
        prev.name = p.name;
        prev.shortName = p.shortName;
        prev.hp = p.hp;
        prev.maxHp = p.maxHp;
        prev.alive = p.alive;
        prev.cuffedTurns = p.cuffedTurns;
        prev.injuries = [...p.injuries];
        prev.bloodLevel = p.bloodLevel;
        prev.items = [...p.items];
        if (!p.alive) prev.expression = 'dead';
        return prev;
      }
      return {
        id: p.id,
        slotIndex: idx,
        name: p.name,
        shortName: p.shortName,
        avatar: p.avatar,
        coatColor: p.coatColor,
        shirtColor: p.shirtColor,
        skinColor: p.skinColor,
        hairColor: p.hairColor,
        hp: p.hp,
        maxHp: p.maxHp,
        alive: p.alive,
        cuffedTurns: p.cuffedTurns,
        cuffRattle: 0,
        injuries: [...p.injuries],
        bloodLevel: p.bloodLevel,
        items: [...p.items],
        expression: p.alive ? 'neutral' : 'dead',
        exprTimer: 0,
        breathPhase: Math.random() * Math.PI * 2,
        blinkTimer: 1.5 + Math.random() * 3.5,
        isBlinking: false,
        sweatDrop: Math.random(),
        recoil: 0,
        recoilDir: 1,
        hitFlash: 0,
        slump: p.alive ? 0 : 1,
        speech: '',
        speechTimer: 0,
        screenX: this.width * 0.5,
        screenY: this.height * 0.65,
        headY: this.height * 0.45,
        scale: 1,
        hitBox: { x: 0, y: 0, w: 0, h: 0 }
      };
    });
  }

  public setSpeech(participantId: string, text: string, duration = 2.8): void {
    const opp = this.opponents.find(o => o.id === participantId);
    if (!opp) return;
    opp.speech = text;
    opp.speechTimer = duration;
  }

  public isAnimating(): boolean {
    return this.activeAnim !== null;
  }

  public playEvent(ev: GameEvent, onComplete?: () => void): void {
    const localId = this.snapshot.localPlayerId;

    if (ev.type === 'spin') {
      this.cylSpinVel = 24 + Math.random() * 10;
      soundEngine.playCylinderSpin();
      onComplete?.();
      return;
    }

    if (ev.type === 'cuff_skip') {
      soundEngine.playHandcuffs();
      const opp = this.opponents.find(o => o.id === ev.actorId);
      if (opp) {
        opp.cuffRattle = 1.0;
        opp.expression = 'nervous';
        opp.exprTimer = 2.2;
      }
      onComplete?.();
      return;
    }

    if (ev.type === 'chat') {
      this.setSpeech(ev.actorId, ev.text, 3.2);
      onComplete?.();
      return;
    }

    if (ev.type === 'vodka') {
      if (ev.actorId === localId) {
        soundEngine.playVodka();
        this.sideAnim = { kind: 'vodka', time: 0, dur: 1.5, didSpark: false, didExhale: false };
      } else {
        this.setSpeech(ev.actorId, 'За удачу! 40°', 2.2);
      }
      onComplete?.();
      return;
    }

    if (ev.type === 'smoke_prop') {
      if (ev.actorId === localId) {
        soundEngine.playSmoke();
        this.sideAnim = { kind: 'smoke', time: 0, dur: 2.7, didSpark: false, didExhale: false };
      } else {
        const opp = this.opponents.find(o => o.id === ev.actorId);
        if (opp) this.spawnSmoke(opp.screenX + 12, opp.headY + 14, 8, 'cig');
      }
      onComplete?.();
      return;
    }

    if (ev.type === 'reload') {
      this.activeAnim = {
        kind: 'reload',
        bulletCount: ev.bulletCount,
        time: 0,
        dur: 1.35,
        didSound: false,
        onComplete
      };
      return;
    }

    if (ev.type === 'item') {
      const isLocal = ev.actorId === localId;
      if (ev.item === 'cigarette') {
        if (isLocal) {
          soundEngine.playSmoke();
          this.sideAnim = { kind: 'smoke', time: 0, dur: 2.5, didSpark: false, didExhale: false };
        } else {
          soundEngine.playSmoke();
          const opp = this.opponents.find(o => o.id === ev.actorId);
          if (opp) this.spawnSmoke(opp.screenX + 10, opp.headY + 12, 12, 'cig');
        }
        onComplete?.();
        return;
      }

      this.activeAnim = {
        kind: 'item',
        actorId: ev.actorId,
        isLocalPlayer: isLocal,
        item: ev.item,
        targetId: ev.targetId,
        peekResult: ev.peekResult,
        ejectedResult: ev.ejectedResult,
        stolenItem: ev.stolenItem,
        time: 0,
        dur: ev.item === 'magnifier' && isLocal ? 1.85 : 1.15,
        didTrigger: false,
        onComplete
      };
      return;
    }

    if (ev.type === 'shot') {
      const isLocal = ev.shooterId === localId;
      const shooterOpp = this.opponents.find(o => o.id === ev.shooterId);
      const targetOpp = this.opponents.find(o => o.id === ev.targetId);

      if (targetOpp && targetOpp !== shooterOpp) {
        targetOpp.expression = 'panic';
        targetOpp.exprTimer = 2.8;
      }
      if (shooterOpp && ev.isSelf) {
        shooterOpp.expression = 'nervous';
        shooterOpp.exprTimer = 2.8;
      }

      const phases: Array<{ name: 'pickup' | 'spin' | 'aim' | 'cock' | 'fire' | 'putdown'; dur: number }> = [];
      if (!isLocal) phases.push({ name: 'pickup', dur: 0.45 });
      if (ev.willSpinFirst) phases.push({ name: 'spin', dur: 0.85 });
      phases.push({ name: 'aim', dur: isLocal ? (ev.isSelf ? 0.95 : 0.82) : ev.isSelf ? 1.15 : 0.95 });
      phases.push({ name: 'cock', dur: 0.48 });
      phases.push({ name: 'fire', dur: ev.result === 'live' ? 0.92 : 0.65 });
      if (!isLocal) phases.push({ name: 'putdown', dur: 0.38 });

      this.activeAnim = {
        kind: 'shot',
        shooterId: ev.shooterId,
        targetId: ev.targetId,
        isLocalPlayer: isLocal,
        isSelf: ev.isSelf,
        result: ev.result,
        damage: ev.damage,
        sawedOff: ev.sawedOff,
        targetDied: ev.targetDied,
        phases,
        phaseIdx: 0,
        phaseTime: 0,
        didSpinSound: false,
        didCockSound: false,
        didFireImpact: false,
        onComplete
      };
    }
  }

  private getLocalPlayer(): ParticipantState | undefined {
    return this.snapshot.match?.participants.find(p => p.id === this.snapshot.localPlayerId);
  }

  private getDeskRegions(): { vodka: Rect; smoke: Rect } {
    const w = this.width;
    const h = this.height;
    const tableY = h * 0.66;
    return {
      vodka: { x: w * 0.04, y: tableY - 30, w: Math.min(138, w * 0.18), h: h * 0.3 },
      smoke: {
        x: w * 0.96 - Math.min(142, w * 0.18),
        y: tableY - 16,
        w: Math.min(142, w * 0.18),
        h: h * 0.28
      }
    };
  }

  private bindEvents(): void {
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerleave', this.handlePointerLeave);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);

    if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.canvas.parentElement);
    } else {
      window.addEventListener('resize', this.handleWindowResize);
    }
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    if (this.yieldTimerId !== null) clearTimeout(this.yieldTimerId);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerleave', this.handlePointerLeave);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('resize', this.handleWindowResize);
    if (this.resizeObserver) this.resizeObserver.disconnect();
  }

  private handleWindowResize = (): void => {
    this.resize();
  };

  private getCanvasPoint(e: PointerEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  private handlePointerMove = (e: PointerEvent): void => {
    const p = this.getCanvasPoint(e);
    this.pointer.x = p.x;
    this.pointer.y = p.y;
    this.pointer.inside = true;

    this.hoveredOpponentId = null;
    this.hoveredDeskItem = null;

    const match = this.snapshot.match;
    if (!match || match.phase !== 'playing' || this.snapshot.paused) {
      this.canvas.style.cursor = 'default';
      return;
    }

    const isMyTurn = getCurrentActorId(match as never) === this.snapshot.localPlayerId;
    if (isMyTurn && !this.activeAnim) {
      for (const opp of this.opponents) {
        if (opp.alive && hitRect(p.x, p.y, opp.hitBox)) {
          this.hoveredOpponentId = opp.id;
          break;
        }
      }
    }

    if (!this.hoveredOpponentId) {
      const regs = this.getDeskRegions();
      if (hitRect(p.x, p.y, regs.vodka)) this.hoveredDeskItem = 'vodka';
      else if (hitRect(p.x, p.y, regs.smoke)) this.hoveredDeskItem = 'smoke';
    }

    if (this.hoveredOpponentId) {
      this.canvas.style.cursor = 'crosshair';
    } else if (this.hoveredDeskItem) {
      this.canvas.style.cursor = 'pointer';
    } else {
      this.canvas.style.cursor = 'default';
    }
  };

  private handlePointerLeave = (): void => {
    this.pointer.inside = false;
    this.hoveredOpponentId = null;
    this.hoveredDeskItem = null;
  };

  private handlePointerDown = (e: PointerEvent): void => {
    const match = this.snapshot.match;
    if (!match || match.phase !== 'playing' || this.snapshot.paused) return;
    const p = this.getCanvasPoint(e);
    this.pointer.x = p.x;
    this.pointer.y = p.y;

    const isMyTurn = getCurrentActorId(match as never) === this.snapshot.localPlayerId;
    if (isMyTurn && !this.activeAnim) {
      for (const opp of this.opponents) {
        if (opp.alive && hitRect(p.x, p.y, opp.hitBox)) {
          this.callbacks.onClickOpponent(opp.id);
          return;
        }
      }
    }

    const regs = this.getDeskRegions();
    if (hitRect(p.x, p.y, regs.vodka)) {
      this.callbacks.onClickDeskVodka();
      return;
    }
    if (hitRect(p.x, p.y, regs.smoke)) {
      this.callbacks.onClickDeskSmoke();
    }
  };

  private resize(): void {
    const parent = this.canvas.parentElement;
    const w = Math.max(320, parent ? parent.clientWidth : window.innerWidth);
    const h = Math.max(240, parent ? parent.clientHeight : window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.width = w;
    this.height = h;
    this.dpr = dpr;

    for (const c of [this.canvas, this.offCanvas, this.bgCache, this.tableCache, this.vignetteCache]) {
      c.width = Math.floor(w * dpr);
      c.height = Math.floor(h * dpr);
    }
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;

    // Preserve decals on resize by scaling into new decal canvas
    const prevDecals = document.createElement('canvas');
    prevDecals.width = this.decalCanvas.width || 1;
    prevDecals.height = this.decalCanvas.height || 1;
    if (this.decalCanvas.width > 0 && this.decalCanvas.height > 0) {
      prevDecals.getContext('2d')?.drawImage(this.decalCanvas, 0, 0);
    }
    this.decalCanvas.width = Math.floor(w * dpr);
    this.decalCanvas.height = Math.floor(h * dpr);

    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.offCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.tableCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.vignetteCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.decalCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (prevDecals.width > 1) {
      this.decalCtx.drawImage(prevDecals, 0, 0, w, h);
    }

    this.buildStaticBackdropCache();
  }

  /**
   * Pre-renders rich underground brick cellar wall, damp cracks, pipes & shadows once per resize.
   */
  private buildStaticBackdropCache(): void {
    const g = this.bgCtx;
    const w = this.width;
    const h = this.height;
    const tableY = h * 0.66;

    // Deep cellar ambient radial gradient
    const bgGrad = g.createRadialGradient(w * 0.5, h * 0.24, 18, w * 0.5, h * 0.48, Math.max(w, h) * 0.85);
    bgGrad.addColorStop(0, '#2a1f18');
    bgGrad.addColorStop(0.42, '#141010');
    bgGrad.addColorStop(1, '#060507');
    g.fillStyle = bgGrad;
    g.fillRect(0, 0, w, h);

    // Subtle brickwork mortar grid on cellar wall
    g.save();
    const brickH = 26;
    const brickW = 64;
    for (let row = 0; row * brickH < tableY + 20; row++) {
      const y = row * brickH;
      const offset = (row % 2) * (brickW * 0.5);
      for (let col = -1; col * brickW < w + brickW; col++) {
        const x = col * brickW + offset;
        const shade = ((row * 17 + col * 31) % 7) * 0.008;
        g.fillStyle = `rgba(255, 220, 180, ${0.012 + shade})`;
        g.fillRect(x + 1, y + 1, brickW - 2, brickH - 2);
      }
    }
    g.restore();

    // Vertical dark wood wainscoting / concrete seams
    g.strokeStyle = 'rgba(0, 0, 0, 0.32)';
    g.lineWidth = 2;
    for (let x = 0; x < w; x += Math.max(84, w / 12)) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, tableY + 12);
      g.stroke();
    }

    // Damp wall stains & hairline plaster cracks
    g.strokeStyle = 'rgba(0, 0, 0, 0.38)';
    g.lineWidth = 1.2;
    const cracks = [
      [0.18, 0.14],
      [0.78, 0.22],
      [0.44, 0.12]
    ];
    for (const [cx, cy] of cracks) {
      g.beginPath();
      let x = cx * w;
      let y = cy * h;
      g.moveTo(x, y);
      for (let i = 0; i < 6; i++) {
        x += (i % 2 === 0 ? 1 : -1) * 14;
        y += 18;
        g.lineTo(x, y);
      }
      g.stroke();
    }

    // Overhead dark steel pipe running across upper background
    g.fillStyle = '#121012';
    g.fillRect(0, h * 0.08, w, 10);
    g.strokeStyle = 'rgba(255, 210, 150, 0.09)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(0, h * 0.08 + 2);
    g.lineTo(w, h * 0.08 + 2);
    g.stroke();

    // Pre-bake mahogany table & worn emerald felt onto tableCache
    const tg = this.tableCtx;
    tg.clearRect(0, 0, w, h);
    const woodGrad = tg.createLinearGradient(0, tableY, 0, h);
    woodGrad.addColorStop(0, '#3a2419');
    woodGrad.addColorStop(0.14, '#24150f');
    woodGrad.addColorStop(1, '#100806');
    tg.fillStyle = woodGrad;
    tg.beginPath();
    tg.moveTo(-20, tableY + 12);
    tg.quadraticCurveTo(w * 0.5, tableY - 26, w + 20, tableY + 12);
    tg.lineTo(w + 20, h + 20);
    tg.lineTo(-20, h + 20);
    tg.closePath();
    tg.fill();

    const feltGrad = tg.createRadialGradient(
      w * 0.5,
      tableY + 58,
      20,
      w * 0.5,
      tableY + 95,
      w * 0.54
    );
    feltGrad.addColorStop(0, '#274736');
    feltGrad.addColorStop(0.55, '#162b20');
    feltGrad.addColorStop(1, '#0b1611');
    tg.fillStyle = feltGrad;
    tg.strokeStyle = '#5e3d28';
    tg.lineWidth = 3.2;
    tg.beginPath();
    tg.ellipse(w * 0.5, tableY + h * 0.24, w * 0.45, h * 0.23, 0, 0, Math.PI * 2);
    tg.fill();
    tg.stroke();

    tg.strokeStyle = 'rgba(217, 167, 90, 0.24)';
    tg.lineWidth = 1.5;
    tg.beginPath();
    tg.ellipse(w * 0.5, tableY + h * 0.24, w * 0.415, h * 0.2, 0, 0, Math.PI * 2);
    tg.stroke();

    // Pre-bake full-viewport noir vignette onto vignetteCache
    const vg = this.vignetteCtx;
    vg.clearRect(0, 0, w, h);
    const vigInner = Math.max(20, Math.max(w, h) * 0.34);
    const vigOuter = Math.max(w, h) * 0.72;
    const vig = vg.createRadialGradient(w * 0.5, h * 0.45, vigInner, w * 0.5, h * 0.5, vigOuter);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(4, 3, 5, 0.68)');
    vg.fillStyle = vig;
    vg.fillRect(0, 0, w, h);
  }

  // ==================== PARTICLE & PERSISTENT BLOOD DECAL SPAWNERS ====================

  private spawnSmoke(x: number, y: number, count: number, tint: 'gun' | 'cig' | 'bloodMist'): void {
    let spawned = 0;
    for (let i = 0; i < this.smokePool.length && spawned < count; i++) {
      const p = this.smokePool[i];
      if (p.active) continue;
      p.active = true;
      const ang = Math.random() * Math.PI * 2;
      const spd = tint === 'bloodMist' ? 35 + Math.random() * 95 : 20 + Math.random() * 65;
      p.x = x + (Math.random() - 0.5) * 14;
      p.y = y + (Math.random() - 0.5) * 12;
      p.vx = Math.cos(ang) * spd * (tint === 'cig' ? 0.35 : 0.65);
      p.vy = tint === 'bloodMist' ? Math.sin(ang) * spd * 0.5 - 15 : -28 - Math.random() * 44;
      p.r = tint === 'bloodMist' ? 12 + Math.random() * 20 : 8 + Math.random() * 16;
      p.grow = tint === 'bloodMist' ? 28 : 18 + Math.random() * 18;
      p.alpha = tint === 'bloodMist' ? 0.52 : tint === 'gun' ? 0.48 : 0.34;
      p.life = 0;
      p.maxLife = tint === 'bloodMist' ? 0.7 + Math.random() * 0.45 : 1.8 + Math.random() * 1.4;
      p.tint = tint;
      spawned++;
    }
  }

  private spawnSparks(x: number, y: number, count: number, colorA = '#ffdd77', colorB = '#ff8c38'): void {
    let spawned = 0;
    for (let i = 0; i < this.sparkPool.length && spawned < count; i++) {
      const sp = this.sparkPool[i];
      if (sp.active) continue;
      sp.active = true;
      const ang = -Math.PI * 0.92 + Math.random() * Math.PI * 0.84;
      const spd = 95 + Math.random() * 240;
      sp.x = x;
      sp.y = y;
      sp.vx = Math.cos(ang) * spd;
      sp.vy = Math.sin(ang) * spd - 35;
      sp.life = 0;
      sp.maxLife = 0.24 + Math.random() * 0.26;
      sp.color = Math.random() < 0.5 ? colorA : colorB;
      sp.size = 1.6 + Math.random() * 1.6;
      spawned++;
    }
  }

  /**
   * Stamps realistic dark arterial blood splatters (core blot + directional streaks + gravity drips)
   * onto the persistent decal canvas behind the victim or on the table!
   */
  private stampBloodSplatter(x: number, y: number, intensity: number, dirX: number): void {
    this.hasDecals = true;
    const g = this.decalCtx;
    g.save();

    // Central dark arterial spray cluster
    const count = Math.round(10 * intensity);
    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * 78 * intensity;
      const dx = x + dirX * (15 + Math.random() * 55 * intensity) + spread * 0.7;
      const dy = y + (Math.random() - 0.5) * 68 * intensity;
      const r = (2.5 + Math.random() * 9.5) * Math.min(1.5, intensity);

      const grad = g.createRadialGradient(dx, dy, r * 0.1, dx, dy, r);
      grad.addColorStop(0, 'rgba(92, 5, 8, 0.88)');
      grad.addColorStop(0.65, 'rgba(66, 3, 6, 0.78)');
      grad.addColorStop(1, 'rgba(38, 2, 4, 0)');
      g.fillStyle = grad;
      g.beginPath();
      g.ellipse(dx, dy, r * (0.9 + Math.random() * 0.8), r * 0.75, Math.atan2(dy - y, dx - x), 0, Math.PI * 2);
      g.fill();

      // Long thin gravity drip running down cellar wall
      if (Math.random() < 0.42 && dy < this.height * 0.65) {
        const dripLen = 22 + Math.random() * 58 * intensity;
        g.strokeStyle = 'rgba(78, 4, 7, 0.72)';
        g.lineWidth = Math.max(1.2, r * 0.28);
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(dx, dy);
        g.lineTo(dx + (Math.random() - 0.5) * 3, Math.min(this.height * 0.66, dy + dripLen));
        g.stroke();
      }
    }

    // Fine satellite cast-off droplets
    const satCount = Math.round(24 * intensity);
    for (let i = 0; i < satCount; i++) {
      const ang = (Math.random() - 0.5) * Math.PI * 1.4 + (dirX < 0 ? Math.PI : 0);
      const dist = 28 + Math.random() * 115 * intensity;
      const sx = x + Math.cos(ang) * dist;
      const sy = y + Math.sin(ang) * dist * 0.75;
      const sr = 1 + Math.random() * 2.8;
      g.fillStyle = Math.random() < 0.5 ? 'rgba(104, 7, 10, 0.82)' : 'rgba(58, 3, 5, 0.78)';
      g.beginPath();
      g.ellipse(sx, sy, sr * 1.6, sr * 0.85, ang, 0, Math.PI * 2);
      g.fill();
    }

    // Wet blood splash onto the green felt table directly below victim
    const tableY = this.height * 0.66;
    const poolCount = Math.round(5 * intensity);
    for (let i = 0; i < poolCount; i++) {
      const tx = x + (Math.random() - 0.5) * 90;
      const ty = tableY + 18 + Math.random() * 55;
      const tr = 6 + Math.random() * 14 * intensity;
      const tGrad = g.createRadialGradient(tx, ty, 1, tx, ty, tr);
      tGrad.addColorStop(0, 'rgba(84, 5, 8, 0.76)');
      tGrad.addColorStop(0.7, 'rgba(48, 3, 5, 0.58)');
      tGrad.addColorStop(1, 'rgba(30, 2, 3, 0)');
      g.fillStyle = tGrad;
      g.beginPath();
      g.ellipse(tx, ty, tr * 1.5, tr * 0.62, 0, 0, Math.PI * 2);
      g.fill();
    }

    g.restore();
  }

  private spawnBloodBurst(x: number, y: number, heavy: boolean, dirX: number): void {
    const count = heavy ? 46 : 26;
    let spawned = 0;
    for (let i = 0; i < this.bloodPool.length && spawned < count; i++) {
      const b = this.bloodPool[i];
      if (b.active) continue;
      b.active = true;
      const ang = (Math.random() - 0.5) * 1.8 + (dirX < 0 ? Math.PI : 0);
      const spd = (heavy ? 120 : 85) + Math.random() * (heavy ? 280 : 195);
      b.x = x + (Math.random() - 0.5) * 12;
      b.y = y + (Math.random() - 0.5) * 12;
      b.vx = Math.cos(ang) * spd;
      b.vy = Math.sin(ang) * spd - 65;
      b.r = (heavy ? 2.4 : 1.8) + Math.random() * 3.6;
      b.life = 0;
      b.maxLife = 0.35 + Math.random() * 0.45;
      b.dark = Math.random() < 0.45;
      b.stampOnEnd = Math.random() < 0.35;
      spawned++;
    }
    this.spawnSmoke(x, y, heavy ? 12 : 6, 'bloodMist');
    this.stampBloodSplatter(x, y, heavy ? 1.55 : 1.0, dirX);
  }

  private spawnScreenBlood(heavy: boolean): void {
    const count = heavy ? 12 : 6;
    for (let i = 0; i < count; i++) {
      // Cluster splatters around screen edges so center view stays readable!
      const edge = Math.floor(Math.random() * 4);
      let nx = Math.random();
      let ny = Math.random();
      if (edge === 0) nx = 0.03 + Math.random() * 0.24;
      else if (edge === 1) nx = 0.73 + Math.random() * 0.24;
      else if (edge === 2) ny = 0.04 + Math.random() * 0.22;
      else ny = 0.72 + Math.random() * 0.22;

      this.screenBlood.push({
        x: nx,
        y: ny,
        r: (heavy ? 18 : 11) + Math.random() * (heavy ? 26 : 18),
        dripLen: 2,
        dripSpeed: 10 + Math.random() * 24,
        alpha: 0.72 + Math.random() * 0.25,
        seed: Math.random() * 10
      });
    }
    if (this.screenBlood.length > 26) {
      this.screenBlood.splice(0, this.screenBlood.length - 26);
    }
  }

  private spawnFlyingShell(isLive: boolean): void {
    const tableY = this.height * 0.66;
    for (const sh of this.shellPool) {
      if (sh.active) continue;
      sh.active = true;
      sh.x = this.width * 0.5;
      sh.y = tableY + 34;
      sh.vx = (Math.random() < 0.5 ? -1 : 1) * (95 + Math.random() * 90);
      sh.vy = -170 - Math.random() * 75;
      sh.rot = Math.random() * Math.PI * 2;
      sh.vrot = (Math.random() - 0.5) * 18;
      sh.isLive = isLive;
      sh.bounced = false;
      sh.life = 0;
      break;
    }
  }

  private stampSpentShellOnTable(x: number, y: number, rot: number, isLive: boolean): void {
    this.hasDecals = true;
    const g = this.decalCtx;
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    // Shadow
    g.fillStyle = 'rgba(0,0,0,0.45)';
    g.fillRect(-9, 2, 18, 6);
    // Brass casing body
    g.fillStyle = isLive ? '#c99738' : '#7b7f86';
    g.strokeStyle = '#241b0d';
    g.lineWidth = 1;
    g.fillRect(-9, -3, 14, 6);
    g.strokeRect(-9, -3, 14, 6);
    // Lead/copper tip if ejected live bullet!
    if (isLive) {
      g.fillStyle = '#a85a3a';
      g.beginPath();
      g.arc(5, 0, 3, -Math.PI / 2, Math.PI / 2);
      g.fill();
    }
    g.restore();
  }

  // ==================== SIMULATION LOOP ====================

  private startLoop(): void {
    const step = (ts: number) => {
      if (this.destroyed) return;
      const frameStart = performance.now();
      if (!this.lastTs) this.lastTs = ts;
      const rawDt = (ts - this.lastTs) / 1000;
      this.lastTs = ts;
      const dt = Math.min(rawDt, 0.05);

      this.update(dt);
      this.render();

      const elapsed = performance.now() - frameStart;
      if (elapsed > 10) {
        // Yield briefly on software CPU renderers so browser input & compositor stay snappy
        this.yieldTimerId = setTimeout(() => {
          this.yieldTimerId = null;
          if (!this.destroyed) this.rafId = requestAnimationFrame(step);
        }, 20);
      } else {
        this.rafId = requestAnimationFrame(step);
      }
    };
    this.rafId = requestAnimationFrame(step);
  }

  private update(dt: number): void {
    // Camera flashes, shake & hitstop always decay in real time
    this.trauma = Math.max(0, this.trauma - dt * 1.45);
    this.flashAlpha = Math.max(0, this.flashAlpha - dt * 3.8);
    this.muzzleRoomLight = Math.max(0, this.muzzleRoomLight - dt * 5.2);
    this.bloodFlash = Math.max(0, this.bloodFlash - dt * 1.35);
    this.chromaticHit = Math.max(0, this.chromaticHit - dt * 2.2);
    this.hiccupKick = Math.max(0, this.hiccupKick - dt * 4.5);

    if (this.snapshot.paused) return;

    // Hitstop freeze frame on heavy gunshot impact
    if (this.hitstop > 0) {
      this.hitstop = Math.max(0, this.hitstop - dt);
      return;
    }

    this.time += dt;
    this.lampAngle = Math.sin(this.time * 0.85) * 0.13 + Math.sin(this.time * 0.37) * 0.03;

    // Drunk hiccups for local player
    const localPlayer = this.getLocalPlayer();
    const drunk = localPlayer?.drunk ?? 0;
    if (drunk >= 2.2 && this.snapshot.match?.phase === 'playing') {
      this.hiccupTimer -= dt;
      if (this.hiccupTimer <= 0) {
        this.hiccupTimer = 5.5 + Math.random() * 5.0 - drunk * 0.55;
        this.hiccupKick = 1.0;
        this.callbacks.onHiccupToast?.();
      }
    }

    // Cylinder spinning physics
    if (this.cylSpinVel > 0.05) {
      this.cylAngle += this.cylSpinVel * dt;
      this.cylSpinVel *= Math.pow(0.08, dt);
      this.cylTargetAngle = this.cylAngle;
    } else {
      this.cylSpinVel = 0;
      this.cylAngle = lerp(this.cylAngle, this.cylTargetAngle, Math.min(1, dt * 12));
    }

    // Tension heartbeat audio
    const match = this.snapshot.match;
    if (match && match.phase === 'playing') {
      const danger = match.revolver.remainingBullets / Math.max(1, match.revolver.remainingChambers);
      const isAimOrCock =
        this.activeAnim?.kind === 'shot' &&
        (this.activeAnim.phases[this.activeAnim.phaseIdx]?.name === 'aim' ||
          this.activeAnim.phases[this.activeAnim.phaseIdx]?.name === 'cock');
      if (isAimOrCock || (danger >= 0.34 && localPlayer && localPlayer.hp <= 2)) {
        this.heartbeatTimer -= dt;
        if (this.heartbeatTimer <= 0) {
          soundEngine.playHeartbeat(clamp(danger * 1.35, 0.35, 0.92));
          this.heartbeatTimer = clamp(1.12 - danger * 0.62, 0.48, 1.05);
        }
      }
    }

    // Screen blood drips slowly crawl downward
    for (const d of this.screenBlood) {
      if (d.dripLen < 120) {
        d.dripLen += d.dripSpeed * dt;
      }
      if (localPlayer && localPlayer.hp >= localPlayer.maxHp) {
        d.alpha = Math.max(0, d.alpha - dt * 0.15);
      }
    }

    // Opponents ambient animation
    for (const opp of this.opponents) {
      const stress =
        opp.expression === 'panic' || opp.expression === 'nervous' || opp.cuffedTurns > 0
          ? 2.4
          : 1.0;
      opp.breathPhase += dt * 1.85 * stress;
      opp.cuffRattle = Math.max(0, opp.cuffRattle - dt * 1.4);
      opp.hitFlash = Math.max(0, opp.hitFlash - dt * 6.5);

      if (opp.alive) {
        opp.blinkTimer -= dt;
        if (opp.blinkTimer <= 0) {
          opp.isBlinking = !opp.isBlinking;
          opp.blinkTimer = opp.isBlinking ? 0.13 : 2.1 + Math.random() * 3.8;
        }
        if (opp.exprTimer > 0) {
          opp.exprTimer -= dt;
          if (opp.exprTimer <= 0) opp.expression = 'neutral';
        }
        opp.recoil = Math.max(0, opp.recoil - dt * 2.5);
        opp.sweatDrop = (opp.sweatDrop + dt * (stress > 1.5 ? 0.48 : 0.12)) % 1;
      } else {
        opp.slump = Math.min(1, opp.slump + dt * 2.1);
      }

      if (opp.speechTimer > 0) {
        opp.speechTimer -= dt;
        if (opp.speechTimer <= 0) opp.speech = '';
      }
    }

    // Update active choreography animation
    this.updateActiveAnim(dt);

    // Update side animation (vodka / smoke)
    if (this.sideAnim) {
      this.sideAnim.time += dt;
      if (this.sideAnim.kind === 'smoke') {
        const t = this.sideAnim.time;
        if (!this.sideAnim.didSpark && t >= 0.22) {
          this.sideAnim.didSpark = true;
          this.spawnSparks(this.width * 0.56, this.height * 0.72, 20);
        }
        if (!this.sideAnim.didExhale && t >= 1.15) {
          this.sideAnim.didExhale = true;
          this.spawnSmoke(this.width * 0.54, this.height * 0.62, 18, 'cig');
        }
        if (t > 0.35 && t < 2.45 && Math.random() < dt * 15) {
          this.spawnSmoke(this.width * 0.58, this.height * 0.72, 1, 'cig');
        }
      }
      if (this.sideAnim.time >= this.sideAnim.dur) {
        this.sideAnim = null;
      }
    }

    // Dust motes
    for (const d of this.dust) {
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.y < 0) {
        d.y = 1;
        d.x = Math.random();
      }
      if (d.x < 0) d.x = 1;
      if (d.x > 1) d.x = 0;
    }

    // Smoke pool
    for (let i = 0; i < this.smokePool.length; i++) {
      const s = this.smokePool[i];
      if (!s.active) continue;
      s.life += dt;
      s.x += (s.vx + Math.sin(this.time * 1.4 + i) * 12) * dt;
      s.y += s.vy * dt;
      s.r += s.grow * dt;
      if (s.life >= s.maxLife) s.active = false;
    }

    // Sparks pool
    for (const sp of this.sparkPool) {
      if (!sp.active) continue;
      sp.life += dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 460 * dt;
      if (sp.life >= sp.maxLife) sp.active = false;
    }

    // Physics blood droplets pool
    const tableY = this.height * 0.66;
    for (const b of this.bloodPool) {
      if (!b.active) continue;
      b.life += dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += 680 * dt;
      if (b.life >= b.maxLife || b.y > tableY + 85) {
        if (b.stampOnEnd && b.y < this.height * 0.88) {
          this.hasDecals = true;
          this.decalCtx.fillStyle = b.dark ? 'rgba(64, 3, 6, 0.75)' : 'rgba(108, 7, 11, 0.72)';
          this.decalCtx.beginPath();
          this.decalCtx.ellipse(b.x, b.y, b.r * 1.35, b.r * 0.75, 0, 0, Math.PI * 2);
          this.decalCtx.fill();
        }
        b.active = false;
      }
    }

    // Flying brass shells pool
    for (const sh of this.shellPool) {
      if (!sh.active) continue;
      sh.life += dt;
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.vy += 620 * dt;
      sh.rot += sh.vrot * dt;
      const landingY = tableY + 58 + (Math.sin(sh.rot) * 14);
      if (sh.y >= landingY) {
        if (!sh.bounced) {
          sh.bounced = true;
          sh.y = landingY;
          sh.vy = -sh.vy * 0.35;
          sh.vx *= 0.55;
          sh.vrot *= 0.45;
        } else {
          this.stampSpentShellOnTable(sh.x, landingY, sh.rot, sh.isLive);
          sh.active = false;
        }
      }
      if (sh.life > 2.2) sh.active = false;
    }
  }

  private updateActiveAnim(dt: number): void {
    const anim = this.activeAnim;
    if (!anim) return;

    if (anim.kind === 'reload') {
      anim.time += dt;
      if (!anim.didSound && anim.time >= 0.15) {
        anim.didSound = true;
        this.cylSpinVel = 22 + Math.random() * 8;
        soundEngine.playReload();
        setTimeout(() => soundEngine.playCylinderSpin(), 520);
      }
      if (anim.time >= anim.dur) {
        const done = anim.onComplete;
        this.activeAnim = null;
        done?.();
      }
      return;
    }

    if (anim.kind === 'item') {
      anim.time += dt;
      const tableY = this.height * 0.66;
      if (!anim.didTrigger && anim.time >= 0.2) {
        anim.didTrigger = true;
        if (anim.item === 'handcuffs') {
          soundEngine.playHandcuffs();
          const tOpp = this.opponents.find(o => o.id === anim.targetId);
          if (tOpp) {
            tOpp.cuffRattle = 1.0;
            tOpp.expression = 'panic';
            tOpp.exprTimer = 2.4;
            this.spawnSparks(tOpp.screenX, tOpp.screenY + 8, 12, '#e2e8f0', '#94a3b8');
          }
        } else if (anim.item === 'magnifier') {
          soundEngine.playMagnifier();
        } else if (anim.item === 'hacksaw') {
          soundEngine.playHacksaw();
          this.spawnSparks(this.width * 0.5, tableY + 46, 28, '#fef08a', '#fb923c');
        } else if (anim.item === 'beer') {
          soundEngine.playBeer();
          this.cylTargetAngle += Math.PI / 3;
          this.spawnFlyingShell(anim.ejectedResult === 'live');
        } else if (anim.item === 'inverter') {
          soundEngine.playInverter();
          this.spawnSparks(this.width * 0.5, tableY + 52, 22, '#bae6fd', '#38bdf8');
        } else if (anim.item === 'adrenaline') {
          soundEngine.playAdrenaline();
          this.trauma = Math.max(this.trauma, 0.35);
        }
      }
      if (anim.item === 'hacksaw' && anim.time < anim.dur * 0.75 && Math.random() < dt * 24) {
        this.spawnSparks(this.width * 0.5, tableY + 46, 2, '#fef08a', '#f97316');
      }
      if (anim.time >= anim.dur) {
        const done = anim.onComplete;
        this.activeAnim = null;
        done?.();
      }
      return;
    }

    if (anim.kind === 'shot') {
      const cur = anim.phases[anim.phaseIdx];
      anim.phaseTime += dt;
      const p = clamp(anim.phaseTime / cur.dur, 0, 1);

      if (cur.name === 'spin' && !anim.didSpinSound) {
        anim.didSpinSound = true;
        this.cylSpinVel = 24;
        soundEngine.playCylinderSpin();
      }
      if (cur.name === 'cock') {
        if (!anim.didCockSound) {
          anim.didCockSound = true;
          soundEngine.playHammerCock();
        }
        this.hammerAngle = easeOutCubic(p);
      }
      if (cur.name === 'fire' && !anim.didFireImpact) {
        anim.didFireImpact = true;
        this.hammerAngle = 0;
        this.cylTargetAngle += Math.PI / 3;
        this.triggerShotImpactFX(anim);
      }

      if (anim.phaseTime >= cur.dur) {
        anim.phaseIdx++;
        anim.phaseTime = 0;
        if (anim.phaseIdx >= anim.phases.length) {
          const done = anim.onComplete;
          this.activeAnim = null;
          this.hammerAngle = 0;
          done?.();
        }
      }
    }
  }

  private triggerShotImpactFX(anim: Extract<ActiveAnim, { kind: 'shot' }>): void {
    const shooterOpp = this.opponents.find(o => o.id === anim.shooterId);
    const targetOpp = this.opponents.find(o => o.id === anim.targetId);
    const hitLocal = anim.targetId === this.snapshot.localPlayerId;

    let muzzleX = this.width * 0.5;
    let muzzleY = this.height * 0.5;

    if (anim.isLocalPlayer) {
      if (anim.isSelf) {
        muzzleX = this.width * 0.72;
        muzzleY = this.height * 0.46;
      } else if (targetOpp) {
        muzzleX = lerp(this.width * 0.5, targetOpp.screenX, 0.55);
        muzzleY = lerp(this.height * 0.85, targetOpp.headY, 0.55);
      }
    } else if (shooterOpp) {
      if (anim.isSelf) {
        muzzleX = shooterOpp.screenX + 26 * shooterOpp.scale;
        muzzleY = shooterOpp.headY;
      } else if (hitLocal) {
        muzzleX = shooterOpp.screenX;
        muzzleY = shooterOpp.headY + 26 * shooterOpp.scale;
      } else if (targetOpp) {
        muzzleX = lerp(shooterOpp.screenX, targetOpp.screenX, 0.38);
        muzzleY = shooterOpp.headY + 14 * shooterOpp.scale;
      }
    }

    if (anim.result === 'live') {
      const heavy = anim.sawedOff || anim.damage >= 2;
      soundEngine.playGunshot(heavy, true);
      this.hitstop = heavy ? 0.068 : 0.048; // Crisp tactile freeze frame!
      this.trauma = hitLocal ? 1.0 : heavy ? 0.92 : 0.72;
      this.flashAlpha = heavy ? 1.0 : 0.88;
      this.muzzleRoomLight = 1.0;
      this.chromaticHit = heavy ? 1.0 : 0.68;

      this.spawnSmoke(muzzleX, muzzleY, heavy ? 34 : 24, 'gun');
      this.spawnSparks(muzzleX, muzzleY, heavy ? 34 : 22);

      if (hitLocal) {
        this.bloodFlash = heavy ? 1.0 : 0.82;
        this.spawnScreenBlood(heavy);
      } else if (targetOpp) {
        targetOpp.recoil = heavy ? 1.25 : 0.95;
        targetOpp.recoilDir = shooterOpp && shooterOpp.screenX < targetOpp.screenX ? 1 : -1;
        targetOpp.hitFlash = 1.0;
        targetOpp.expression = anim.targetDied ? 'dead' : 'hurt';
        targetOpp.exprTimer = 3.2;
        this.spawnBloodBurst(targetOpp.screenX, targetOpp.headY + 4, heavy, targetOpp.recoilDir);
      }
    } else {
      soundEngine.playDryClick();
      this.trauma = Math.max(this.trauma, 0.18);
      this.spawnSmoke(muzzleX, muzzleY, 5, 'gun');

      if (targetOpp && !anim.isSelf) {
        targetOpp.expression = 'smirk';
        targetOpp.exprTimer = 2.4;
      } else if (shooterOpp && anim.isSelf) {
        shooterOpp.expression = 'smirk';
        shooterOpp.exprTimer = 2.4;
      }
    }
  }

  // ==================== RENDER PIPELINE ====================

  private getDrunkAimOffset(): { x: number; y: number } {
    const local = this.getLocalPlayer();
    const d = local?.drunk ?? 0;
    const calmMult = (local?.calmTurns ?? 0) > 0 ? 0.5 : 1.0;
    const amp = (d * 13 + 1.4) * calmMult;
    return {
      x: Math.sin(this.time * 2.4) * amp + Math.cos(this.time * 5.1) * amp * 0.35,
      y: Math.cos(this.time * 1.9) * amp * 0.75 + Math.sin(this.time * 4.3) * amp * 0.3
    };
  }

  private drawLampAndBeam(g: CanvasRenderingContext2D, w: number, h: number): void {
    const pivotX = w * 0.5;
    const pivotY = -6;
    const cordLen = Math.min(96, Math.max(70, h * 0.125));
    const lampX = pivotX + Math.sin(this.lampAngle) * cordLen;
    const lampY = pivotY + Math.cos(this.lampAngle) * cordLen;

    const swayShift = Math.sin(this.lampAngle) * w * 0.32;
    const boost = this.muzzleRoomLight * 0.24;
    const coneGrad = g.createLinearGradient(lampX, lampY, w * 0.5 + swayShift, h * 0.96);
    coneGrad.addColorStop(0, `rgba(255, 214, 140, ${0.32 + boost})`);
    coneGrad.addColorStop(0.38, `rgba(238, 174, 92, ${0.14 + boost * 0.6})`);
    coneGrad.addColorStop(0.76, `rgba(204, 138, 66, ${0.05 + boost * 0.3})`);
    coneGrad.addColorStop(1, 'rgba(204, 138, 66, 0)');

    g.save();
    g.beginPath();
    g.moveTo(lampX - 24, lampY + 12);
    g.lineTo(lampX + 24, lampY + 12);
    g.lineTo(w * 0.94 + swayShift, h * 1.02);
    g.lineTo(w * 0.06 + swayShift, h * 1.02);
    g.closePath();
    g.fillStyle = coneGrad;
    g.fill();
    g.restore();

    g.save();
    g.strokeStyle = '#1b1817';
    g.lineWidth = 2.6;
    g.beginPath();
    g.moveTo(pivotX, 0);
    g.lineTo(lampX, lampY);
    g.stroke();

    g.translate(lampX, lampY);
    g.rotate(-this.lampAngle * 0.72);
    g.fillStyle = '#1d221f';
    g.strokeStyle = '#534c3f';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(-10, -2);
    g.lineTo(10, -2);
    g.lineTo(34, 16);
    g.lineTo(-34, 16);
    g.closePath();
    g.fill();
    g.stroke();

    const bulbGrad = g.createRadialGradient(0, 16, 2, 0, 16, 30);
    bulbGrad.addColorStop(0, 'rgba(255, 248, 224, 1)');
    bulbGrad.addColorStop(0.35, 'rgba(255, 210, 122, 0.78)');
    bulbGrad.addColorStop(1, 'rgba(255, 190, 90, 0)');
    g.fillStyle = bulbGrad;
    g.beginPath();
    g.arc(0, 16, 30, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  private drawTableAndProps(g: CanvasRenderingContext2D, w: number, h: number, tableY: number): void {
    // Blit pre-baked mahogany table & emerald felt
    g.drawImage(this.tableCache, 0, 0, w, h);

    // Soft pre-baked tungsten light pool gliding smoothly across felt
    const lampShiftX = Math.sin(this.lampAngle) * 68;
    const glowW = w * 0.56;
    const glowH = h * 0.24;
    g.drawImage(
      this.lampGlowSprite,
      w * 0.5 + lampShiftX - glowW * 0.5,
      tableY + 72 - glowH * 0.5,
      glowW,
      glowH
    );

    // Persistent blood pools & spent brass shells on the table portion of decalCanvas
    if (this.hasDecals) {
      g.save();
      g.beginPath();
      g.rect(0, tableY - 12, w, h - tableY + 12);
      g.clip();
      g.drawImage(this.decalCanvas, 0, 0, w, h);
      g.restore();
    }

    // Center revolver resting on the felt when idle (or during title showcase!)
    const gunHeld = this.activeAnim?.kind === 'shot';
    const sawedOff = this.snapshot.match?.revolver.sawedOff ?? false;
    if (!gunHeld) {
      g.save();
      const gx = w * 0.5;
      const gy = tableY + 54;
      g.fillStyle = 'rgba(0,0,0,0.48)';
      g.beginPath();
      g.ellipse(gx + 5, gy + 13, 48, 15, 0.08, 0, Math.PI * 2);
      g.fill();

      const wobble = this.cylSpinVel > 0.5 ? Math.sin(this.time * 36) * 0.06 : 0;
      const titleTilt =
        !this.snapshot.match && this.pointer.inside
          ? clamp((this.pointer.x - w * 0.5) / (w * 0.5), -1, 1) * 0.14
          : 0;
      drawSideRevolver(
        g,
        gx - 6,
        gy,
        1.12,
        0.12 + wobble + titleTilt,
        false,
        0,
        0,
        sawedOff,
        this.cylAngle
      );
      g.restore();
    }

    // Desk props (Vodka & Smoke)
    const local = this.getLocalPlayer();
    drawVodkaDeskProp(
      g,
      w,
      tableY,
      local?.vodkaLeft ?? 6,
      this.hoveredDeskItem === 'vodka',
      this.sideAnim?.kind === 'vodka'
    );
    drawSmokeDeskProp(g, w, tableY, this.hoveredDeskItem === 'smoke');
  }

  private drawOpponentRevolverAction(g: CanvasRenderingContext2D, w: number, tableY: number): void {
    const anim = this.activeAnim;
    if (!anim || anim.kind !== 'shot' || anim.isLocalPlayer) return;
    const opp = this.opponents.find(o => o.id === anim.shooterId);
    if (!opp) return;

    const cur = anim.phases[anim.phaseIdx];
    const p = clamp(anim.phaseTime / cur.dur, 0, 1);
    const s = opp.scale;

    const tableCenter = { x: w * 0.5, y: tableY + 52 };
    const shoulder = { x: opp.screenX + 44 * s, y: opp.screenY - 38 * s };

    const match = this.snapshot.match;
    const danger = match
      ? match.revolver.remainingBullets / Math.max(1, match.revolver.remainingChambers)
      : 0.2;
    const trembleAmp =
      cur.name === 'aim' || cur.name === 'cock' ? (1.8 + danger * 5.8) * s : 0;
    const jx = (Math.random() - 0.5) * trembleAmp;
    const jy = (Math.random() - 0.5) * trembleAmp;

    const muzzleFlash =
      cur.name === 'fire' && anim.result === 'live' && p < 0.25 ? 1 - p / 0.25 : 0;

    if (cur.name === 'pickup') {
      const e = easeInOutQuad(p);
      const gx = lerp(tableCenter.x, opp.screenX + 54 * s, e);
      const gy = lerp(tableCenter.y, opp.screenY - 12 * s, e);
      drawArticulatedArm(g, shoulder.x, shoulder.y, gx, gy, s, opp.coatColor, opp.shirtColor, opp.skinColor);
      drawSideRevolver(g, gx, gy, 0.98 * s, lerp(0.15, -0.35, e), true, 0, 0, anim.sawedOff, this.cylAngle);
      return;
    }

    if (cur.name === 'spin') {
      const gx = opp.screenX + 52 * s;
      const gy = opp.screenY - 22 * s;
      drawArticulatedArm(g, shoulder.x, shoulder.y, gx, gy, s, opp.coatColor, opp.shirtColor, opp.skinColor);
      drawSideRevolver(
        g,
        gx,
        gy,
        1.02 * s,
        -0.25 + Math.sin(p * Math.PI * 6) * 0.12,
        true,
        0,
        0,
        anim.sawedOff,
        this.cylAngle
      );
      return;
    }

    if (cur.name === 'putdown') {
      const e = easeInOutQuad(p);
      const gx = lerp(opp.screenX + 50 * s, tableCenter.x, e);
      const gy = lerp(opp.screenY - 18 * s, tableCenter.y, e);
      drawArticulatedArm(g, shoulder.x, shoulder.y, gx, gy, s, opp.coatColor, opp.shirtColor, opp.skinColor);
      drawSideRevolver(g, gx, gy, 0.98 * s, lerp(-0.25, 0.12, e), true, 0, 0, anim.sawedOff, this.cylAngle);
      return;
    }

    const aimProg = cur.name === 'aim' ? easeOutCubic(p) : 1;
    const recoilKick =
      cur.name === 'fire' && anim.result === 'live'
        ? Math.sin(Math.min(1, p * 3.5) * Math.PI) * (anim.sawedOff ? 26 : 18) * s
        : cur.name === 'fire'
        ? Math.sin(Math.min(1, p * 5) * Math.PI) * 3.5 * s
        : 0;

    if (anim.isSelf) {
      const startX = opp.screenX + 54 * s;
      const startY = opp.screenY - 18 * s;
      const templeX = opp.screenX + 66 * s + jx + recoilKick;
      const templeY = opp.headY + 2 * s + jy - recoilKick * 0.35;
      const gx = lerp(startX, templeX, aimProg);
      const gy = lerp(startY, templeY, aimProg);
      const rot = lerp(-0.35, 0.04, aimProg) - recoilKick * 0.012;

      drawArticulatedArm(g, shoulder.x, shoulder.y, gx + 16 * s, gy + 14 * s, s, opp.coatColor, opp.shirtColor, opp.skinColor);
      drawSideRevolver(g, gx, gy, 1.0 * s, rot, true, this.hammerAngle, muzzleFlash, anim.sawedOff, this.cylAngle);
    } else if (anim.targetId === this.snapshot.localPlayerId) {
      // Aiming directly down the barrel at the local player!
      const startX = opp.screenX + 50 * s;
      const startY = opp.screenY - 16 * s;
      const aimX = opp.screenX + jx * 1.2;
      const aimY = opp.headY + 34 * s + jy * 1.2 - recoilKick * 0.85;
      const gx = lerp(startX, aimX, aimProg);
      const gy = lerp(startY, aimY, aimProg);

      drawArticulatedArm(g, shoulder.x, shoulder.y, gx, gy + 14 * s, s, opp.coatColor, opp.shirtColor, opp.skinColor);
      if (aimProg > 0.45) {
        const frontScale = lerp(0.95, 1.52, (aimProg - 0.45) / 0.55) * s;
        drawFrontRevolver(g, gx, gy, frontScale, this.cylAngle, muzzleFlash, anim.sawedOff, opp.skinColor);
      } else {
        drawSideRevolver(g, gx, gy, 1.0 * s, -0.15, true, this.hammerAngle, 0, anim.sawedOff, this.cylAngle);
      }
    } else {
      const targetOpp = this.opponents.find(o => o.id === anim.targetId);
      if (!targetOpp) return;
      const dir = targetOpp.screenX < opp.screenX ? -1 : 1;
      const startX = opp.screenX + 46 * s;
      const startY = opp.screenY - 16 * s;
      const aimX = opp.screenX + dir * 56 * s + jx - dir * recoilKick;
      const aimY = opp.headY + 12 * s + jy;

      const gx = lerp(startX, aimX, aimProg);
      const gy = lerp(startY, aimY, aimProg);
      const angle = Math.atan2(targetOpp.headY - gy, targetOpp.screenX - gx);

      drawArticulatedArm(g, shoulder.x, shoulder.y, gx - dir * 14 * s, gy + 10 * s, s, opp.coatColor, opp.shirtColor, opp.skinColor, dir);
      if (dir < 0) {
        drawSideRevolver(g, gx, gy, 1.0 * s, angle - Math.PI, true, this.hammerAngle, muzzleFlash, anim.sawedOff, this.cylAngle);
      } else {
        drawSideRevolver(g, gx, gy, 1.0 * s, angle, false, this.hammerAngle, muzzleFlash, anim.sawedOff, this.cylAngle);
      }
    }
  }

  private drawLocalFirstPersonRevolver(g: CanvasRenderingContext2D, w: number, h: number): void {
    const anim = this.activeAnim;
    if (!anim || anim.kind !== 'shot' || !anim.isLocalPlayer) return;

    const cur = anim.phases[anim.phaseIdx];
    const p = clamp(anim.phaseTime / cur.dur, 0, 1);

    const aimProg = cur.name === 'aim' ? easeOutCubic(p) : 1;
    const recoil =
      cur.name === 'fire' && anim.result === 'live'
        ? Math.sin(Math.min(1, p * 3) * Math.PI) * (anim.sawedOff ? 72 : 54)
        : cur.name === 'fire'
        ? Math.sin(Math.min(1, p * 5) * Math.PI) * 9
        : 0;

    const muzzleFlash =
      cur.name === 'fire' && anim.result === 'live' && p < 0.28 ? 1 - p / 0.28 : 0;

    const local = this.getLocalPlayer();
    const match = this.snapshot.match;
    const danger = match
      ? match.revolver.remainingBullets / Math.max(1, match.revolver.remainingChambers)
      : 0.2;
    const calmMult = (local?.calmTurns ?? 0) > 0 ? 0.45 : 1.0;
    const shakeAmp = (2.4 + danger * 7 + (local?.drunk ?? 0) * 3.8) * calmMult;
    const tx = Math.sin(this.time * 24) * shakeAmp * 0.5 + (Math.random() - 0.5) * shakeAmp;
    const ty = Math.cos(this.time * 21) * shakeAmp * 0.5 + (Math.random() - 0.5) * shakeAmp;

    if (anim.isSelf) {
      const startX = w * 0.68;
      const startY = h * 1.15;
      const endX = w * 0.72 + tx + recoil * 0.72;
      const endY = h * 0.56 + ty - recoil * 0.45;
      const gx = lerp(startX, endX, aimProg);
      const gy = lerp(startY, endY, aimProg);
      const rot = lerp(0.55, -0.14, aimProg) + recoil * 0.008;
      const sc = clamp(Math.min(w, h) / 210, 1.8, 3.0);

      g.save();
      g.translate(gx, gy);
      g.rotate(rot);

      // Coat sleeve forearm
      g.strokeStyle = '#1b1718';
      g.lineWidth = 44 * (sc * 0.5);
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(22 * sc, 34 * sc);
      g.lineTo(98 * sc, 114 * sc);
      g.stroke();

      // Gripping hand
      g.fillStyle = '#c4987b';
      g.strokeStyle = '#3b2419';
      g.lineWidth = 2.5;
      g.beginPath();
      g.ellipse(22 * sc, 24 * sc, 15 * sc, 18 * sc, -0.35, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      drawSideRevolver(g, 0, 0, sc, 0, true, this.hammerAngle, muzzleFlash, anim.sawedOff, this.cylAngle);
      g.restore();
    } else {
      const targetOpp = this.opponents.find(o => o.id === anim.targetId);
      const targetX = targetOpp ? targetOpp.screenX : w * 0.5;
      const targetY = targetOpp ? targetOpp.headY + 12 : h * 0.4;

      const drift = this.getDrunkAimOffset();
      const aimX = lerp(w * 0.55, lerp(w * 0.5, targetX, 0.62) + drift.x * 0.7, aimProg) + tx;
      const aimY = lerp(h * 1.15, h * 0.77 + drift.y * 0.5, aimProg) + ty + recoil;

      const angleToTarget = Math.atan2(targetY - aimY, targetX - aimX);
      const lean = clamp((targetX - w * 0.5) / (w * 0.5), -1, 1);

      g.save();
      g.translate(aimX, aimY);
      g.rotate(lean * 0.28 + (angleToTarget + Math.PI / 2) * 0.25);

      const sc = clamp(Math.min(w, h) / 355, 1.0, 1.58);
      g.scale(sc, sc);

      // Coat sleeve & shirt cuff
      g.fillStyle = '#181517';
      g.beginPath();
      g.moveTo(-30, 170);
      g.lineTo(-22, 54);
      g.lineTo(24, 54);
      g.lineTo(36, 170);
      g.closePath();
      g.fill();
      g.fillStyle = '#dcd4c8';
      g.fillRect(-20, 48, 40, 10);

      // Rear perspective barrel with beveled steel top strap & vented rib
      const barTop = anim.sawedOff ? -76 : -106;
      const barGrad = g.createLinearGradient(-13, barTop, 13, -10);
      barGrad.addColorStop(0, anim.sawedOff ? '#68240e' : '#23272d');
      barGrad.addColorStop(0.38, anim.sawedOff ? '#b45309' : '#858f9c');
      barGrad.addColorStop(0.62, anim.sawedOff ? '#d97706' : '#a8b2bf');
      barGrad.addColorStop(1, '#262a30');
      g.fillStyle = barGrad;
      g.strokeStyle = anim.sawedOff ? '#ff7033' : '#0f1115';
      g.lineWidth = 1.9;
      g.beginPath();
      g.moveTo(-8.5, barTop);
      g.lineTo(8.5, barTop);
      g.lineTo(14, -18);
      g.lineTo(-14, -18);
      g.closePath();
      g.fill();
      g.stroke();

      // Central barrel sighting rib
      g.fillStyle = anim.sawedOff ? '#4a1809' : '#2a2e35';
      g.fillRect(-3.2, barTop + 3, 6.4, -18 - barTop - 5);

      if (!anim.sawedOff) {
        // Sharp front blade sight
        g.fillStyle = '#181a1f';
        g.fillRect(-2.2, barTop - 10, 4.4, 11);
        g.fillStyle = '#e85549';
        g.fillRect(-1.2, barTop - 8, 2.4, 3);
      }

      // Fluted cylinder rear shoulders + peeking brass cartridge rims
      const cylGrad = g.createLinearGradient(-27, -10, 27, -10);
      cylGrad.addColorStop(0, '#2a2f36');
      cylGrad.addColorStop(0.3, '#6b7480');
      cylGrad.addColorStop(0.5, '#8e98a6');
      cylGrad.addColorStop(0.7, '#58606b');
      cylGrad.addColorStop(1, '#22262c');
      g.fillStyle = cylGrad;
      g.strokeStyle = '#0e1014';
      g.lineWidth = 1.8;
      g.beginPath();
      g.ellipse(0, -10, 27, 21, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      // Rear brass cartridge rims visible beside frame
      g.fillStyle = '#c4933a';
      g.strokeStyle = '#33240d';
      g.lineWidth = 1;
      for (const rx of [-18.5, 18.5]) {
        g.beginPath();
        g.arc(rx, -9, 4.2, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }

      // Machined rear sight frame & top notch
      g.fillStyle = '#353a42';
      g.strokeStyle = '#0f1115';
      g.lineWidth = 1.8;
      g.beginPath();
      g.roundRect(-14, -20, 28, 44, 4);
      g.fill();
      g.stroke();
      g.fillStyle = '#14171c';
      g.fillRect(-4, -20, 8, 6);

      // Checkered walnut grip visible under hammer
      g.fillStyle = '#5c3119';
      g.beginPath();
      g.roundRect(-11, 16, 22, 26, 4);
      g.fill();
      g.stroke();

      // Cocking hammer spur pulling back smoothly toward camera
      const cockShift = this.hammerAngle * 15;
      g.fillStyle = '#b4bec9';
      g.strokeStyle = '#181b20';
      g.beginPath();
      g.roundRect(-5, -13 + cockShift, 10, 17, 2.5);
      g.fill();
      g.stroke();
      // Knurled hammer grooves
      g.strokeStyle = 'rgba(0,0,0,0.45)';
      g.lineWidth = 1;
      for (let gy = -9; gy <= -1; gy += 3) {
        g.beginPath();
        g.moveTo(-3.5, gy + cockShift);
        g.lineTo(3.5, gy + cockShift);
        g.stroke();
      }

      // Shaded gripping hand with curled fingers & thumb on hammer
      const handGrad = g.createRadialGradient(-4, 34, 4, 0, 44, 32);
      handGrad.addColorStop(0, '#d8aa8c');
      handGrad.addColorStop(0.7, '#b28265');
      handGrad.addColorStop(1, '#78503c');
      g.fillStyle = handGrad;
      g.strokeStyle = '#3c251a';
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(2, 46, 24, 26, 0.08, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      // Curled knuckles wrapping right side
      for (const fy of [28, 37, 46]) {
        g.beginPath();
        g.roundRect(10, fy, 15, 9, 4);
        g.fill();
        g.stroke();
      }
      // Thumb reaching up toward hammer spur
      g.beginPath();
      g.ellipse(-15, 22 + cockShift * 0.45, 8.5, 14, 0.34, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      if (muzzleFlash > 0.05) {
        const fr = (anim.sawedOff ? 68 : 48) + muzzleFlash * 64;
        const fg = g.createRadialGradient(0, barTop - 6, 5, 0, barTop - 6, fr);
        fg.addColorStop(0, 'rgba(255,255,245,1)');
        fg.addColorStop(0.4, `rgba(255,195,70,${muzzleFlash})`);
        fg.addColorStop(1, 'rgba(255,70,10,0)');
        g.fillStyle = fg;
        g.beginPath();
        g.arc(0, barTop - 6, fr, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();

      if (targetOpp && (cur.name === 'aim' || cur.name === 'cock')) {
        drawTargetReticle(
          g,
          targetOpp.screenX,
          targetOpp.headY + 10,
          targetOpp.scale,
          true,
          this.time,
          drift.x,
          drift.y,
          'shoot'
        );
      }
    }
  }

  private drawParticles(g: CanvasRenderingContext2D, w: number, h: number): void {
    const swayX = Math.sin(this.lampAngle) * w * 0.25;

    // Floating cellar dust motes lit by cone
    for (const d of this.dust) {
      const px = d.x * w;
      const py = d.y * h;
      const distFromCone = Math.abs(px - (w * 0.5 + swayX * (py / h)));
      const inLight = clamp(1 - distFromCone / (w * 0.34), 0.1, 1);
      g.fillStyle = `rgba(255, 224, 168, ${d.alpha * inLight})`;
      g.beginPath();
      g.arc(px, py, d.r, 0, Math.PI * 2);
      g.fill();
    }

    // Smoke & arterial blood mist
    for (const s of this.smokePool) {
      if (!s.active) continue;
      const lifeP = s.life / s.maxLife;
      const a = s.alpha * Math.sin(lifeP * Math.PI);
      if (s.tint === 'bloodMist') {
        const sg = g.createRadialGradient(s.x, s.y, 1, s.x, s.y, s.r);
        sg.addColorStop(0, `rgba(118, 8, 12, ${a})`);
        sg.addColorStop(1, 'rgba(72, 4, 7, 0)');
        g.fillStyle = sg;
      } else {
        const distFromCone = Math.abs(s.x - (w * 0.5 + swayX * (s.y / h)));
        const warm = clamp(1 - distFromCone / (w * 0.36), 0, 1);
        const rCol = Math.round(lerp(150, 242, warm));
        const gCol = Math.round(lerp(154, 212, warm));
        const bCol = Math.round(lerp(162, 174, warm));
        const sg = g.createRadialGradient(s.x, s.y, 1, s.x, s.y, s.r);
        sg.addColorStop(0, `rgba(${rCol}, ${gCol}, ${bCol}, ${a})`);
        sg.addColorStop(1, `rgba(${rCol}, ${gCol}, ${bCol}, 0)`);
        g.fillStyle = sg;
      }
      g.beginPath();
      g.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      g.fill();
    }

    // Physics blood droplets arcing through air
    for (const b of this.bloodPool) {
      if (!b.active) continue;
      const a = 1 - b.life / b.maxLife;
      g.fillStyle = b.dark ? `rgba(68, 4, 7, ${a})` : `rgba(128, 10, 14, ${a})`;
      const ang = Math.atan2(b.vy, b.vx);
      g.beginPath();
      g.ellipse(b.x, b.y, b.r * 1.8, b.r * 0.72, ang, 0, Math.PI * 2);
      g.fill();
    }

    // Flying brass/blank casings
    for (const sh of this.shellPool) {
      if (!sh.active) continue;
      g.save();
      g.translate(sh.x, sh.y);
      g.rotate(sh.rot);
      g.fillStyle = sh.isLive ? '#d4a13c' : '#858b94';
      g.strokeStyle = '#241b0d';
      g.lineWidth = 1;
      g.fillRect(-8, -3, 13, 6);
      g.strokeRect(-8, -3, 13, 6);
      if (sh.isLive) {
        g.fillStyle = '#b45c38';
        g.beginPath();
        g.arc(5, 0, 3, -Math.PI / 2, Math.PI / 2);
        g.fill();
      }
      g.restore();
    }

    // Incandescent sparks
    for (const sp of this.sparkPool) {
      if (!sp.active) continue;
      const a = 1 - sp.life / sp.maxLife;
      g.fillStyle = sp.color;
      g.globalAlpha = a;
      g.beginPath();
      g.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }

  private renderSceneTo(g: CanvasRenderingContext2D, w: number, h: number): void {
    const tableY = h * 0.66;
    g.clearRect(0, 0, w, h);

    // 1. Static cached brick cellar wall
    g.drawImage(this.bgCache, 0, 0, w, h);

    // 2. Persistent wall blood splatters (clipped above table)
    if (this.hasDecals) {
      g.save();
      g.beginPath();
      g.rect(0, 0, w, tableY + 12);
      g.clip();
      g.drawImage(this.decalCanvas, 0, 0, w, h);
      g.restore();
    }

    // 3. Swinging overhead lamp & dynamic volumetric cone
    this.drawLampAndBeam(g, w, h);

    // 4. Opponents seated across the table
    const match = this.snapshot.match;
    const currentActorId = match ? getCurrentActorId(match as never) : null;
    const isMyTurn = currentActorId === this.snapshot.localPlayerId;
    const drift = this.getDrunkAimOffset();

    const count = this.opponents.length;
    const compactBadges = w < 560 && count >= 3;
    for (const opp of this.opponents) {
      const margin = count === 1 ? 0.5 : count === 2 ? 0.3 : count === 3 ? (w < 500 ? 0.17 : 0.2) : 0.14;
      const t = count === 1 ? 0.5 : opp.slotIndex / Math.max(1, count - 1);
      const baseX = lerp(w * margin, w * (1 - margin), t);
      const archOffset = count > 1 ? Math.sin(t * Math.PI) * -18 : -10;
      const scale = clamp(Math.min(w / (count * 205 + 100), h / 470), 0.52, 1.18);
      const breath = opp.alive ? Math.sin(opp.breathPhase) * 2.6 * scale : 0;
      const slumpY = easeInOutQuad(opp.slump) * 116 * scale;
      const cx = baseX;
      const cy = tableY + archOffset + 12 * scale + slumpY;
      const headY = cy - 94 * scale + breath;

      opp.screenX = cx;
      opp.screenY = cy;
      opp.headY = headY;
      opp.scale = scale;
      opp.hitBox = {
        x: cx - 64 * scale,
        y: headY - 58 * scale,
        w: 128 * scale,
        h: 178 * scale
      };

      const isShooter = this.activeAnim?.kind === 'shot' && this.activeAnim.shooterId === opp.id;
      const isShooterSelf = isShooter && this.activeAnim?.kind === 'shot' && this.activeAnim.isSelf;
      const isShooterCocking =
        isShooterSelf &&
        this.activeAnim?.kind === 'shot' &&
        this.activeAnim.phases[this.activeAnim.phaseIdx]?.name === 'cock';

      drawDetailedOpponent(
        g,
        opp,
        cx,
        cy,
        scale,
        this.time,
        this.lampAngle,
        this.pointer.x,
        this.pointer.y,
        this.pointer.inside,
        isShooter,
        isShooterSelf,
        isShooterCocking,
        currentActorId === opp.id,
        this.muzzleRoomLight
      );

      const isHover = this.hoveredOpponentId === opp.id && isMyTurn && !this.activeAnim;
      const badgeLift = opp.avatar === 'fedora' ? 76 : opp.avatar === 'cap' ? 66 : 60;
      drawOpponentBadge(
        g,
        opp,
        cx,
        headY - badgeLift * scale,
        scale,
        currentActorId === opp.id,
        isHover,
        this.snapshot.targetMode,
        compactBadges
      );

      if (opp.alive && (this.snapshot.targetMode !== 'none' || isHover)) {
        drawTargetReticle(
          g,
          cx,
          headY + 12 * scale,
          scale,
          isHover,
          this.time,
          drift.x,
          drift.y,
          this.snapshot.targetMode
        );
      }

      if (opp.speech && opp.speechTimer > 0) {
        drawSpeechBubble(g, cx, headY - (badgeLift + 38) * scale, opp.speech, w);
      }
    }

    // 5. Table, felt, persistent table gore/shells, center revolver, Vodka & Smoke props
    this.drawTableAndProps(g, w, h, tableY);

    // 6. Opponent IK arm + revolver action (above table & heads!)
    this.drawOpponentRevolverAction(g, w, tableY);

    // 7. Tactical item animation overlay (flying cuffs, hacksaw, magnifier, beer, inverter, adrenaline)
    if (this.activeAnim?.kind === 'item') {
      drawItemActionOverlay(g, w, h, tableY, this.activeAnim, this.opponents, this.time);
    }

    // 8. Particles (dust, smoke, blood droplets, shells, sparks)
    this.drawParticles(g, w, h);

    // 9. Local player's first-person revolver
    this.drawLocalFirstPersonRevolver(g, w, h);

    // 10. Foreground Vodka shot / Cigarette + Zippo animation
    if (this.sideAnim) {
      drawSideActionOverlay(g, w, h, this.sideAnim, this.time);
    }
  }

  private render(): void {
    const w = this.width;
    const h = this.height;
    if (w <= 0 || h <= 0) return;

    const ctx = this.ctx;
    const local = this.getLocalPlayer();
    const drunk = local?.drunk ?? 0;
    const needsOffscreen = drunk >= 1 || this.chromaticHit > 0.05;

    // Drunk sway & hiccup kick
    const swayX = drunk > 0 ? Math.sin(this.time * 1.35) * drunk * 7.5 : 0;
    const swayY = drunk > 0 ? Math.cos(this.time * 1.85) * drunk * 5.0 - this.hiccupKick * 14 : 0;
    const swayRot = drunk > 0 ? Math.sin(this.time * 0.95) * drunk * 0.017 : 0;
    const zoom = 1 + (drunk > 0 ? drunk * 0.018 : 0);

    // Trauma-squared realistic camera shake
    const shakeMag = this.trauma * this.trauma * 28;
    const shX = shakeMag > 0.1 ? (Math.random() - 0.5) * shakeMag : 0;
    const shY = shakeMag > 0.1 ? (Math.random() - 0.5) * shakeMag : 0;

    if (needsOffscreen) {
      this.renderSceneTo(this.offCtx, w, h);
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.translate(w * 0.5 + swayX + shX, h * 0.5 + swayY + shY);
      ctx.rotate(swayRot);
      ctx.scale(zoom, zoom);
      ctx.drawImage(this.offCanvas, -w * 0.5, -h * 0.5, w, h);

      const split =
        (drunk >= 1 ? drunk * 3.8 * (0.7 + 0.3 * Math.sin(this.time * 2.3)) : 0) +
        this.chromaticHit * 9;
      const ghostAlpha = clamp(
        (drunk >= 1 ? 0.11 + drunk * 0.055 : 0) + this.chromaticHit * 0.22,
        0,
        0.38
      );
      ctx.globalAlpha = ghostAlpha;
      ctx.drawImage(this.offCanvas, -w * 0.5 - split, -h * 0.5 + split * 0.25, w, h);
      ctx.drawImage(this.offCanvas, -w * 0.5 + split, -h * 0.5 - split * 0.25, w, h);
      ctx.globalAlpha = 1;
      ctx.restore();
    } else if (shX !== 0 || shY !== 0 || swayX !== 0 || swayY !== 0 || swayRot !== 0) {
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.translate(w * 0.5 + swayX + shX, h * 0.5 + swayY + shY);
      ctx.rotate(swayRot);
      ctx.scale(zoom, zoom);
      ctx.translate(-w * 0.5, -h * 0.5);
      this.renderSceneTo(ctx, w, h);
      ctx.restore();
    } else {
      this.renderSceneTo(ctx, w, h);
    }

    // First-person arterial blood splatters & gravity drips on screen edges
    drawScreenBloodOverlay(ctx, w, h, this.screenBlood);

    // Noir vignette (pre-baked static pass + lightweight low-HP arterial pulse)
    ctx.drawImage(this.vignetteCache, 0, 0, w, h);
    if (drunk >= 1) {
      ctx.globalAlpha = clamp(drunk * 0.14, 0, 0.42);
      ctx.drawImage(this.vignetteCache, 0, 0, w, h);
      ctx.globalAlpha = 1;
    }
    if (local && local.alive && local.hp === 1) {
      const lowHpPulse = 0.14 + Math.sin(this.time * 5.2) * 0.07;
      ctx.strokeStyle = `rgba(118, 10, 14, ${lowHpPulse * 2.2})`;
      ctx.lineWidth = Math.max(w, h) * 0.06;
      ctx.strokeRect(0, 0, w, h);
    }

    // Muzzle flash illumination over viewport
    if (this.flashAlpha > 0.01) {
      ctx.fillStyle = `rgba(255, 228, 175, ${this.flashAlpha * 0.52})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Arterial impact flash when player is shot
    if (this.bloodFlash > 0.01) {
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.14, w * 0.5, h * 0.5, Math.max(w, h) * 0.68);
      bg.addColorStop(0, `rgba(145, 12, 14, ${this.bloodFlash * 0.22})`);
      bg.addColorStop(1, `rgba(110, 6, 8, ${this.bloodFlash * 0.84})`);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
    }

    // Crisp metallic rotating cylinder widget in top-right corner during gameplay
    const match = this.snapshot.match;
    if (match && match.phase !== 'waiting') {
      drawCylinderWidget(
        ctx,
        w,
        h,
        this.cylAngle,
        match.revolver.currentChamber,
        match.revolver.firedCount,
        match.revolver.remainingChambers,
        match.revolver.sawedOff,
        match.revolver.knownCurrentChamber
      );
    }
  }
}
