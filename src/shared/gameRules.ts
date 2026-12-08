import { ALL_ITEM_TYPES, CHARACTER_PROFILES } from './profiles.ts';
import type {
  AvatarStyle,
  GameEvent,
  InjuryType,
  ItemType,
  MatchState,
  ParticipantState,
  PublicMatchState
} from './types.ts';

export type RngFn = () => number;

const ALL_INJURIES: InjuryType[] = [
  'blackEyeL',
  'cheekCut',
  'lipSplit',
  'foreheadGraze',
  'nosebleed',
  'blackEyeR',
  'bruiseJaw',
  'neckScratch'
];

const MAX_ITEMS_PER_PLAYER = 6;

export function pickRandom<T>(arr: readonly T[], rng: RngFn = Math.random): T {
  return arr[Math.floor(rng() * arr.length)];
}

export function getRemainingBullets(state: MatchState): number {
  let count = 0;
  const rem = 6 - state.revolver.firedCount;
  for (let i = 0; i < rem; i++) {
    const idx = (state.revolver.currentChamber + i) % 6;
    if (state.revolver.chambers[idx]) count++;
  }
  return count;
}

export function getRemainingChambers(state: MatchState): number {
  return Math.max(1, 6 - state.revolver.firedCount);
}

export function getCurrentActorId(state: MatchState): string {
  return state.turnOrder[state.turnIdx];
}

export function getParticipant(state: MatchState, id: string): ParticipantState | undefined {
  return state.participants.find(p => p.id === id);
}

export function getAliveParticipants(state: MatchState): ParticipantState[] {
  return state.participants.filter(p => p.alive);
}

export function loadCylinder(
  state: MatchState,
  bulletCount: number,
  rng: RngFn = Math.random
): void {
  const clamped = Math.max(1, Math.min(4, bulletCount));
  const chambers = [false, false, false, false, false, false];
  let placed = 0;
  while (placed < clamped) {
    const idx = Math.floor(rng() * 6);
    if (!chambers[idx]) {
      chambers[idx] = true;
      placed++;
    }
  }
  state.revolver = {
    chambers,
    currentChamber: Math.floor(rng() * 6),
    firedCount: 0,
    totalBulletsInCyl: clamped,
    sawedOff: false
  };
}

export function grantRoundItems(
  state: MatchState,
  countPerPlayer: number,
  rng: RngFn = Math.random
): Record<string, ItemType[]> {
  const granted: Record<string, ItemType[]> = {};
  if (!state.itemsEnabled) return granted;

  for (const p of state.participants) {
    if (!p.alive) continue;
    const given: ItemType[] = [];
    for (let i = 0; i < countPerPlayer; i++) {
      if (p.items.length >= MAX_ITEMS_PER_PLAYER) break;
      const item = pickRandom(ALL_ITEM_TYPES, rng);
      p.items.push(item);
      given.push(item);
    }
    if (given.length > 0) {
      granted[p.id] = given;
    }
  }
  return granted;
}

export interface CreateMatchOptions {
  id: string;
  mode: 'single' | 'multi';
  maxHp: number;
  itemsEnabled: boolean;
  humans: Array<{ id: string; name: string; avatar: AvatarStyle }>;
  botCount: number;
  rng?: RngFn;
}

