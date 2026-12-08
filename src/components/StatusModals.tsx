import type { MatchStats } from '../shared/types';

interface PauseModalProps {
  isMultiplayer: boolean;
  onResume: () => void;
  onRestart: () => void;
  onExitLobby: () => void;
}

export function PauseModal({
  isMultiplayer,
  onResume,
  onRestart,
  onExitLobby
}: PauseModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#060507]/82"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div className="w-full max-w-sm bg-[#120f11] border border-[#c99b52]/40 rounded-xl p-6 text-center shadow-[0_24px_70px_rgba(0,0,0,0.9)]">
        <h2
          id="pause-title"
          className="font-display text-3xl font-bold tracking-[0.08em] text-[#f5ead9] mb-2"
        >
          ПАУЗА
        </h2>
        <p className="text-xs text-[#9c9186] mb-6">
          {isMultiplayer
            ? 'В сетевой партии стол продолжает ждать ходы игроков.'
            : 'Симуляция приостановлена. Лампа замерла в дыму.'}
        </p>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3 rounded-lg bg-[#a82920] hover:bg-[#be3026] border border-[#f2c97d]/55 text-white font-display text-base font-bold tracking-wider uppercase cursor-pointer"
          >
            Продолжить
          </button>
          {!isMultiplayer && (
            <button
              type="button"
              onClick={onRestart}
              className="w-full py-2.5 rounded-lg bg-[#1d181a] hover:bg-[#292225] border border-white/15 text-sm font-semibold text-[#ece4d8] cursor-pointer"
            >
              Начать заново
            </button>
          )}
          <button
            type="button"
            onClick={onExitLobby}
            className="w-full py-2.5 rounded-lg bg-[#141112] hover:bg-[#1f1a1c] border border-white/10 text-sm font-semibold text-[#b5aa9d] cursor-pointer"
          >
            Вернуться в лобби
          </button>
        </div>
      </div>
    </div>
  );
}

interface GameOverModalProps {
  victory: boolean;
  winnerName: string;
  stats: MatchStats;
  canRestart: boolean;
  onPlayAgain: () => void;
  onExitLobby: () => void;
}

export function GameOverModal({
  victory,
  winnerName,
  stats,
  canRestart,
  onPlayAgain,
  onExitLobby
}: GameOverModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#060507]/86"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
    >
      <div className="w-full max-w-md bg-[#120f11] border border-[#c99b52]/45 rounded-xl p-6 text-center shadow-[0_24px_80px_rgba(0,0,0,0.92)]">
        <div className="text-xs font-semibold tracking-[0.14em] uppercase text-[#c99b52] mb-1">
          {victory ? 'Последний за столом' : 'Конец партии'}
        </div>
        <h2
          id="gameover-title"
          className={`font-display text-4xl font-bold tracking-[0.08em] mb-2 ${
            victory ? 'text-[#f2c97d]' : 'text-[#ef5350]'
          }`}
        >
          {victory ? 'ВЫ ВЫЖИЛИ' : 'ВЫ ВЫБЫЛИ'}
        </h2>
        <p className="text-sm text-[#a69b8f] mb-6">
          {victory
            ? 'Все соперники повержены. Вы забираете банк и уходите в ночной туман.'
            : `Победитель за столом: ${winnerName}. Лампа продолжает качаться над пустым стулом.`}
        </p>

        <div className="grid grid-cols-2 gap-2.5 mb-6">
          <div className="p-3 rounded-lg bg-[#1a1517] border border-white/8">
            <div className="font-mono-num text-2xl font-bold text-[#f2c97d]">{stats.rounds}</div>
            <div className="text-[11px] uppercase tracking-wider text-[#9c9186]">Раундов</div>
          </div>
          <div className="p-3 rounded-lg bg-[#1a1517] border border-white/8">
            <div className="font-mono-num text-2xl font-bold text-[#f2c97d]">{stats.shots}</div>
            <div className="text-[11px] uppercase tracking-wider text-[#9c9186]">Спусков курка</div>
          </div>
          <div className="p-3 rounded-lg bg-[#1a1517] border border-white/8">
            <div className="font-mono-num text-2xl font-bold text-[#f2c97d]">{stats.itemsUsed}</div>
            <div className="text-[11px] uppercase tracking-wider text-[#9c9186]">Предметов</div>
          </div>
          <div className="p-3 rounded-lg bg-[#1a1517] border border-white/8">
            <div className="font-mono-num text-2xl font-bold text-[#f2c97d]">{stats.vodkaDrunk}</div>
            <div className="text-[11px] uppercase tracking-wider text-[#9c9186]">Рюмок водки</div>
          </div>
        </div>

        <div className="flex gap-2.5">
          {canRestart && (
            <button
              type="button"
              data-start="true"
              onClick={onPlayAgain}
              className="flex-1 py-3 px-4 rounded-lg bg-[#a82920] hover:bg-[#be3026] border border-[#f2c97d]/60 text-white font-display text-lg font-bold tracking-wider uppercase cursor-pointer"
            >
              Сыграть ещё
            </button>
          )}
          <button
            type="button"
            onClick={onExitLobby}
            className={`${
              canRestart ? 'px-5' : 'flex-1'
            } py-3 rounded-lg bg-[#1d181a] hover:bg-[#2a2325] border border-white/15 text-sm font-semibold text-[#ece4d8] cursor-pointer whitespace-nowrap`}
          >
            В лобби
          </button>
        </div>
      </div>
    </div>
  );
}
