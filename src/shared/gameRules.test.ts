import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyShot,
  applySpin,
  applyUseItem,
  applyVodka,
  createMatch,
  decideBotAction,
  getCurrentActorId,
  getRemainingBullets,
  sanitizeMatchForViewer
} from './gameRules.ts';

function fixedRng(values: number[]) {
  let i = 0;
  return () => {
    const v = values[i % values.length];
    i++;
    return v;
  };
}

test('createMatch initializes participants, cylinder, and items', () => {
  const match = createMatch({
    id: 'm1',
    mode: 'single',
    maxHp: 3,
    itemsEnabled: true,
    humans: [{ id: 'p1', name: 'Игрок', avatar: 'scar' }],
    botCount: 2,
    rng: fixedRng([0.1, 0.2, 0.3, 0.4, 0.5])
  });

  assert.equal(match.participants.length, 3);
  assert.equal(match.revolver.chambers.length, 6);
  assert.equal(getRemainingBullets(match), 1);
  assert.equal(match.participants[0].items.length, 2);
  assert.equal(getCurrentActorId(match), 'p1');
});

test('blank self-shot grants bonus turn without advancing turnOrder', () => {
  const match = createMatch({
    id: 'm2',
    mode: 'single',
    maxHp: 3,
    itemsEnabled: false,
    humans: [{ id: 'p1', name: 'Игрок', avatar: 'scar' }],
    botCount: 1
  });
  match.revolver.chambers = [false, true, false, false, false, false];
  match.revolver.currentChamber = 0;
  match.revolver.firedCount = 0;

  const res = applyShot(match, 'p1', 'p1');
  assert.equal(res.ok, true);
  assert.equal(res.events[0].type, 'shot');
  if (res.events[0].type === 'shot') {
    assert.equal(res.events[0].result, 'blank');
    assert.equal(res.events[0].bonusTurn, true);
  }
  assert.equal(getCurrentActorId(match), 'p1');
  assert.equal(match.participants[0].hp, 3);
});

test('handcuffs force target to skip exactly one turn and then break free', () => {
  const match = createMatch({
    id: 'm3',
    mode: 'single',
    maxHp: 3,
    itemsEnabled: true,
    humans: [{ id: 'p1', name: 'Игрок', avatar: 'scar' }],
    botCount: 1
  });
  const botId = match.participants[1].id;
  match.participants[0].items = ['handcuffs'];
  match.revolver.chambers = [false, true, false, false, false, false];
  match.revolver.currentChamber = 0;
  match.revolver.firedCount = 0;

  // Player cuffs bot
  const cuffRes = applyUseItem(match, 'p1', 'handcuffs', botId);
  assert.equal(cuffRes.ok, true);
  assert.equal(match.participants[1].cuffedTurns, 1);

  // Player shoots bot with blank -> turn advances to bot -> bot is cuffed so skips back to player!
  const shotRes = applyShot(match, 'p1', botId);
  assert.equal(shotRes.ok, true);
  assert.equal(shotRes.events.some(e => e.type === 'cuff_skip' && e.actorId === botId), true);
  assert.equal(getCurrentActorId(match), 'p1');
  assert.equal(match.participants[1].cuffedTurns, 0);
});

test('hacksaw doubles live damage to 2 HP, adds 2 injuries, and resets after shot', () => {
  const match = createMatch({
    id: 'm4',
    mode: 'single',
    maxHp: 4,
    itemsEnabled: true,
    humans: [{ id: 'p1', name: 'Игрок', avatar: 'scar' }],
    botCount: 1
  });
  const bot = match.participants[1];
  match.participants[0].items = ['hacksaw'];
  match.revolver.chambers = [true, false, false, false, false, false];
  match.revolver.currentChamber = 0;
  match.revolver.firedCount = 0;

  const sawRes = applyUseItem(match, 'p1', 'hacksaw');
  assert.equal(sawRes.ok, true);
  assert.equal(match.revolver.sawedOff, true);

  const shotRes = applyShot(match, 'p1', bot.id);
  assert.equal(shotRes.ok, true);
  assert.equal(bot.hp, 2);
  assert.equal(bot.injuries.length, 2);
  assert.ok(bot.bloodLevel >= 0.5);
  assert.equal(match.revolver.sawedOff, false);
});