export function createMatch(opts: CreateMatchOptions): MatchState {
  const rng = opts.rng ?? Math.random;
  const maxHp = Math.max(2, Math.min(5, opts.maxHp));
  const participants: ParticipantState[] = [];

  // Add human players first
  for (const h of opts.humans) {
    const template =
      CHARACTER_PROFILES.find(c => c.avatar === h.avatar) ?? CHARACTER_PROFILES[0];
    participants.push({
      id: h.id,
      name: h.name,
      shortName: h.name.split(' ')[0].slice(0, 14),
      isBot: false,
      isConnected: true,
      avatar: h.avatar,
      coatColor: template.coatColor,
      shirtColor: template.shirtColor,
      skinColor: template.skinColor,
      hairColor: template.hairColor,
      hp: maxHp,
      maxHp,
      alive: true,
      items: [],
      cuffedTurns: 0,
      injuries: [],
      bloodLevel: 0,
      drunk: 0,
      calmTurns: 0,
      vodkaLeft: 6
    });
  }

  // Add AI bots avoiding duplicate avatars when possible
  const usedAvatars = new Set(participants.map(p => p.avatar));
  const preferredBots = [
    ...CHARACTER_PROFILES.filter(c => !usedAvatars.has(c.avatar)),
    ...CHARACTER_PROFILES.filter(c => usedAvatars.has(c.avatar))
  ];

  for (let i = 0; i < opts.botCount; i++) {
    const profile = preferredBots[i % preferredBots.length];
    participants.push({
      id: `bot_${profile.id}_${i}`,
      name: profile.name,
      shortName: profile.shortName,
      isBot: true,
      isConnected: true,
      avatar: profile.avatar,
      coatColor: profile.coatColor,
      shirtColor: profile.shirtColor,
      skinColor: profile.skinColor,
      hairColor: profile.hairColor,
      hp: maxHp,
      maxHp,
      alive: true,
      items: [],
      cuffedTurns: 0,
      injuries: [],
      bloodLevel: 0,
      drunk: 0,
      calmTurns: 0,
      vodkaLeft: 6,
      riskTolerance: profile.riskTolerance,
      spinChance: profile.spinChance
    });
  }

  const state: MatchState = {
    id: opts.id,
    mode: opts.mode,
    phase: 'playing',
    round: 1,
    cylindersReloaded: 0,
    turnOrder: participants.map(p => p.id),
    turnIdx: 0,
    spunThisTurn: false,
    participants,
    revolver: {
      chambers: [false, false, false, false, false, false],
      currentChamber: 0,
      firedCount: 0,
      totalBulletsInCyl: 1,
      sawedOff: false
    },
    winnerId: null,
    itemsEnabled: opts.itemsEnabled,
    stats: {
      rounds: 1,
      shots: 0,
      liveHits: 0,
      itemsUsed: 0,
      vodkaDrunk: 0,
      smokes: 0,
      damageDealt: 0
    },
    lastActionSeq: 0
  };

  loadCylinder(state, 1, rng);
  if (opts.itemsEnabled) {
    grantRoundItems(state, 2, rng);
  }
  return state;
}

export function sanitizeMatchForViewer(
  state: MatchState,
  knownChamber: 'live' | 'blank' | null = null
): PublicMatchState {
  return {
    id: state.id,
    mode: state.mode,
    phase: state.phase,
    round: state.round,
    cylindersReloaded: state.cylindersReloaded,
    turnOrder: [...state.turnOrder],
    turnIdx: state.turnIdx,
    spunThisTurn: state.spunThisTurn,
    participants: state.participants.map(p => ({
      ...p,
      items: [...p.items],
      injuries: [...p.injuries]
    })),
    revolver: {
      remainingBullets: getRemainingBullets(state),
      remainingChambers: getRemainingChambers(state),
      firedCount: state.revolver.firedCount,
      currentChamber: state.revolver.currentChamber,
      totalBulletsInCyl: state.revolver.totalBulletsInCyl,
      sawedOff: state.revolver.sawedOff,
      knownCurrentChamber: knownChamber
    },
    winnerId: state.winnerId,
    itemsEnabled: state.itemsEnabled,
    stats: { ...state.stats },
    lastActionSeq: state.lastActionSeq
  };
}

function addRealisticInjuries(
  target: ParticipantState,
  damage: number,
  rng: RngFn
): InjuryType[] {
  const added: InjuryType[] = [];
  const count = damage >= 2 ? 2 : 1;
  for (let i = 0; i < count; i++) {
    const remaining = ALL_INJURIES.filter(inj => !target.injuries.includes(inj));
    if (remaining.length === 0) break;
    const chosen = pickRandom(remaining, rng);
    target.injuries.push(chosen);
    added.push(chosen);
  }
  target.bloodLevel = Math.min(1, target.bloodLevel + (damage >= 2 ? 0.55 : 0.34));
  return added;
}

