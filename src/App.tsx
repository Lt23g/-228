import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud, type ToastItem } from './components/GameHud';
import { GameOverModal, PauseModal } from './components/StatusModals';
import { TitleLobby } from './components/TitleLobby';
import { mpClient } from './game/multiplayerClient';
import { NoirTableRenderer } from './game/render/sceneRenderer';
import { soundEngine } from './game/soundEngine';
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
  pickRandom,
  sanitizeMatchForViewer
} from './shared/gameRules';
import { CHARACTER_PROFILES, ITEMS_META, VODKA_TOASTS } from './shared/profiles';
import type {
  AvatarStyle,
  GameEvent,
  ItemType,
  MatchState,
  MatchStats,
  PublicMatchState,
  RoomState,
  RoomSummary
} from './shared/types';

type ScreenState = 'title' | 'playing' | 'paused' | 'gameover';
type TargetMode = 'none' | 'shoot' | 'handcuffs' | 'adrenaline';

function getCharacterQuotes(avatar: AvatarStyle) {
  return (
    CHARACTER_PROFILES.find(c => c.avatar === avatar)?.quotes ??
    CHARACTER_PROFILES[0].quotes
  );
}

export default function App() {
  const urlParams = new URLSearchParams(window.location.search);
  const initialRoomCode = urlParams.get('room')?.toUpperCase() || undefined;
  const autostartParam = urlParams.get('autostart') === '1';

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<NoirTableRenderer | null>(null);

  // Single-player authoritative match state ref (never triggers 60Hz re-renders)
  const singleMatchRef = useRef<MatchState | null>(null);
  const singleKnownChamberRef = useRef<Map<string, 'live' | 'blank'>>(new Map());
  const botTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const eventQueueRef = useRef<Array<{ event: GameEvent; afterState: PublicMatchState }>>([]);
  const playingQueueRef = useRef(false);
  const toastIdRef = useRef(1);

  // React UI state (updated only on discrete game state transitions)
  const [screen, setScreen] = useState<ScreenState>('title');
  const [botCount, setBotCount] = useState(3);
  const [maxHp, setMaxHp] = useState(3);
  const [itemsEnabled, setItemsEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [publicMatch, setPublicMatch] = useState<PublicMatchState | null>(null);
  const [localPlayerId, setLocalPlayerId] = useState('player');
  const [targetMode, setTargetMode] = useState<TargetMode>('none');
  const [isAnimating, setIsAnimating] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [frozenEndStats, setFrozenEndStats] = useState<MatchStats | null>(null);

  // Multiplayer UI state
  const [mpConnected, setMpConnected] = useState(false);
  const [mpClientId, setMpClientId] = useState<string | null>(null);
  const [mpRoom, setMpRoom] = useState<RoomState | null>(null);
  const [mpRoomsList, setMpRoomsList] = useState<RoomSummary[]>([]);
  const [mpError, setMpError] = useState<string | null>(null);

  // Keep latest callbacks in refs for the long-lived Canvas renderer
  const latestActionRefs = useRef({
    onClickOpponent: (_id: string) => {},
    onClickDeskVodka: () => {},
    onClickDeskSmoke: () => {}
  });

  const pushToast = useCallback(
    (text: string, tone: ToastItem['tone'] = 'normal', duration = 3000) => {
      const id = toastIdRef.current++;
      setToasts(prev => [...prev.slice(-2), { id, text, tone }]);
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id));
      }, duration);
    },
    []
  );

  // Mirror state machine to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = screen;
  }, [screen]);

  // Keep renderer synced whenever discrete visual state changes
  useEffect(() => {
    rendererRef.current?.syncSnapshot({
      match: screen === 'title' ? null : publicMatch,
      localPlayerId,
      targetMode,
      paused: screen === 'paused'
    });
  }, [screen, publicMatch, localPlayerId, targetMode]);

  // Helper to show atmospheric toasts & NPC dialogue for any GameEvent
  const describeEventFeedback = useCallback(
    (ev: GameEvent, match: PublicMatchState, myId: string) => {
      const actor = 'actorId' in ev ? match.participants.find(p => p.id === ev.actorId) : undefined;
      const shooter = 'shooterId' in ev ? match.participants.find(p => p.id === ev.shooterId) : undefined;
      const target = 'targetId' in ev && ev.targetId ? match.participants.find(p => p.id === ev.targetId) : undefined;

      if (ev.type === 'spin' && actor) {
        pushToast(
          actor.id === myId
            ? 'Барабан раскручен. Все 6 камор перемешаны.'
            : `${actor.shortName} раскрутил барабан.`,
          'normal',
          2200
        );
      } else if (ev.type === 'cuff_skip' && actor) {
        if (actor.isBot) {
          rendererRef.current?.setSpeech(actor.id, pickRandom(getCharacterQuotes(actor.avatar).cuffSkip), 2.6);
        }
        pushToast(`${actor.shortName} скован наручниками и пропускает ход!`, 'item', 2800);
      } else if (ev.type === 'reload') {
        const extra = match.itemsEnabled ? ' Выданы новые предметы.' : '';
        pushToast(
          ev.bulletCount >= 2
            ? `Перезарядка! В барабане теперь ${ev.bulletCount} боевых патрона!${extra}`
            : `Барабан перезаряжен (1 боевой из 6).${extra}`,
          ev.bulletCount >= 2 ? 'danger' : 'normal',
          3200
        );
      } else if (ev.type === 'vodka' && actor) {
        if (actor.id === myId) {
          const idx = Math.min(VODKA_TOASTS.length - 1, Math.max(0, Math.ceil(ev.drunkLevel) - 1));
          pushToast(VODKA_TOASTS[idx], 'vodka', 3000);
          const botObs = match.participants.find(p => p.alive && p.id !== myId && p.isBot);
          if (botObs && Math.random() < 0.75) {
            rendererRef.current?.setSpeech(
              botObs.id,
              pickRandom(getCharacterQuotes(botObs.avatar).playerDrunk),
              2.6
            );
          }
        }
      } else if (ev.type === 'smoke_prop' && actor) {
        if (actor.id === myId) {
          pushToast('Глубокая затяжка... Нервная дрожь в руках стихла.', 'smoke', 2600);
        }
      } else if (ev.type === 'item' && actor) {
        const meta = ITEMS_META[ev.item];
        if (ev.item === 'handcuffs' && target) {
          pushToast(`${actor.shortName} защёлкнул наручники на ${target.shortName}!`, 'item', 2800);
          if (target.isBot) {
            rendererRef.current?.setSpeech(target.id, pickRandom(getCharacterQuotes(target.avatar).cuffed), 2.6);
          }
        } else if (ev.item === 'magnifier') {
          if (actor.id === myId && ev.peekResult) {
            pushToast(
              ev.peekResult === 'live'
                ? 'Лупа: в текущей каморе БОЕВОЙ патрон!'
                : 'Лупа: текущая камора ПУСТАЯ (холостой).',
              ev.peekResult === 'live' ? 'danger' : 'item',
              3200
            );
          } else {
            pushToast(`${actor.shortName} заглянул в барабан через лупу...`, 'item', 2300);
          }
        } else if (ev.item === 'hacksaw') {
          pushToast(`${actor.shortName} спилил ствол — следующий выстрел нанесёт 2 урона!`, 'danger', 2900);
          if (actor.isBot) {
            rendererRef.current?.setSpeech(actor.id, pickRandom(getCharacterQuotes(actor.avatar).sawed), 2.4);
          }
        } else if (ev.item === 'beer') {
          const what = ev.ejectedResult === 'live' ? 'БОЕВОЙ патрон' : 'холостая камора';
          pushToast(`${actor.shortName} выпил пиво и сбросил: ${what}.`, 'item', 2800);
        } else if (ev.item === 'cigarette') {
          const healed = (ev.healedAmount ?? 0) > 0 ? ' (+1 HP)' : '';
          pushToast(`${actor.shortName} закурил сигарету${healed}.`, 'smoke', 2500);
        } else if (ev.item === 'inverter') {
          pushToast(`${actor.shortName} применил инвертор — полярность каморы изменена!`, 'item', 2800);
        } else if (ev.item === 'adrenaline' && target && ev.stolenItem) {
          const stolenName = ITEMS_META[ev.stolenItem].name;
          pushToast(
            `${actor.shortName} вколол адреналин и украл «${stolenName}» у ${target.shortName}!`,
            'item',
            3000
          );
          if (target.isBot) {
            rendererRef.current?.setSpeech(target.id, pickRandom(getCharacterQuotes(target.avatar).stolen), 2.5);
          }
        } else {
          pushToast(`${actor.shortName} использовал: ${meta.name}.`, 'item', 2200);
        }
      } else if (ev.type === 'shot' && shooter && target) {
        if (ev.result === 'live') {
          const dmgText = ev.damage >= 2 ? ' (ДВОЙНОЙ УРОН!)' : '';
          if (target.id === myId) {
            pushToast(
              ev.targetDied
                ? 'БАХ! Свет лампы гаснет...'
                : `БАХ! Вы ранены${dmgText}. Осталось ${target.hp} HP.`,
              'danger',
              3400
            );
          } else {
            if (target.isBot) {
              const q = getCharacterQuotes(target.avatar);
              rendererRef.current?.setSpeech(
                target.id,
                pickRandom(ev.targetDied ? q.dead : ev.damage >= 2 ? q.heavyHit : q.hit),
                2.8
              );
            }
            pushToast(
              ev.targetDied
                ? `БАХ! ${target.name} выбывает из игры!`
                : `БАХ! ${target.shortName} получает ранение${dmgText} (${target.hp} HP).`,
              'danger',
              3100
            );
          }
        } else {
          if (ev.isSelf && ev.bonusTurn) {
            if (shooter.id === myId) {
              pushToast('ЩЁЛК! Пустая камора — вы получаете дополнительный ход!', 'normal', 2900);
            } else {
              if (shooter.isBot) {
                rendererRef.current?.setSpeech(
                  shooter.id,
                  pickRandom(getCharacterQuotes(shooter.avatar).selfBlank),
                  2.5
                );
              }
              pushToast(`ЩЁЛК! ${shooter.shortName} рискнул в себя и ходит снова!`, 'normal', 2600);
            }
          } else if (target.id === myId) {
            pushToast('ЩЁЛК! Холостой... Вам повезло.', 'normal', 2400);
          } else {
            if (target.isBot) {
              rendererRef.current?.setSpeech(
                target.id,
                pickRandom(getCharacterQuotes(target.avatar).relieved),
                2.3
              );
            }
            pushToast(`ЩЁЛК! Пусто. ${target.shortName} ухмыляется.`, 'normal', 2300);
          }
        }
      }
    },
    [pushToast]
  );

  // Process visual event queue sequentially so overlapping events never cancel each other
  const processEventQueue = useCallback(
    (onAllDone?: () => void) => {
      if (playingQueueRef.current) return;
      const nextItem = eventQueueRef.current.shift();
      if (!nextItem) {
        setIsAnimating(false);
        onAllDone?.();
        return;
      }

      playingQueueRef.current = true;
      setIsAnimating(true);

      const { event, afterState } = nextItem;
      const myId = afterState.mode === 'multi' ? mpClient.clientId ?? 'player' : 'player';

      // For shot events, sync updated HP/blood/injuries right after impact completes
      if (event.type !== 'shot') {
        setPublicMatch(afterState);
        describeEventFeedback(event, afterState, myId);
      } else {
        // Show pre-shot quote from shooter bot if shooting someone else
        const shooter = afterState.participants.find(p => p.id === event.shooterId);
        if (shooter && shooter.isBot && !event.isSelf) {
          rendererRef.current?.setSpeech(
            shooter.id,
            pickRandom(getCharacterQuotes(shooter.avatar).shootOther),
            2.1
          );
        }
      }

      const finishStep = () => {
        if (event.type === 'shot') {
          setPublicMatch(afterState);
          describeEventFeedback(event, afterState, myId);
        }
        playingQueueRef.current = false;

        if (afterState.phase === 'gameover') {
          eventQueueRef.current = [];
          setIsAnimating(false);
          setFrozenEndStats({ ...afterState.stats });
          setTimeout(() => setScreen('gameover'), 650);
          return;
        }

        if (eventQueueRef.current.length > 0) {
          processEventQueue(onAllDone);
        } else {
          setIsAnimating(false);
          onAllDone?.();
        }
      };

      if (rendererRef.current) {
        rendererRef.current.playEvent(event, finishStep);
      } else {
        finishStep();
      }
    },
    [describeEventFeedback]
  );

  // ==================== SINGLE-PLAYER AI SCHEDULER ====================

  const clearBotTimer = useCallback(() => {
    if (botTimerRef.current) {
      clearTimeout(botTimerRef.current);
      botTimerRef.current = null;
    }
  }, []);

  const scheduleSingleBotTurn = useCallback(() => {
    clearBotTimer();
    const match = singleMatchRef.current;
    if (!match || match.phase !== 'playing') return;

    const actorId = getCurrentActorId(match);
    const actor = getParticipant(match, actorId);
    if (!actor || !actor.alive || !actor.isBot) return;

    botTimerRef.current = setTimeout(() => {
      botTimerRef.current = null;
      const curMatch = singleMatchRef.current;
      if (!curMatch || curMatch.phase !== 'playing') return;
      if (getCurrentActorId(curMatch) !== actorId) return;

      const known = singleKnownChamberRef.current.get(actorId) ?? null;
      const decision = decideBotAction(curMatch, actorId, known);

      if (decision.action === 'item') {
        const res = applyUseItem(curMatch, actorId, decision.item, decision.targetId);
        if (res.ok) {
          if (decision.item === 'magnifier' && res.privatePeek) {
            singleKnownChamberRef.current.set(actorId, res.privatePeek);
          }
          if (decision.item === 'beer' || decision.item === 'inverter') {
            singleKnownChamberRef.current.clear();
          }
          const viewerKnown = singleKnownChamberRef.current.get('player') ?? null;
          for (const ev of res.events) {
            eventQueueRef.current.push({
              event: ev,
              afterState: sanitizeMatchForViewer(curMatch, viewerKnown)
            });
          }
          processEventQueue(() => scheduleSingleBotTurn());
          return;
        }
      }

      if (decision.action === 'spin') {
        const res = applySpin(curMatch, actorId);
        if (res.ok && res.event) {
          singleKnownChamberRef.current.clear();
          eventQueueRef.current.push({
            event: res.event,
            afterState: sanitizeMatchForViewer(curMatch, null)
          });
          processEventQueue(() => scheduleSingleBotTurn());
          return;
        }
      }

      const targetId =
        decision.action === 'shot'
          ? decision.targetId
          : curMatch.participants.find(p => p.alive && p.id !== actorId)?.id ?? actorId;
      const shotRes = applyShot(curMatch, actorId, targetId);
      if (shotRes.ok) {
        singleKnownChamberRef.current.clear();
        for (const ev of shotRes.events) {
          eventQueueRef.current.push({
            event: ev,
            afterState: sanitizeMatchForViewer(curMatch, null)
          });
        }
        processEventQueue(() => scheduleSingleBotTurn());
      }
    }, 800);
  }, [clearBotTimer, processEventQueue]);

  // ==================== START SINGLE-PLAYER MATCH ====================

  const startSingleGame = useCallback(() => {
    soundEngine.init();
    clearBotTimer();
    eventQueueRef.current = [];
    playingQueueRef.current = false;
    singleKnownChamberRef.current.clear();

    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    const match = createMatch({
      id: `sp_${Date.now()}`,
      mode: 'single',
      maxHp,
      itemsEnabled,
      humans: [{ id: 'player', name: 'Вы', avatar: 'scar' }],
      botCount
    });
    singleMatchRef.current = match;

    const pub = sanitizeMatchForViewer(match, null);
    setLocalPlayerId('player');
    setPublicMatch(pub);
    setTargetMode('none');
    setFrozenEndStats(null);
    setScreen('playing');

    soundEngine.playReload();
    setTimeout(() => soundEngine.playCylinderSpin(), 450);

    pushToast(
      itemsEnabled
        ? 'Барабан заряжен (1 боевой из 6). На столе предметы — ходите с умом.'
        : 'Барабан заряжен (1 боевой из 6). Ваш ход.',
      'normal',
      3200
    );
  }, [botCount, maxHp, itemsEnabled, clearBotTimer, pushToast]);

  // ==================== PLAYER ACTIONS (SINGLE & MULTI) ====================

  const handleShootTarget = useCallback(
    (targetId: string) => {
      if (!publicMatch || publicMatch.phase !== 'playing' || isAnimating) return;
      setTargetMode('none');

      if (publicMatch.mode === 'multi') {
        mpClient.send({ type: 'action_shot', targetId });
        return;
      }

      const match = singleMatchRef.current;
      if (!match) return;
      const res = applyShot(match, 'player', targetId);
      if (!res.ok) {
        if (res.error) pushToast(res.error, 'danger', 2000);
        return;
      }
      singleKnownChamberRef.current.clear();
      for (const ev of res.events) {
        eventQueueRef.current.push({
          event: ev,
          afterState: sanitizeMatchForViewer(match, null)
        });
      }
      processEventQueue(() => scheduleSingleBotTurn());
    },
    [publicMatch, isAnimating, pushToast, processEventQueue, scheduleSingleBotTurn]
  );

  const handleSpin = useCallback(() => {
    if (!publicMatch || publicMatch.phase !== 'playing' || isAnimating) return;
    setTargetMode('none');

    if (publicMatch.mode === 'multi') {
      mpClient.send({ type: 'action_spin' });
      return;
    }

    const match = singleMatchRef.current;
    if (!match) return;
    const res = applySpin(match, 'player');
    if (!res.ok) {
      if (res.error) pushToast(res.error, 'danger', 2000);
      return;
    }
    singleKnownChamberRef.current.clear();
    if (res.event) {
      eventQueueRef.current.push({
        event: res.event,
        afterState: sanitizeMatchForViewer(match, null)
      });
      processEventQueue();
    }
  }, [publicMatch, isAnimating, pushToast, processEventQueue]);

  const executeItemUse = useCallback(
    (item: ItemType, targetId?: string) => {
      if (!publicMatch || publicMatch.phase !== 'playing' || isAnimating) return;
      setTargetMode('none');

      if (publicMatch.mode === 'multi') {
        mpClient.send({ type: 'action_item', item, targetId });
        return;
      }

      const match = singleMatchRef.current;
      if (!match) return;
      const res = applyUseItem(match, 'player', item, targetId);
      if (!res.ok) {
        if (res.error) pushToast(res.error, 'danger', 2400);
        return;
      }

      if (item === 'magnifier' && res.privatePeek) {
        singleKnownChamberRef.current.set('player', res.privatePeek);
      } else if (item === 'beer' || item === 'inverter') {
        singleKnownChamberRef.current.clear();
      }

      const known = singleKnownChamberRef.current.get('player') ?? null;
      for (const ev of res.events) {
        eventQueueRef.current.push({
          event: ev,
          afterState: sanitizeMatchForViewer(match, known)
        });
      }
      processEventQueue();
    },
    [publicMatch, isAnimating, pushToast, processEventQueue]
  );

  const handleUseItemClick = useCallback(
    (item: ItemType) => {
      if (!publicMatch || isAnimating) return;
      const aliveOpps = publicMatch.participants.filter(p => p.alive && p.id !== localPlayerId);

      if (item === 'handcuffs') {
        const valid = aliveOpps.filter(o => o.cuffedTurns === 0);
        if (valid.length === 0) {
          pushToast('Все соперники уже в наручниках!', 'item', 2000);
          return;
        }
        if (valid.length === 1) {
          executeItemUse('handcuffs', valid[0].id);
        } else {
          setTargetMode(prev => (prev === 'handcuffs' ? 'none' : 'handcuffs'));
        }
        return;
      }

      if (item === 'adrenaline') {
        const valid = aliveOpps.filter(o => o.items.some(i => i !== 'adrenaline'));
        if (valid.length === 0) {
          pushToast('У соперников нет предметов для кражи.', 'item', 2000);
          return;
        }
        if (valid.length === 1) {
          executeItemUse('adrenaline', valid[0].id);
        } else {
          setTargetMode(prev => (prev === 'adrenaline' ? 'none' : 'adrenaline'));
        }
        return;
      }

      executeItemUse(item);
    },
    [publicMatch, localPlayerId, isAnimating, executeItemUse, pushToast]
  );

  const handleSelectTarget = useCallback(
    (targetId: string) => {
      if (targetMode === 'handcuffs') {
        executeItemUse('handcuffs', targetId);
      } else if (targetMode === 'adrenaline') {
        executeItemUse('adrenaline', targetId);
      } else {
        handleShootTarget(targetId);
      }
    },
    [targetMode, executeItemUse, handleShootTarget]
  );

  const handleToggleShootTarget = useCallback(() => {
    if (!publicMatch || isAnimating) return;
    const aliveOpps = publicMatch.participants.filter(p => p.alive && p.id !== localPlayerId);
    if (aliveOpps.length === 0) return;
    if (aliveOpps.length === 1) {
      handleShootTarget(aliveOpps[0].id);
      return;
    }
    setTargetMode(prev => (prev === 'shoot' ? 'none' : 'shoot'));
  }, [publicMatch, localPlayerId, isAnimating, handleShootTarget]);

  const handleVodka = useCallback(() => {
    if (!publicMatch || publicMatch.phase !== 'playing') return;
    if (publicMatch.mode === 'multi') {
      mpClient.send({ type: 'action_vodka' });
      return;
    }
    const match = singleMatchRef.current;
    if (!match) return;
    const res = applyVodka(match, 'player');
    if (!res.ok) {
      if (res.error) pushToast(res.error, 'vodka', 2200);
      return;
    }
    const known = singleKnownChamberRef.current.get('player') ?? null;
    const pub = sanitizeMatchForViewer(match, known);
    setPublicMatch(pub);
    if (res.event) {
      rendererRef.current?.playEvent(res.event);
      describeEventFeedback(res.event, pub, 'player');
    }
  }, [publicMatch, pushToast, describeEventFeedback]);

  const handleDeskSmoke = useCallback(() => {
    if (!publicMatch || publicMatch.phase !== 'playing') return;
    if (publicMatch.mode === 'multi') {
      mpClient.send({ type: 'action_smoke_prop' });
      return;
    }
    const match = singleMatchRef.current;
    if (!match) return;
    const res = applyDeskSmoke(match, 'player');
    if (!res.ok) return;
    const known = singleKnownChamberRef.current.get('player') ?? null;
    const pub = sanitizeMatchForViewer(match, known);
    setPublicMatch(pub);
    if (res.event) {
      rendererRef.current?.playEvent(res.event);
      describeEventFeedback(res.event, pub, 'player');
    }
  }, [publicMatch, describeEventFeedback]);

  const handleToggleSound = useCallback(() => {
    soundEngine.init();
    setSoundEnabled(soundEngine.toggle());
  }, []);

  // Update renderer callback refs on every render without recreating canvas
  latestActionRefs.current = {
    onClickOpponent: handleSelectTarget,
    onClickDeskVodka: handleVodka,
    onClickDeskSmoke: handleDeskSmoke
  };

  // Mount Canvas 2D renderer ONCE
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = new NoirTableRenderer(canvas, {
      onClickOpponent: id => latestActionRefs.current.onClickOpponent(id),
      onClickDeskVodka: () => latestActionRefs.current.onClickDeskVodka(),
      onClickDeskSmoke: () => latestActionRefs.current.onClickDeskSmoke(),
      onHiccupToast: () => pushToast('*Ик!* ...стол опять куда-то поехал.', 'vodka', 1700)
    });
    rendererRef.current = renderer;
    return () => {
      renderer.destroy();
      rendererRef.current = null;
    };
  }, [pushToast]);

  // Autostart support (?autostart=1) for direct gameplay & automated verification
  useEffect(() => {
    if (autostartParam) {
      startSingleGame();
    } else if (initialRoomCode) {
      mpClient.connect();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ==================== WEBSOCKET MULTIPLAYER SUBSCRIPTION ====================

  useEffect(() => {
    const offStatus = mpClient.onStatus(conn => {
      setMpConnected(conn);
      if (conn) {
        mpClient.send({ type: 'list_rooms' });
      }
    });

    const offMsg = mpClient.onMessage(msg => {
      if (msg.type === 'welcome') {
        setMpClientId(msg.clientId);
      } else if (msg.type === 'rooms_list') {
        setMpRoomsList(msg.rooms);
      } else if (msg.type === 'room_state') {
        setMpRoom(msg.room);
        setMpError(null);
      } else if (msg.type === 'room_left') {
        setMpRoom(null);
        setPublicMatch(null);
        setScreen('title');
      } else if (msg.type === 'error') {
        setMpError(msg.message);
        pushToast(msg.message, 'danger', 2800);
      } else if (msg.type === 'private_peek') {
        pushToast(
          msg.chamber === 'live'
            ? 'Лупа: в текущей каморе БОЕВОЙ патрон!'
            : 'Лупа: текущая камора ПУСТАЯ!',
          msg.chamber === 'live' ? 'danger' : 'item',
          3200
        );
      } else if (msg.type === 'match_state') {
        const myId = mpClient.clientId ?? 'player';
        setLocalPlayerId(myId);
        if (screen === 'title' || screen === 'gameover') {
          setFrozenEndStats(null);
          setScreen('playing');
        }
        if (msg.event) {
          eventQueueRef.current.push({
            event: msg.event,
            afterState: msg.state
          });
          processEventQueue();
        } else {
          setPublicMatch(msg.state);
          if (msg.state.phase === 'gameover') {
            setFrozenEndStats({ ...msg.state.stats });
            setScreen('gameover');
          }
        }
      }
    });

    return () => {
      offStatus();
      offMsg();
    };
  }, [screen, pushToast, processEventQueue]);

  // ==================== KEYBOARD SHORTCUTS ====================

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if (isInput) return;

      if (screen === 'title' && !mpRoom && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        startSingleGame();
        return;
      }

      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P' || e.key === 'з' || e.key === 'З') {
        if (screen === 'playing') {
          if (targetMode !== 'none') {
            setTargetMode('none');
          } else {
            setScreen('paused');
          }
        } else if (screen === 'paused') {
          setScreen('playing');
        }
        return;
      }

      if (e.key === 'm' || e.key === 'M' || e.key === 'ь' || e.key === 'Ь') {
        handleToggleSound();
        return;
      }

      if (screen === 'playing' && publicMatch && !isAnimating) {
        const isMyTurn = getCurrentActorId(publicMatch as never) === localPlayerId;
        if (!isMyTurn) return;
        if (e.key === '1') {
          handleShootTarget(localPlayerId);
        } else if (e.key === '2') {
          handleToggleShootTarget();
        } else if (e.key === '3') {
          handleSpin();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    screen,
    mpRoom,
    targetMode,
    publicMatch,
    localPlayerId,
    isAnimating,
    startSingleGame,
    handleToggleSound,
    handleShootTarget,
    handleToggleShootTarget,
    handleSpin
  ]);

  const handleExitToLobby = () => {
    clearBotTimer();
    eventQueueRef.current = [];
    playingQueueRef.current = false;
    setIsAnimating(false);
    setTargetMode('none');
    if (publicMatch?.mode === 'multi') {
      mpClient.send({ type: 'leave_room' });
      setMpRoom(null);
    }
    singleMatchRef.current = null;
    setPublicMatch(null);
    setScreen('title');
  };

  const handlePlayAgain = () => {
    if (publicMatch?.mode === 'multi') {
      mpClient.send({ type: 'restart_match' });
    } else {
      startSingleGame();
    }
  };

  const winnerParticipant =
    publicMatch && publicMatch.winnerId
      ? publicMatch.participants.find(p => p.id === publicMatch.winnerId)
      : null;

  const isLocalVictory = Boolean(publicMatch && publicMatch.winnerId === localPlayerId);
  const canRestartMatch =
    publicMatch?.mode !== 'multi' || (mpRoom !== null && mpRoom.hostId === mpClientId);

  return (
    <div className="relative w-full h-dvh overflow-hidden bg-[#080709]">
      {/* Isolated full-bleed Canvas 2D surface */}
      <div className="fixed inset-0 z-0">
        <canvas
          ref={canvasRef}
          data-testid="game-canvas"
          className="block w-full h-full"
        />
      </div>

      {/* Title & Multiplayer Lobby Overlay */}
      {screen === 'title' && (
        <TitleLobby
          botCount={botCount}
          setBotCount={setBotCount}
          maxHp={maxHp}
          setMaxHp={setMaxHp}
          itemsEnabled={itemsEnabled}
          setItemsEnabled={setItemsEnabled}
          onStartSingle={startSingleGame}
          mpConnected={mpConnected}
          mpClientId={mpClientId}
          mpRoom={mpRoom}
          mpRoomsList={mpRoomsList}
          mpError={mpError}
          onConnectMp={() => mpClient.connect()}
          onRefreshRooms={() => mpClient.send({ type: 'list_rooms' })}
          onCreateRoom={opts => mpClient.send({ type: 'create_room', ...opts })}
          onJoinRoom={(code, playerName, avatar) =>
            mpClient.send({ type: 'join_room', code, playerName, avatar })
          }
          onLeaveRoom={() => mpClient.send({ type: 'leave_room' })}
          onStartMpMatch={() => mpClient.send({ type: 'start_match' })}
          initialRoomCode={initialRoomCode}
        />
      )}

      {/* Active Gameplay World-Matched HUD */}
      {(screen === 'playing' || screen === 'paused') && publicMatch && (
        <GameHud
          match={publicMatch}
          localPlayerId={localPlayerId}
          targetMode={targetMode}
          isAnimating={isAnimating}
          soundEnabled={soundEnabled}
          toasts={toasts}
          onShootSelf={() => handleShootTarget(localPlayerId)}
          onToggleShootTarget={handleToggleShootTarget}
          onSelectTarget={handleSelectTarget}
          onCancelTarget={() => setTargetMode('none')}
          onSpin={handleSpin}
          onUseItem={handleUseItemClick}
          onVodka={handleVodka}
          onDeskSmoke={handleDeskSmoke}
          onToggleSound={handleToggleSound}
          onOpenPause={() => setScreen('paused')}
          onSendChat={
            publicMatch.mode === 'multi'
              ? text => mpClient.send({ type: 'chat', text })
              : undefined
          }
        />
      )}

      {/* Pause Modal */}
      {screen === 'paused' && (
        <PauseModal
          isMultiplayer={publicMatch?.mode === 'multi'}
          onResume={() => setScreen('playing')}
          onRestart={handlePlayAgain}
          onExitLobby={handleExitToLobby}
        />
      )}

      {/* Game Over / Victory Modal */}
      {screen === 'gameover' && frozenEndStats && (
        <GameOverModal
          victory={isLocalVictory}
          winnerName={winnerParticipant?.name ?? 'Неизвестный'}
          stats={frozenEndStats}
          canRestart={canRestartMatch}
          onPlayAgain={handlePlayAgain}
          onExitLobby={handleExitToLobby}
        />
      )}
    </div>
  );
}
