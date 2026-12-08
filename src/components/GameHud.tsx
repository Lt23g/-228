import { useState } from 'react';
import { getCurrentActorId } from '../shared/gameRules';
import { ITEMS_META, QUICK_CHAT_PHRASES } from '../shared/profiles';
import type { ItemType, PublicMatchState } from '../shared/types';
import { ItemIcon, VitalityHearts } from './ItemIcon';

export interface ToastItem {
  id: number;
  text: string;
  tone: 'normal' | 'danger' | 'vodka' | 'smoke' | 'item';
}

interface GameHudProps {
  match: PublicMatchState;
  localPlayerId: string;
  targetMode: 'none' | 'shoot' | 'handcuffs' | 'adrenaline';
  isAnimating: boolean;
  soundEnabled: boolean;
  toasts: ToastItem[];
  onShootSelf: () => void;
  onToggleShootTarget: () => void;
  onSelectTarget: (targetId: string) => void;
  onCancelTarget: () => void;
  onSpin: () => void;
  onUseItem: (item: ItemType) => void;
  onVodka: () => void;
  onDeskSmoke: () => void;
  onToggleSound: () => void;
  onOpenPause: () => void;
  onSendChat?: (text: string) => void;
}

export function GameHud({
  match,
  localPlayerId,
  targetMode,
  isAnimating,
  soundEnabled,
  toasts,
  onShootSelf,
  onToggleShootTarget,
  onSelectTarget,
  onCancelTarget,
  onSpin,
  onUseItem,
  onVodka,
  onDeskSmoke,
  onToggleSound,
  onOpenPause,
  onSendChat
}: GameHudProps) {
  const [chatOpen, setChatOpen] = useState(false);
  const [chatText, setChatText] = useState('');

  const localPlayer = match.participants.find(p => p.id === localPlayerId);
  const currentActorId = getCurrentActorId(match as never);
  const currentActor = match.participants.find(p => p.id === currentActorId);
  const isMyTurn = currentActorId === localPlayerId && match.phase === 'playing' && !isAnimating;

  const aliveOpponents = match.participants.filter(p => p.alive && p.id !== localPlayerId);
  const validTargets = aliveOpponents.filter(op => {
    if (targetMode === 'handcuffs') return op.cuffedTurns === 0;
    if (targetMode === 'adrenaline') return op.items.some(i => i !== 'adrenaline');
    return true;
  });

  // Group player's inventory items with counts for clean belt rendering
  const itemCounts = new Map<ItemType, number>();
  for (const it of localPlayer?.items ?? []) {
    itemCounts.set(it, (itemCounts.get(it) ?? 0) + 1);
  }
  const ownedItems = Array.from(itemCounts.entries());

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = chatText.trim();
    if (!clean || !onSendChat) return;
    onSendChat(clean);
    setChatText('');
    setChatOpen(false);
  };

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between">
      {/* ==================== TOP NOIR HUD STRIP ==================== */}
      <div className="pointer-events-auto flex items-center justify-between gap-3 px-3 sm:px-5 py-2.5 bg-[#0b090a]/92 border-b border-[#c99b52]/28">
        {/* Left: Clean typographic match status (no static pill islands) */}
        <div className="flex items-center gap-2.5 sm:gap-4 text-xs sm:text-sm min-w-0">
          <span className="font-display font-semibold tracking-wider text-[#f3e6d4] whitespace-nowrap">
            РАУНД <span className="font-mono-num text-[#f2c97d]">{match.round}</span>
          </span>
          <span className="text-white/20" aria-hidden="true">·</span>
          <span className="font-mono-num text-[#cfc5ba] whitespace-nowrap">
            Боевых: <strong className="text-[#f59e0b]">{match.revolver.remainingBullets}</strong> /{' '}
            {match.revolver.remainingChambers}
          </span>
          {match.revolver.sawedOff && (
            <>
              <span className="text-white/20" aria-hidden="true">·</span>
              <span className="font-display font-bold tracking-wide text-[#ff7366] whitespace-nowrap">
                УРОН ×2
              </span>
            </>
          )}
          <span className="hidden md:inline text-white/20" aria-hidden="true">·</span>
          <span
            className={`hidden md:inline font-semibold whitespace-nowrap truncate ${
              isMyTurn ? 'text-[#f2c97d]' : 'text-[#ef9a92]'
            }`}
          >
            {currentActorId === localPlayerId
              ? 'Ваш ход'
              : `Ход: ${currentActor?.shortName ?? 'Соперник'}`}
          </span>
        </div>

        {/* Right: Local Player Vitality Sockets + Effects + Compact Square Utility Buttons */}
        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          {localPlayer && (
            <div className="flex items-center gap-2.5">
              <VitalityHearts hp={localPlayer.hp} maxHp={localPlayer.maxHp} />
              {localPlayer.cuffedTurns > 0 && (
                <span className="text-xs font-semibold text-[#cbd5e1] whitespace-nowrap">
                  В наручниках
                </span>
              )}
              {localPlayer.drunk >= 1 && (
                <span className="hidden sm:inline text-xs font-mono-num text-[#6ee7b7] whitespace-nowrap">
                  40° {Math.ceil(localPlayer.drunk)}/5
                </span>
              )}
              {localPlayer.calmTurns > 0 && (
                <span className="hidden lg:inline text-xs text-[#fdba74] whitespace-nowrap">
                  Спокойствие
                </span>
              )}
            </div>
          )}

          <div className="flex items-center gap-1.5">
            {match.mode === 'multi' && onSendChat && (
              <button
                type="button"
                tabIndex={-1}
                aria-label="Чат за столом"
                onClick={e => {
                  e.currentTarget.blur();
                  setChatOpen(v => !v);
                }}
                className="h-8 px-2.5 rounded-md bg-[#1a1618] hover:bg-[#272022] border border-white/15 text-xs font-semibold text-[#ece4d8] cursor-pointer whitespace-nowrap"
              >
                Чат
              </button>
            )}
            <button
              type="button"
              tabIndex={-1}
              aria-label={soundEnabled ? 'Выключить звук' : 'Включить звук'}
              onClick={e => {
                e.currentTarget.blur();
                onToggleSound();
              }}
              className="w-8 h-8 rounded-md bg-[#1a1618] hover:bg-[#272022] border border-white/15 flex items-center justify-center text-[#ece4d8] cursor-pointer"
              title="Звук (M)"
            >
              {soundEnabled ? (
                <svg viewBox="0 0 20 20" fill="none" className="w-4 h-4" aria-hidden="true">
                  <path d="M3 8H6.5L11 4V16L6.5 12H3V8Z" fill="currentColor" />
                  <path d="M13.8 7.2C15 8.4 15 11.6 13.8 12.8M16 5C18.2 7.2 18.2 12.8 16 15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
              ) : (
                <svg viewBox="0 0 20 20" fill="none" className="w-4 h-4 text-[#9c9186]" aria-hidden="true">
                  <path d="M3 8H6.5L11 4V16L6.5 12H3V8Z" fill="currentColor" />
                  <path d="M14 7.5L18 12.5M18 7.5L14 12.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
              )}
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Пауза и меню"
              onClick={e => {
                e.currentTarget.blur();
                onOpenPause();
              }}
              className="w-8 h-8 rounded-md bg-[#1a1618] hover:bg-[#272022] border border-white/15 flex items-center justify-center text-[#ece4d8] cursor-pointer"
              title="Пауза (Esc)"
            >
              <svg viewBox="0 0 20 20" fill="none" className="w-4 h-4" aria-hidden="true">
                <rect x="5" y="4" width="3.5" height="12" rx="0.8" fill="currentColor" />
                <rect x="11.5" y="4" width="3.5" height="12" rx="0.8" fill="currentColor" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* ==================== FLOATING EVENT TOASTS ==================== */}
      <div className="pointer-events-none fixed top-14 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-1.5 w-[min(92vw,540px)]">
        {toasts.map(t => (
          <div
            key={t.id}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium text-center border shadow-[0_10px_28px_rgba(0,0,0,0.72)] ${
              t.tone === 'danger'
                ? 'bg-[#2e0c0b]/95 border-[#e8483c]/70 text-[#ffd8d4]'
                : t.tone === 'vodka'
                ? 'bg-[#0e221d]/95 border-[#6ee7b7]/55 text-[#d7fff0]'
                : t.tone === 'smoke'
                ? 'bg-[#241911]/95 border-[#f59e0b]/55 text-[#ffe8cc]'
                : t.tone === 'item'
                ? 'bg-[#171c26]/95 border-[#94a3b8]/60 text-[#e2e8f0]'
                : 'bg-[#120f11]/94 border-[#c99b52]/50 text-[#f3e9db]'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>

      {/* ==================== MULTIPLAYER QUICK CHAT POPOVER ==================== */}
      {chatOpen && match.mode === 'multi' && onSendChat && (
        <div className="pointer-events-auto fixed top-14 right-4 z-30 w-72 bg-[#120f11]/96 border border-[#c99b52]/40 rounded-lg p-3 shadow-[0_16px_40px_rgba(0,0,0,0.85)]">
          <div className="flex flex-wrap gap-1.5 mb-2.5">
            {QUICK_CHAT_PHRASES.map(phrase => (
              <button
                key={phrase}
                type="button"
                onClick={() => {
                  onSendChat(phrase);
                  setChatOpen(false);
                }}
                className="px-2 py-1 text-xs rounded bg-[#1d181a] hover:bg-[#2c2325] border border-white/10 text-[#e6dccd] cursor-pointer"
              >
                {phrase}
              </button>
            ))}
          </div>
          <form onSubmit={handleChatSubmit} className="flex gap-1.5">
            <input
              type="text"
              value={chatText}
              onChange={e => setChatText(e.target.value)}
              maxLength={80}
              placeholder="Сказать за столом..."
              className="flex-1 px-2.5 py-1.5 rounded bg-[#09080a] border border-white/15 text-xs text-[#f3e9db] focus:outline-none focus:border-[#c99b52]"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded bg-[#9e2720] text-xs font-semibold text-white cursor-pointer"
            >
              Ок
            </button>
          </form>
        </div>
      )}

      {/* ==================== BOTTOM UNIFIED TACTICAL DOCK ==================== */}
      <div className="pointer-events-auto flex flex-col bg-[#0a080a]/95 border-t border-[#c99b52]/28">
        {/* Target Selection Strip (appears when aiming at rival / handcuffs / adrenaline) */}
        {targetMode !== 'none' && isMyTurn && (
          <div className="flex items-center justify-center flex-wrap gap-2 px-3 py-2 bg-[#2b0f0d]/95 border-b border-[#e8483c]/45">
            <span className="text-xs sm:text-sm font-semibold text-[#ffe8e6]">
              {targetMode === 'handcuffs'
                ? 'Кого приковать наручниками?'
                : targetMode === 'adrenaline'
                ? 'У кого украсть предмет?'
                : 'Выберите цель за столом:'}
            </span>
            {validTargets.map(op => (
              <button
                key={op.id}
                type="button"
                onClick={() => onSelectTarget(op.id)}
                className="px-3 py-1.5 rounded-md bg-[#7c1f19] hover:bg-[#9e2720] border border-[#fca5a5]/55 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
              >
                {op.shortName} ({op.hp} HP)
              </button>
            ))}
            <button
              type="button"
              onClick={onCancelTarget}
              className="px-2.5 py-1.5 rounded-md bg-[#1c1718] hover:bg-[#2a2224] border border-white/15 text-xs text-[#d6ccc0] cursor-pointer"
            >
              Отмена
            </button>
          </div>
        )}

        {/* Tactical Item Belt (only when player holds items) */}
        {match.itemsEnabled && ownedItems.length > 0 && (
          <div className="flex items-center justify-center gap-2 px-3 pt-2 pb-1 overflow-x-auto">
            {ownedItems.map(([type, count]) => {
              const meta = ITEMS_META[type];
              const isSelected =
                (targetMode === 'handcuffs' && type === 'handcuffs') ||
                (targetMode === 'adrenaline' && type === 'adrenaline');
              const disabled =
                !isMyTurn ||
                (type === 'hacksaw' && match.revolver.sawedOff) ||
                (type === 'handcuffs' && aliveOpponents.every(o => o.cuffedTurns > 0)) ||
                (type === 'adrenaline' &&
                  aliveOpponents.every(o => !o.items.some(i => i !== 'adrenaline')));

              return (
                <button
                  key={type}
                  type="button"
                  disabled={disabled}
                  onClick={() => onUseItem(type)}
                  title={`${meta.name}: ${meta.description}`}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-md border text-left transition-colors shrink-0 cursor-pointer disabled:opacity-38 disabled:cursor-not-allowed ${
                    isSelected
                      ? 'bg-[#332720] border-[#f2c97d] text-[#fff6e5]'
                      : 'bg-[#171416] hover:bg-[#231d20] border-white/14 hover:border-[#c99b52]/65 text-[#ece4d8]'
                  }`}
                >
                  <ItemIcon type={type} className="w-4 h-4 shrink-0" />
                  <div className="leading-tight">
                    <div className="text-xs font-semibold whitespace-nowrap">
                      {meta.name}
                      {count > 1 && (
                        <span className="ml-1 font-mono-num text-[#f2c97d]">×{count}</span>
                      )}
                    </div>
                    <div className="hidden sm:block text-[10px] text-[#a69b8f] whitespace-nowrap">
                      {meta.shortName}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Primary Action Buttons Row */}
        <div className="flex items-center justify-center flex-wrap gap-2 px-3 py-2.5">
          <button
            type="button"
            disabled={!isMyTurn}
            onClick={onShootSelf}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#5e201c] hover:bg-[#752722] disabled:opacity-40 disabled:cursor-not-allowed border border-[#e8483c]/55 text-[#ffecea] font-display text-sm sm:text-base font-semibold tracking-wider uppercase transition-colors cursor-pointer whitespace-nowrap"
            title="Выстрелить в себя (клавиша 1). Холостой = доп. ход!"
          >
            <ItemIcon type="revolver" className="w-5 h-5" />
            <span>В себя</span>
            <span className="hidden md:inline font-sans text-[11px] normal-case tracking-normal text-[#f5bcb6] font-normal">
              (холостой = ход)
            </span>
          </button>

          <button
            type="button"
            disabled={!isMyTurn || aliveOpponents.length === 0}
            onClick={onToggleShootTarget}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed border font-display text-sm sm:text-base font-semibold tracking-wider uppercase transition-colors cursor-pointer whitespace-nowrap ${
              targetMode === 'shoot'
                ? 'bg-[#a82b22] border-[#fca5a5] text-white'
                : 'bg-[#5d421b] hover:bg-[#705020] border-[#f2c97d]/55 text-[#fff5e4]'
            }`}
            title="Выстрелить в соперника (клавиша 2)"
          >
            <ItemIcon type="target" className="w-5 h-5" />
            <span>В соперника</span>
          </button>

          <button
            type="button"
            disabled={!isMyTurn || match.spunThisTurn}
            onClick={onSpin}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#24282e] hover:bg-[#2f353d] disabled:opacity-40 disabled:cursor-not-allowed border border-white/18 text-[#e6ecf2] font-display text-sm sm:text-base font-semibold tracking-wider uppercase transition-colors cursor-pointer whitespace-nowrap"
            title="Раскрутить барабан (1 раз за ход, клавиша 3)"
          >
            <ItemIcon type="spin" className="w-5 h-5" />
            <span>Крутить</span>
          </button>

          <div className="hidden sm:block w-px h-7 bg-white/12 mx-0.5" aria-hidden="true" />

          <button
            type="button"
            disabled={
              !localPlayer?.alive ||
              localPlayer.vodkaLeft <= 0 ||
              localPlayer.drunk >= 5
            }
            onClick={onVodka}
            className="flex items-center gap-1.5 px-3 py-2.5 rounded-lg bg-[#163029] hover:bg-[#1e4037] disabled:opacity-40 disabled:cursor-not-allowed border border-[#6ee7b7]/35 text-[#d7fff0] font-display text-sm font-semibold tracking-wider uppercase transition-colors cursor-pointer whitespace-nowrap"
            title="Водка «Удача 40°» (храбрость +0%, вертолёты +40%)"
          >
            <ItemIcon type="vodka" className="w-4 h-4" />
            <span>Водка</span>
          </button>

          <button
            type="button"
            disabled={!localPlayer?.alive}
            onClick={onDeskSmoke}
            className="flex items-center gap-1.5 px-3 py-2.5 rounded-lg bg-[#342519] hover:bg-[#443121] disabled:opacity-40 disabled:cursor-not-allowed border border-[#f59e0b]/35 text-[#ffe8cc] font-display text-sm font-semibold tracking-wider uppercase transition-colors cursor-pointer whitespace-nowrap"
            title="Закурить сигарету со стола — успокоить дрожь рук"
          >
            <ItemIcon type="smoke" className="w-4 h-4" />
            <span>Закурить</span>
          </button>
        </div>
      </div>
    </div>
  );
}