export function checkMatchOver(state: MatchState): boolean {
  const alive = getAliveParticipants(state);
  if (alive.length <= 1) {
    state.phase = 'gameover';
    state.winnerId = alive.length === 1 ? alive[0].id : null;
    return true;
  }
  return false;
}

export function checkAndReloadCylinder(
  state: MatchState,
  rng: RngFn = Math.random
): GameEvent | null {
  if (state.phase !== 'playing') return null;
  const remBullets = getRemainingBullets(state);
  const needReload = remBullets === 0 || state.revolver.firedCount >= 6;
  if (!needReload) return null;

  state.cylindersReloaded++;
  const nextBullets =
    state.cylindersReloaded >= 4 ? 3 : state.cylindersReloaded >= 2 ? 2 : 1;
  loadCylinder(state, nextBullets, rng);
  const itemsGranted = state.itemsEnabled ? grantRoundItems(state, 2, rng) : {};
  state.lastActionSeq++;
  return {
    type: 'reload',
    seq: state.lastActionSeq,
    bulletCount: nextBullets,
    itemsGranted
  };
}

export function advanceTurn(state: MatchState): GameEvent[] {
  const events: GameEvent[] = [];
  if (state.phase !== 'playing') return events;

  const total = state.turnOrder.length;
  let guard = 0;

  while (guard < total * 2) {
    guard++;
    const prevIdx = state.turnIdx;
    state.turnIdx = (state.turnIdx + 1) % total;
    if (state.turnIdx <= prevIdx) {
      state.round++;
      state.stats.rounds = state.round;
    }

    const nextId = state.turnOrder[state.turnIdx];
    const nextP = getParticipant(state, nextId);
    if (!nextP || !nextP.alive) continue;

    // If handcuffed, skip this turn and release cuffs!
    if (nextP.cuffedTurns > 0) {
      nextP.cuffedTurns--;
      state.lastActionSeq++;
      events.push({
        type: 'cuff_skip',
        seq: state.lastActionSeq,
        actorId: nextP.id
      });
      continue;
    }

    // Normal turn start decay
    if (nextP.drunk > 0) {
      nextP.drunk = Math.max(0, Number((nextP.drunk - 0.35).toFixed(2)));
    }
    if (nextP.calmTurns > 0) {
      nextP.calmTurns--;
    }
    state.spunThisTurn = false;
    break;
  }

  return events;
}

export function applySpin(
  state: MatchState,
  actorId: string,
  rng: RngFn = Math.random
): { ok: boolean; error?: string; event?: GameEvent } {
  if (state.phase !== 'playing') return { ok: false, error: 'Партия не активна' };
  if (getCurrentActorId(state) !== actorId) return { ok: false, error: 'Сейчас не ваш ход' };
  if (state.spunThisTurn) return { ok: false, error: 'Барабан уже прокручен в этот ход' };

  const remBullets = Math.max(1, getRemainingBullets(state));
  const sawedOff = state.revolver.sawedOff;
  loadCylinder(state, remBullets, rng);
  state.revolver.sawedOff = sawedOff; // preserve barrel mod on spin
  state.spunThisTurn = true;
  state.lastActionSeq++;

  return {
    ok: true,
    event: {
      type: 'spin',
      seq: state.lastActionSeq,
      actorId
    }
  };
}

