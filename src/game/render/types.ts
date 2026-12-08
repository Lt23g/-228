import type {
  AvatarStyle,
  InjuryType,
  ItemType,
  ParticipantState,
  PublicMatchState
} from '../../shared/types';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type Expression = 'neutral' | 'nervous' | 'panic' | 'smirk' | 'hurt' | 'dead';

export interface OpponentVisual {
  id: string;
  slotIndex: number;
  name: string;
  shortName: string;
  avatar: AvatarStyle;
  coatColor: string;
  shirtColor: string;
  skinColor: string;
  hairColor: string;
  hp: number;
  maxHp: number;
  alive: boolean;
  cuffedTurns: number;
  cuffRattle: number; // 0..1 shake timer when skipping turn
  injuries: InjuryType[];
  bloodLevel: number;
  items: ItemType[];
  expression: Expression;
  exprTimer: number;
  breathPhase: number;
  blinkTimer: number;
  isBlinking: boolean;
  sweatDrop: number;
  recoil: number; // 0..1 head/torso snap-back
  recoilDir: number; // -1 or 1
  hitFlash: number; // 0..1 brief visceral impact highlight
  slump: number; // 0..1 KO collapse
  speech: string;
  speechTimer: number;
  // Computed layout coordinates each frame
  screenX: number;
  screenY: number;
  headY: number;
  scale: number;
  hitBox: Rect;
}

export interface DustParticle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
}

export interface SmokeParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  grow: number;
  alpha: number;
  life: number;
  maxLife: number;
  tint: 'gun' | 'cig' | 'bloodMist';
}

export interface SparkParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface BloodParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  dark: boolean;
  stampOnEnd: boolean;
}

export interface ScreenBloodDrop {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  r: number;
  dripLen: number;
  dripSpeed: number;
  alpha: number;
  seed: number;
}

export interface FlyingShell {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  isLive: boolean;
  bounced: boolean;
  life: number;
}

export interface ShotAnimPhase {
  name: 'pickup' | 'spin' | 'aim' | 'cock' | 'fire' | 'putdown';
  dur: number;
}

export interface ShotAnim {
  kind: 'shot';
  shooterId: string;
  targetId: string;
  isLocalPlayer: boolean;
  isSelf: boolean;
  result: 'live' | 'blank';
  damage: number;
  sawedOff: boolean;
  targetDied: boolean;
  phases: ShotAnimPhase[];
  phaseIdx: number;
  phaseTime: number;
  didSpinSound: boolean;
  didCockSound: boolean;
  didFireImpact: boolean;
  onComplete?: () => void;
}

export interface ItemAnim {
  kind: 'item';
  actorId: string;
  isLocalPlayer: boolean;
  item: ItemType;
  targetId?: string;
  peekResult?: 'live' | 'blank';
  ejectedResult?: 'live' | 'blank';
  stolenItem?: ItemType;
  time: number;
  dur: number;
  didTrigger: boolean;
  onComplete?: () => void;
}

export interface ReloadAnim {
  kind: 'reload';
  bulletCount: number;
  time: number;
  dur: number;
  didSound: boolean;
  onComplete?: () => void;
}

export interface SideAnim {
  kind: 'vodka' | 'smoke';
  time: number;
  dur: number;
  didSpark: boolean;
  didExhale: boolean;
}

export type ActiveAnim = ShotAnim | ItemAnim | ReloadAnim | null;

export interface RendererCallbacks {
  onClickOpponent: (opponentId: string) => void;
  onClickDeskVodka: () => void;
  onClickDeskSmoke: () => void;
  onHoverChange?: (hoverText: string | null) => void;
  onHiccupToast?: () => void;
}

export interface VisualSnapshot {
  match: PublicMatchState | null;
  localPlayerId: string;
  targetMode: 'none' | 'shoot' | 'handcuffs' | 'adrenaline';
  paused: boolean;
}

export type ParticipantLookup = (id: string) => ParticipantState | undefined;
