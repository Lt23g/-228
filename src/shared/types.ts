export type AvatarStyle = 'scar' | 'fedora' | 'cap' | 'trench';

export type ItemType =
  | 'handcuffs'
  | 'magnifier'
  | 'beer'
  | 'hacksaw'
  | 'cigarette'
  | 'inverter'
  | 'adrenaline';

export type InjuryType =
  | 'blackEyeL'
  | 'blackEyeR'
  | 'cheekCut'
  | 'lipSplit'
  | 'foreheadGraze'
  | 'nosebleed'
  | 'bruiseJaw'
  | 'neckScratch';

export interface ParticipantState {
  id: string;
  name: string;
  shortName: string;
  isBot: boolean;
  isConnected: boolean;
  avatar: AvatarStyle;
  coatColor: string;
  shirtColor: string;
  skinColor: string;
  hairColor: string;
  hp: number;
  maxHp: number;
  alive: boolean;
  items: ItemType[];
  cuffedTurns: number; // >0 means target skips next turn
  injuries: InjuryType[];
  bloodLevel: number; // 0..1 cumulative blood staining on face/clothes
  drunk: number; // 0..5
  calmTurns: number;
  vodkaLeft: number;
  // AI personality parameters (only relevant for bots)
  riskTolerance?: number;
  spinChance?: number;
}

export interface RevolverState {
  chambers: boolean[]; // length 6; true = live, false = blank
  currentChamber: number; // 0..5
  firedCount: number; // 0..6 checked since reload/spin
  totalBulletsInCyl: number;
  sawedOff: boolean; // true = next shot deals 2 damage
}

export interface MatchStats {
  rounds: number;
  shots: number;
  liveHits: number;
  itemsUsed: number;
  vodkaDrunk: number;
  smokes: number;
  damageDealt: number;
}

export interface MatchState {
  id: string;
  mode: 'single' | 'multi';
  phase: 'waiting' | 'playing' | 'gameover';
  round: number;
  cylindersReloaded: number;
  turnOrder: string[];
  turnIdx: number;
  spunThisTurn: boolean;
  participants: ParticipantState[];
  revolver: RevolverState;
  winnerId: string | null;
  itemsEnabled: boolean;
  stats: MatchStats;
  lastActionSeq: number;
}

// Sanitized state sent to a specific multiplayer client (hides unrevealed chambers)
export interface PublicRevolverState {
  remainingBullets: number;
  remainingChambers: number;
  firedCount: number;
  currentChamber: number;
  totalBulletsInCyl: number;
  sawedOff: boolean;
  knownCurrentChamber: 'live' | 'blank' | null; // only populated if this viewer used magnifier
}

export interface PublicMatchState extends Omit<MatchState, 'revolver'> {
  revolver: PublicRevolverState;
}

export type GameEvent =
  | {
      type: 'shot';
      seq: number;
      shooterId: string;
      targetId: string;
      isSelf: boolean;
      result: 'live' | 'blank';
      damage: number;
      sawedOff: boolean;
      newInjuries: InjuryType[];
      targetDied: boolean;
      bonusTurn: boolean;
      willSpinFirst?: boolean;
      quote?: string;
    }
  | {
      type: 'spin';
      seq: number;
      actorId: string;
    }
  | {
      type: 'item';
      seq: number;
      actorId: string;
      item: ItemType;
      targetId?: string;
      // Result metadata:
      peekResult?: 'live' | 'blank'; // private to actor in MP
      ejectedResult?: 'live' | 'blank';
      stolenItem?: ItemType;
      healedAmount?: number;
      quote?: string;
    }
  | {
      type: 'cuff_skip';
      seq: number;
      actorId: string;
    }
  | {
      type: 'reload';
      seq: number;
      bulletCount: number;
      itemsGranted: Record<string, ItemType[]>;
    }
  | {
      type: 'vodka';
      seq: number;
      actorId: string;
      drunkLevel: number;
    }
  | {
      type: 'smoke_prop';
      seq: number;
      actorId: string;
    }
  | {
      type: 'chat';
      seq: number;
      actorId: string;
      text: string;
    };

// Multiplayer Lobby Room types
export interface RoomPlayerInfo {
  id: string;
  name: string;
  avatar: AvatarStyle;
  isHost: boolean;
  ready: boolean;
}

export interface RoomSummary {
  code: string;
  hostName: string;
  playerCount: number;
  maxPlayers: number;
  maxHp: number;
  itemsEnabled: boolean;
  inProgress: boolean;
}

export interface RoomState {
  code: string;
  hostId: string;
  maxPlayers: number;
  maxHp: number;
  fillWithBots: boolean;
  itemsEnabled: boolean;
  players: RoomPlayerInfo[];
  inProgress: boolean;
}

export type ClientWsMessage =
  | { type: 'list_rooms' }
  | {
      type: 'create_room';
      playerName: string;
      avatar: AvatarStyle;
      maxPlayers: number;
      maxHp: number;
      fillWithBots: boolean;
      itemsEnabled: boolean;
    }
  | {
      type: 'join_room';
      code: string;
      playerName: string;
      avatar: AvatarStyle;
    }
  | { type: 'leave_room' }
  | { type: 'toggle_ready' }
  | { type: 'start_match' }
  | { type: 'restart_match' }
  | { type: 'action_shot'; targetId: string }
  | { type: 'action_spin' }
  | { type: 'action_item'; item: ItemType; targetId?: string }
  | { type: 'action_vodka' }
  | { type: 'action_smoke_prop' }
  | { type: 'chat'; text: string };

export type ServerWsMessage =
  | { type: 'welcome'; clientId: string }
  | { type: 'rooms_list'; rooms: RoomSummary[] }
  | { type: 'room_state'; room: RoomState }
  | { type: 'room_left' }
  | { type: 'match_state'; state: PublicMatchState; event?: GameEvent }
  | { type: 'private_peek'; chamber: 'live' | 'blank' }
  | { type: 'error'; message: string };