export function applyUseItem(
  state: MatchState,
  actorId: string,
  item: ItemType,
  targetId?: string,
  rng: RngFn = Math.random
): {
  ok: boolean;
  error?: string;
  events: GameEvent[];
  privatePeek?: 'live' | 'blank';
} {
  if (state.phase !== 'playing') return { ok: false, error: 'Партия не активна', events: [] };
  if (getCurrentActorId(state) !== actorId) {
    return { ok: false, error: 'Сейчас не ваш ход', events: [] };
  }

  const actor = getParticipant(state, actorId);
  if (!actor || !actor.alive) return { ok: false, error: 'Игрок не найден', events: [] };

  const itemIdx = actor.items.indexOf(item);
  if (itemIdx === -1) return { ok: false, error: 'У вас нет этого предмета', events: [] };

  const events: GameEvent[] = [];

  if (item === 'handcuffs') {
    const target = targetId ? getParticipant(state, targetId) : undefined;
    if (!target || !target.alive || target.id === actorId) {
      return { ok: false, error: 'Выберите живого соперника для наручников', events: [] };
    }
    if (target.cuffedTurns > 0) {
      return { ok: false, error: 'Этот соперник уже в наручниках', events: [] };
    }
    actor.items.splice(itemIdx, 1);
    target.cuffedTurns = 1;
    state.stats.itemsUsed++;
    state.lastActionSeq++;
    events.push({
      type: 'item',
      seq: state.lastActionSeq,
      actorId,
      item,
      targetId: target.id
    });
    return { ok: true, events };
  }

  if (item === 'magnifier') {
    actor.items.splice(itemIdx, 1);
    const isLive = state.revolver.chambers[state.revolver.currentChamber];
    const peekResult: 'live' | 'blank' = isLive ? 'live' : 'blank';
    state.stats.itemsUsed++;
    state.lastActionSeq++;
    events.push({
      type: 'item',
      seq: state.lastActionSeq,
      actorId,
      item,
      peekResult
    });
    return { ok: true, events, privatePeek: peekResult };
  }

  if (item === 'hacksaw') {
    if (state.revolver.sawedOff) {
      return { ok: false, error: 'Ствол уже усилен ножовкой!', events: [] };
    }
    actor.items.splice(itemIdx, 1);
    state.revolver.sawedOff = true;
    state.stats.itemsUsed++;
    state.lastActionSeq++;
    events.push({
      type: 'item',
      seq: state.lastActionSeq,
      actorId,
      item
    });
    return { ok: true, events };
  }

  if (item === 'cigarette') {
    actor.items.splice(itemIdx, 1);
    const prevHp = actor.hp;
    actor.hp = Math.min(actor.maxHp, actor.hp + 1);
    actor.calmTurns = Math.max(actor.calmTurns, 2);
    state.stats.itemsUsed++;
    state.stats.smokes++;
    state.lastActionSeq++;
    events.push({
      type: 'item',
      seq: state.lastActionSeq,
      actorId,
      item,
      healedAmount: actor.hp - prevHp
    });
    return { ok: true, events };
  }

  if (item === 'inverter') {
    actor.items.splice(itemIdx, 1);
    const idx = state.revolver.currentChamber;
    state.revolver.chambers[idx] = !state.revolver.chambers[idx];
    state.stats.itemsUsed++;
    state.lastActionSeq++;
    events.push({
      type: 'item',
      seq: state.lastActionSeq,
      actorId,
      item
    });
    return { ok: true, events };
  }

  if (item === 'beer') {
    actor.items.splice(itemIdx, 1);
    const isLive = state.revolver.chambers[state.revolver.currentChamber];
    state.revolver.chambers[state.revolver.currentChamber] = false;
    state.revolver.currentChamber = (state.revolver.currentChamber + 1) % 6;
    state.revolver.firedCount = Math.min(6, state.revolver.firedCount + 1);
    state.stats.itemsUsed++;
    state.lastActionSeq++;
    events.push({
      type: 'item',
      seq: state.lastActionSeq,
      actorId,
      item,
      ejectedResult: isLive ? 'live' : 'blank'
    });
    const reloadEvt = checkAndReloadCylinder(state, rng);
    if (reloadEvt) events.push(reloadEvt);
    return { ok: true, events };
  }

  if (item === 'adrenaline') {
    const target = targetId ? getParticipant(state, targetId) : undefined;
    if (!target || !target.alive || target.id === actorId) {
      return { ok: false, error: 'Выберите соперника для кражи предмета', events: [] };
    }
    const stealable = target.items.filter(it => it !== 'adrenaline');
    if (stealable.length === 0) {
      return { ok: false, error: 'У выбранного соперника нет подходящих предметов', events: [] };
    }
    actor.items.splice(itemIdx, 1);
    const stolen = pickRandom(stealable, rng);
    const tIdx = target.items.indexOf(stolen);
    if (tIdx !== -1) target.items.splice(tIdx, 1);
    actor.items.push(stolen);
    state.stats.itemsUsed++;
    state.lastActionSeq++;
    events.push({
      type: 'item',
      seq: state.lastActionSeq,
      actorId,
      item,
      targetId: target.id,
      stolenItem: stolen
    });
    return { ok: true, events };
  }

  return { ok: false, error: 'Неизвестный предмет', events: [] };
}

