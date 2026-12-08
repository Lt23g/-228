import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  applyDeskSmoke,
  applyShot,
  applySpin,
  applyUseItem,
  applyVodka,
  createMatch,
  decideBotAction,
  getCurrentActorId,
  getParticipant,
  sanitizeMatchForViewer
} from './src/shared/gameRules.ts';
import type {
  AvatarStyle,
  ClientWsMessage,
  GameEvent,
  MatchState,
  RoomPlayerInfo,
  RoomState,
  RoomSummary,
  ServerWsMessage
} from './src/shared/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const distDir = path.resolve(__dirname, 'dist');
const IS_PROD =
  process.env.NODE_ENV === 'production' ||
  (process.env.NODE_ENV !== 'development' && fs.existsSync(path.join(distDir, 'index.html')));

interface ConnectedClient {
  id: string;
  ws: WebSocket;
  roomCode: string | null;
}

interface ActiveRoom {
  code: string;
  hostId: string;
  maxPlayers: number;
  maxHp: number;
  fillWithBots: boolean;
  itemsEnabled: boolean;
  players: RoomPlayerInfo[];
  match: MatchState | null;
  knownChambers: Map<string, 'live' | 'blank'>; // viewerId -> peeked current chamber
  botTimer: ReturnType<typeof setTimeout> | null;
  lastActivity: number;
}

const clients = new Map<string, ConnectedClient>();
const rooms = new Map<string, ActiveRoom>();