test('magnifier reveals current chamber, inverter flips it, beer ejects it', () => {
  const match = createMatch({
    id: 'm5',
    mode: 'single',
    maxHp: 3,
    itemsEnabled: true,
    humans: [{ id: 'p1', name: 'Игрок', avatar: 'scar' }],
    botCount: 1
  });
  match.participants[0].items = ['magnifier', 'inverter', 'beer'];
  match.revolver.chambers = [false, true, false, false, false, false];
  match.revolver.currentChamber = 0;
  match.revolver.firedCount = 0;

  const peek = applyUseItem(match, 'p1', 'magnifier');
  assert.equal(peek.ok, true);
  assert.equal(peek.privatePeek, 'blank');

  // Inverter flips chamber 0 from blank -> live
  const inv = applyUseItem(match, 'p1', 'inverter');
  assert.equal(inv.ok, true);
  assert.equal(match.revolver.chambers[0], true);

  // Beer ejects chamber 0 (now live!) and advances currentChamber to 1
  const beer = applyUseItem(match, 'p1', 'beer');
  assert.equal(beer.ok, true);
  assert.equal(beer.events[0].type, 'item');
  if (beer.events[0].type === 'item') {
    assert.equal(beer.events[0].ejectedResult, 'live');
  }
  assert.equal(match.revolver.currentChamber, 1);
  assert.equal(match.revolver.firedCount, 1);
});

test('cigarette heals wounded player up to maxHp and adrenaline steals opponent item', () => {
  const match = createMatch({
    id: 'm6',
    mode: 'single',
    maxHp: 3,
    itemsEnabled: true,
    humans: [{ id: 'p1', name: 'Игрок', avatar: 'scar' }],
    botCount: 1
  });
  const player = match.participants[0];
  const bot = match.participants[1];
  player.hp = 1;
  player.items = ['cigarette', 'adrenaline'];
  bot.items = ['hacksaw'];

  const cig = applyUseItem(match, 'p1', 'cigarette');
  assert.equal(cig.ok, true);
  assert.equal(player.hp, 2);

  const adr = applyUseItem(match, 'p1', 'adrenaline', bot.id);
  assert.equal(adr.ok, true);
  assert.equal(bot.items.length, 0);
  assert.equal(player.items.includes('hacksaw'), true);
});

test('spin can only be used once per turn and preserves sawedOff modifier', () => {
  const match = createMatch({
    id: 'm7',
    mode: 'single',
    maxHp: 3,
    itemsEnabled: true,
    humans: [{ id: 'p1', name: 'Игрок', avatar: 'scar' }],
    botCount: 1
  });
  match.revolver.sawedOff = true;
  const spin1 = applySpin(match, 'p1');
  assert.equal(spin1.ok, true);
  assert.equal(match.revolver.sawedOff, true);

  const spin2 = applySpin(match, 'p1');
  assert.equal(spin2.ok, false);
});

test('lethal shot eliminates opponent and triggers gameover victory', () => {
  const match = createMatch({
    id: 'm8',
    mode: 'single',
    maxHp: 2,
    itemsEnabled: false,
    humans: [{ id: 'p1', name: 'Игрок', avatar: 'scar' }],
    botCount: 1
  });
  const bot = match.participants[1];
  bot.hp = 1;
  match.revolver.chambers = [true, false, false, false, false, false];
  match.revolver.currentChamber = 0;

  const res = applyShot(match, 'p1', bot.id);
  assert.equal(res.ok, true);
  assert.equal(bot.alive, false);
  assert.equal(match.phase, 'gameover');
  assert.equal(match.winnerId, 'p1');
});

test('sanitizeMatchForViewer hides raw chamber array and vodka increments drunk up to 5', () => {
  const match = createMatch({
    id: 'm9',
    mode: 'multi',
    maxHp: 3,
    itemsEnabled: true,
    humans: [{ id: 'p1', name: 'Игрок', avatar: 'fedora' }],
    botCount: 1
  });
  const pub = sanitizeMatchForViewer(match, null);
  assert.equal('chambers' in pub.revolver, false);
  assert.equal(pub.revolver.remainingBullets, 1);

  for (let i = 0; i < 5; i++) {
    const v = applyVodka(match, 'p1');
    assert.equal(v.ok, true);
  }
  const over = applyVodka(match, 'p1');
  assert.equal(over.ok, false);
});

test('bot AI makes tactical decisions when knowing chamber contents', () => {
  const match = createMatch({
    id: 'm10',
    mode: 'single',
    maxHp: 3,
    itemsEnabled: true,
    humans: [{ id: 'p1', name: 'Игрок', avatar: 'scar' }],
    botCount: 1
  });
  const bot = match.participants[1];
  bot.items = ['hacksaw'];
  match.turnIdx = 1;

  // Knowing live chamber + holding hacksaw -> bot uses hacksaw first!
  const dec1 = decideBotAction(match, bot.id, 'live', fixedRng([0.5]));
  assert.equal(dec1.action, 'item');
  if (dec1.action === 'item') assert.equal(dec1.item, 'hacksaw');

  // Knowing blank chamber -> bot shoots itself for bonus turn!
  bot.items = [];
  const dec2 = decideBotAction(match, bot.id, 'blank', fixedRng([0.5]));
  assert.equal(dec2.action, 'shot');
  if (dec2.action === 'shot') assert.equal(dec2.targetId, bot.id);
});