export function applyShot(
  state: MatchState,
  shooterId: string,
  targetId: string,
  rng: RngFn = Math.random
): { ok: boolean; error?: string; events: GameEvent[] } {
  if (state.phase !== 'playing') return { ok: false, error: 'Партия не активна', events: [] };
  if (getCurrentActorId(state) !== shooterId) {
    return { ok: false, error: 'Сейчас не ваш ход', events: [] };
  }

  const shooter = getParticipant(state, shooterId);
  const target = getParticipant(state, targetId);
  if (!shooter || !shooter.alive || !target || !target.alive) {
    return { ok: false, error: 'Недопустимая цель выстрела', events: [] };
  }

  const isSelf = shooterId === targetId;
  const isLive = state.revolver.chambers[state.revolver.currentChamber];
  const sawedOff = state.revolver.sawedOff;
  const damage = isLive ? (sawedOff ? 2 : 1) : 0;

  // Consume chamber & reset sawedOff
  state.revolver.chambers[state.revolver.currentChamber] = false;
  state.revolver.currentChamber = (state.revolver.currentChamber + 1) % 6;
  state.revolver.firedCount = Math.min(6, state.revolver.firedCount + 1);
  state.revolver.sawedOff = false;
  state.stats.shots++;

  let newInjuries: InjuryType[] = [];
  let targetDied = false;

  if (isLive) {
    state.stats.liveHits++;
    state.stats.damageDealt += damage;
    target.hp = Math.max(0, target.hp - damage);
    newInjuries = addRealisticInjuries(target, damage, rng);
    if (target.hp <= 0) {
      target.alive = false;
      target.cuffedTurns = 0;
      targetDied = true;
    }
  }

  const bonusTurn = isSelf && !isLive && shooter.alive;
  const events: GameEvent[] = [];

  state.lastActionSeq++;
  events.push({
    type: 'shot',
    seq: state.lastActionSeq,
    shooterId,
    targetId,
    isSelf,
    result: isLive ? 'live' : 'blank',
    damage,
    sawedOff,
    newInjuries,
    targetDied,
    bonusTurn
  });

  if (checkMatchOver(state)) {
    return { ok: true, events };
  }

  const reloadEvt = checkAndReloadCylinder(state, rng);
  if (reloadEvt) events.push(reloadEvt);

  if (bonusTurn) {
    state.spunThisTurn = false;
  } else {
    const turnEvts = advanceTurn(state);
    events.push(...turnEvts);
  }

  return { ok: true, events };
}

export function applyVodka(
  state: MatchState,
  actorId: string
): { ok: boolean; error?: string; event?: GameEvent } {
  if (state.phase !== 'playing') return { ok: false, error: 'Партия не активна' };
  const actor = getParticipant(state, actorId);
  if (!actor || !actor.alive) return { ok: false, error: 'Игрок выбыл' };
  if (actor.vodkaLeft <= 0) return { ok: false, error: 'Бутылка пуста!' };
  if (actor.drunk >= 5) return { ok: false, error: 'Хватит! Вы уже почти под столом.' };

  actor.vodkaLeft--;
  actor.drunk = Math.min(5, actor.drunk + 1);
  state.stats.vodkaDrunk++;
  state.lastActionSeq++;
  return {
    ok: true,
    event: {
      type: 'vodka',
      seq: state.lastActionSeq,
      actorId,
      drunkLevel: actor.drunk
    }
  };
}

export function applyDeskSmoke(
  state: MatchState,
  actorId: string
): { ok: boolean; error?: string; event?: GameEvent } {
  if (state.phase !== 'playing') return { ok: false, error: 'Партия не активна' };
  const actor = getParticipant(state, actorId);
  if (!actor || !actor.alive) return { ok: false, error: 'Игрок выбыл' };

  actor.calmTurns = 3;
  state.stats.smokes++;
  state.lastActionSeq++;
  return {
    ok: true,
    event: {
      type: 'smoke_prop',
      seq: state.lastActionSeq,
      actorId
    }
  };
}