function generateId(prefix = 'c'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function sendJson(ws: WebSocket, msg: ServerWsMessage): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function getRoomState(room: ActiveRoom): RoomState {
  return {
    code: room.code,
    hostId: room.hostId,
    maxPlayers: room.maxPlayers,
    maxHp: room.maxHp,
    fillWithBots: room.fillWithBots,
    itemsEnabled: room.itemsEnabled,
    players: room.players.map(p => ({ ...p })),
    inProgress: room.match !== null && room.match.phase === 'playing'
  };
}

function getPublicRoomsList(): RoomSummary[] {
  const list: RoomSummary[] = [];
  for (const r of rooms.values()) {
    if (r.players.length === 0) continue;
    const host = r.players.find(p => p.id === r.hostId) ?? r.players[0];
    list.push({
      code: r.code,
      hostName: host?.name ?? 'Стол',
      playerCount: r.players.length,
      maxPlayers: r.maxPlayers,
      maxHp: r.maxHp,
      itemsEnabled: r.itemsEnabled,
      inProgress: r.match !== null && r.match.phase === 'playing'
    });
  }
  return list.slice(0, 20);
}

function broadcastRoomsList(): void {
  const msg: ServerWsMessage = { type: 'rooms_list', rooms: getPublicRoomsList() };
  for (const c of clients.values()) {
    if (!c.roomCode) {
      sendJson(c.ws, msg);
    }
  }
}

function broadcastRoomState(room: ActiveRoom): void {
  const msg: ServerWsMessage = { type: 'room_state', room: getRoomState(room) };
  for (const p of room.players) {
    const c = clients.get(p.id);
    if (c) sendJson(c.ws, msg);
  }
}

function broadcastMatchState(room: ActiveRoom, event?: GameEvent): void {
  if (!room.match) return;
  for (const p of room.players) {
    const c = clients.get(p.id);
    if (!c) continue;
    // Strip private peekResult if viewer is not the actor
    let safeEvent = event;
    if (event && event.type === 'item' && event.peekResult && event.actorId !== p.id) {
      safeEvent = { ...event, peekResult: undefined };
    }
    const known = room.knownChambers.get(p.id) ?? null;
    sendJson(c.ws, {
      type: 'match_state',
      state: sanitizeMatchForViewer(room.match, known),
      event: safeEvent
    });
  }
}

function clearChamberKnowledge(room: ActiveRoom): void {
  room.knownChambers.clear();
}

function scheduleBotIfNeeded(room: ActiveRoom): void {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
  const match = room.match;
  if (!match || match.phase !== 'playing') return;

  const actorId = getCurrentActorId(match);
  const actor = getParticipant(match, actorId);
  if (!actor || !actor.alive) return;

  // Bots (or disconnected humans taken over by AI) take turns automatically
  if (!actor.isBot && actor.isConnected) return;

  room.botTimer = setTimeout(() => {
    room.botTimer = null;
    if (!room.match || room.match.phase !== 'playing') return;
    if (getCurrentActorId(room.match) !== actorId) return;

    const known = room.knownChambers.get(actorId) ?? null;
    const decision = decideBotAction(room.match, actorId, known);

    if (decision.action === 'item') {
      const res = applyUseItem(room.match, actorId, decision.item, decision.targetId);
      if (res.ok) {
        if (decision.item === 'magnifier' && res.privatePeek) {
          room.knownChambers.set(actorId, res.privatePeek);
        }
        if (decision.item === 'beer' || decision.item === 'inverter') {
          clearChamberKnowledge(room);
        }
        for (const ev of res.events) {
          broadcastMatchState(room, ev);
        }
        scheduleBotIfNeeded(room);
        return;
      }
    }

    if (decision.action === 'spin') {
      const res = applySpin(room.match, actorId);
      if (res.ok && res.event) {
        clearChamberKnowledge(room);
        broadcastMatchState(room, res.event);
        scheduleBotIfNeeded(room);
        return;
      }
    }

    // Fallback or direct shot
    const targetId =
      decision.action === 'shot'
        ? decision.targetId
        : room.match.participants.find(p => p.alive && p.id !== actorId)?.id ?? actorId;
    const shotRes = applyShot(room.match, actorId, targetId);
    if (shotRes.ok) {
      clearChamberKnowledge(room);
      for (const ev of shotRes.events) {
        broadcastMatchState(room, ev);
      }
      // Give clients time to play the shot animation before next bot acts
      if (room.match.phase === 'playing') {
        room.botTimer = setTimeout(() => scheduleBotIfNeeded(room), 3200);
      } else {
        broadcastRoomState(room);
      }
    }
  }, 1500);
}

function handleLeaveRoom(client: ConnectedClient): void {
  if (!client.roomCode) return;
  const room = rooms.get(client.roomCode);
  client.roomCode = null;
  if (!room) return;

  room.players = room.players.filter(p => p.id !== client.id);

  // If match is active, mark player disconnected so AI seamlessly takes over their seat
  if (room.match && room.match.phase === 'playing') {
    const mp = getParticipant(room.match, client.id);
    if (mp) {
      mp.isConnected = false;
      mp.isBot = true;
    }
    if (room.players.length > 0) {
      broadcastMatchState(room);
      scheduleBotIfNeeded(room);
    }
  }

  if (room.players.length === 0) {
    if (room.botTimer) clearTimeout(room.botTimer);
    rooms.delete(room.code);
  } else {
    if (room.hostId === client.id) {
      room.hostId = room.players[0].id;
      room.players[0].isHost = true;
    }
    broadcastRoomState(room);
  }

  broadcastRoomsList();
}

function handleWsMessage(client: ConnectedClient, msg: ClientWsMessage): void {
  if (msg.type === 'list_rooms') {
    sendJson(client.ws, { type: 'rooms_list', rooms: getPublicRoomsList() });
    return;
  }

  if (msg.type === 'create_room') {
    handleLeaveRoom(client);
    const code = generateRoomCode();
    const cleanName = (msg.playerName || 'Игрок').trim().slice(0, 18) || 'Игрок';
    const maxPlayers = Math.max(2, Math.min(4, msg.maxPlayers || 4));
    const maxHp = Math.max(2, Math.min(5, msg.maxHp || 3));
    const avatar: AvatarStyle = ['scar', 'fedora', 'cap', 'trench'].includes(msg.avatar)
      ? msg.avatar
      : 'scar';

    const room: ActiveRoom = {
      code,
      hostId: client.id,
      maxPlayers,
      maxHp,
      fillWithBots: Boolean(msg.fillWithBots),
      itemsEnabled: msg.itemsEnabled !== false,
      players: [
        {
          id: client.id,
          name: cleanName,
          avatar,
          isHost: true,
          ready: true
        }
      ],
      match: null,
      knownChambers: new Map(),
      botTimer: null,
      lastActivity: Date.now()
    };

    rooms.set(code, room);
    client.roomCode = code;
    broadcastRoomState(room);
    broadcastRoomsList();
    return;
  }

  if (msg.type === 'join_room') {
    const code = (msg.code || '').trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) {
      sendJson(client.ws, { type: 'error', message: `Комната ${code} не найдена` });
      return;
    }
    if (room.match && room.match.phase === 'playing') {
      sendJson(client.ws, { type: 'error', message: 'Партия в этой комнате уже идёт' });
      return;
    }
    if (room.players.length >= room.maxPlayers) {
      sendJson(client.ws, { type: 'error', message: 'За этим столом нет свободных мест' });
      return;
    }

    handleLeaveRoom(client);
    const cleanName = (msg.playerName || 'Игрок').trim().slice(0, 18) || 'Игрок';
    const avatar: AvatarStyle = ['scar', 'fedora', 'cap', 'trench'].includes(msg.avatar)
      ? msg.avatar
      : 'fedora';

    room.players.push({
      id: client.id,
      name: cleanName,
      avatar,
      isHost: false,
      ready: true
    });
    room.lastActivity = Date.now();
    client.roomCode = code;
    broadcastRoomState(room);
    broadcastRoomsList();
    return;
  }

  if (msg.type === 'leave_room') {
    handleLeaveRoom(client);
    sendJson(client.ws, { type: 'room_left' });
    return;
  }

  if (!client.roomCode) {
    sendJson(client.ws, { type: 'error', message: 'Вы не находитесь в комнате' });
    return;
  }
  const room = rooms.get(client.roomCode);
  if (!room) return;
  room.lastActivity = Date.now();

  if (msg.type === 'toggle_ready') {
    const pl = room.players.find(p => p.id === client.id);
    if (pl) {
      pl.ready = !pl.ready;
      broadcastRoomState(room);
    }
    return;
  }

  if (msg.type === 'start_match' || msg.type === 'restart_match') {
    if (room.hostId !== client.id) {
      sendJson(client.ws, { type: 'error', message: 'Только хост может запустить партию' });
      return;
    }
    const botCount = room.fillWithBots
      ? Math.max(0, room.maxPlayers - room.players.length)
      : room.players.length < 2
      ? 1
      : 0;

    if (room.players.length + botCount < 2) {
      sendJson(client.ws, {
        type: 'error',
        message: 'Для игры нужно минимум 2 участника (или включите ботов)'
      });
      return;
    }

    room.knownChambers.clear();
    if (room.botTimer) {
      clearTimeout(room.botTimer);
      room.botTimer = null;
    }

    room.match = createMatch({
      id: `match_${room.code}_${Date.now()}`,
      mode: 'multi',
      maxHp: room.maxHp,
      itemsEnabled: room.itemsEnabled,
      humans: room.players.map(p => ({ id: p.id, name: p.name, avatar: p.avatar })),
      botCount
    });

    broadcastRoomState(room);
    broadcastMatchState(room);
    broadcastRoomsList();
    scheduleBotIfNeeded(room);
    return;
  }

  if (!room.match) return;

  if (msg.type === 'action_spin') {
    const res = applySpin(room.match, client.id);
    if (!res.ok) {
      sendJson(client.ws, { type: 'error', message: res.error ?? 'Ошибка прокрутки' });
      return;
    }
    clearChamberKnowledge(room);
    broadcastMatchState(room, res.event);
    return;
  }

  if (msg.type === 'action_item') {
    const res = applyUseItem(room.match, client.id, msg.item, msg.targetId);
    if (!res.ok) {
      sendJson(client.ws, { type: 'error', message: res.error ?? 'Нельзя использовать предмет' });
      return;
    }
    if (msg.item === 'magnifier' && res.privatePeek) {
      room.knownChambers.set(client.id, res.privatePeek);
      sendJson(client.ws, { type: 'private_peek', chamber: res.privatePeek });
    }
    if (msg.item === 'beer' || msg.item === 'inverter') {
      clearChamberKnowledge(room);
    }
    for (const ev of res.events) {
      broadcastMatchState(room, ev);
    }
    return;
  }

  if (msg.type === 'action_shot') {
    const res = applyShot(room.match, client.id, msg.targetId);
    if (!res.ok) {
      sendJson(client.ws, { type: 'error', message: res.error ?? 'Ошибка выстрела' });
      return;
    }
    clearChamberKnowledge(room);
    for (const ev of res.events) {
      broadcastMatchState(room, ev);
    }
    if (room.match.phase === 'gameover') {
      broadcastRoomState(room);
      broadcastRoomsList();
    } else {
      // Wait for shot animation before bot reacts
      room.botTimer = setTimeout(() => scheduleBotIfNeeded(room), 3000);
    }
    return;
  }

  if (msg.type === 'action_vodka') {
    const res = applyVodka(room.match, client.id);
    if (!res.ok) {
      sendJson(client.ws, { type: 'error', message: res.error ?? 'Нельзя выпить' });
      return;
    }
    broadcastMatchState(room, res.event);
    return;
  }

  if (msg.type === 'action_smoke_prop') {
    const res = applyDeskSmoke(room.match, client.id);
    if (!res.ok) return;
    broadcastMatchState(room, res.event);
    return;
  }

  if (msg.type === 'chat') {
    const clean = (msg.text || '').trim().slice(0, 90);
    if (!clean) return;
    room.match.lastActionSeq++;
    broadcastMatchState(room, {
      type: 'chat',
      seq: room.match.lastActionSeq,
      actorId: client.id,
      text: clean
    });
  }
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size, players: clients.size });
  });

  app.get('/api/rooms', (_req, res) => {
    res.json({ rooms: getPublicRoomsList() });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', ws => {
    const id = generateId('p');
    const client: ConnectedClient = { id, ws, roomCode: null };
    clients.set(id, client);

    sendJson(ws, { type: 'welcome', clientId: id });
    sendJson(ws, { type: 'rooms_list', rooms: getPublicRoomsList() });

    ws.on('message', raw => {
      try {
        const parsed = JSON.parse(String(raw)) as ClientWsMessage;
        handleWsMessage(client, parsed);
      } catch {
        sendJson(ws, { type: 'error', message: 'Некорректное сообщение' });
      }
    });

    ws.on('close', () => {
      handleLeaveRoom(client);
      clients.delete(id);
    });
  });

  // Periodic cleanup of stale idle rooms
  setInterval(() => {
    const now = Date.now();
    for (const [code, room] of rooms.entries()) {
      if (now - room.lastActivity > 30 * 60 * 1000 && room.players.length === 0) {
        if (room.botTimer) clearTimeout(room.botTimer);
        rooms.delete(code);
      }
    }
  }, 60_000);

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