export type BotDecision =
  | { action: 'item'; item: ItemType; targetId?: string }
  | { action: 'spin' }
  | { action: 'shot'; targetId: string };

export function decideBotAction(
  state: MatchState,
  botId: string,
  knownChamber: 'live' | 'blank' | null = null,
  rng: RngFn = Math.random
): BotDecision {
  const bot = getParticipant(state, botId);
  if (!bot) return { action: 'shot', targetId: botId };

  const others = getAliveParticipants(state).filter(p => p.id !== botId);
  const pickTarget = (): string => {
    if (others.length === 0) return botId;
    if (bot.avatar === 'trench') {
      // Anton targets highest HP threat
      const sorted = [...others].sort((a, b) => b.hp - a.hp);
      return sorted[0].id;
    }
    const humans = others.filter(o => !o.isBot);
    if (humans.length > 0 && rng() < 0.56) {
      return pickRandom(humans, rng).id;
    }
    return pickRandom(others, rng).id;
  };

  const remBullets = getRemainingBullets(state);
  const remChambers = getRemainingChambers(state);
  const prob = knownChamber === 'live' ? 1 : knownChamber === 'blank' ? 0 : remBullets / remChambers;

  // 1. Heal if wounded and has cigarette
  if (bot.hp < bot.maxHp && bot.items.includes('cigarette')) {
    return { action: 'item', item: 'cigarette' };
  }

  // 2. Peek with magnifier if unknown
  if (knownChamber === null && bot.items.includes('magnifier') && remChambers > 1 && rng() < 0.85) {
    return { action: 'item', item: 'magnifier' };
  }

  // 3. Handcuff an uncuffed opponent to gain tempo
  if (bot.items.includes('handcuffs') && others.length > 0 && rng() < 0.72) {
    const uncuffed = others.filter(o => o.cuffedTurns === 0);
    if (uncuffed.length > 0) {
      const t = pickRandom(uncuffed, rng);
      return { action: 'item', item: 'handcuffs', targetId: t.id };
    }
  }

  // 4. Use adrenaline to steal an item if an opponent holds something good
  if (bot.items.includes('adrenaline') && rng() < 0.65) {
    const rich = others.filter(o => o.items.some(it => it !== 'adrenaline'));
    if (rich.length > 0) {
      return { action: 'item', item: 'adrenaline', targetId: pickRandom(rich, rng).id };
    }
  }

  // 5. If known live (or very high prob), saw off the barrel before shooting enemy!
  if (!state.revolver.sawedOff && bot.items.includes('hacksaw') && (prob >= 0.5 || knownChamber === 'live')) {
    return { action: 'item', item: 'hacksaw' };
  }

  // 6. If known blank and holding inverter + hacksaw or wants to guarantee enemy hit
  if (knownChamber === 'blank' && bot.items.includes('inverter') && rng() < 0.45) {
    return { action: 'item', item: 'inverter' };
  }

  // 7. If odds are scary and holds beer, eject chamber
  if (knownChamber === null && prob >= 0.4 && bot.items.includes('beer') && rng() < 0.55) {
    return { action: 'item', item: 'beer' };
  }

  // 8. Consider spinning cylinder if unknown and odds are dangerous
  const spinChance = bot.spinChance ?? 0.3;
  if (!state.spunThisTurn && knownChamber === null && prob >= 0.34 && rng() < spinChance + 0.2) {
    return { action: 'spin' };
  }

  // 9. Choose shot target
  if (knownChamber === 'blank') {
    return { action: 'shot', targetId: botId }; // guaranteed extra turn!
  }
  if (knownChamber === 'live') {
    return { action: 'shot', targetId: pickTarget() };
  }

  const riskTol = bot.riskTolerance ?? 0.25;
  const wantsSelf = prob <= riskTol || (prob <= 0.34 && rng() < 0.26);
  if (wantsSelf) {
    return { action: 'shot', targetId: botId };
  }
  return { action: 'shot', targetId: pickTarget() };
}
