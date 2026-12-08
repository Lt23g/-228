import { useState } from 'react';
import { CHARACTER_PROFILES } from '../shared/profiles';
import type { AvatarStyle, RoomState, RoomSummary } from '../shared/types';

interface TitleLobbyProps {
  // Singleplayer settings
  botCount: number;
  setBotCount: (n: number) => void;
  maxHp: number;
  setMaxHp: (n: number) => void;
  itemsEnabled: boolean;
  setItemsEnabled: (v: boolean) => void;
  onStartSingle: () => void;

  // Multiplayer state & actions
  mpConnected: boolean;
  mpClientId: string | null;
  mpRoom: RoomState | null;
  mpRoomsList: RoomSummary[];
  mpError: string | null;
  onConnectMp: () => void;
  onRefreshRooms: () => void;
  onCreateRoom: (opts: {
    playerName: string;
    avatar: AvatarStyle;
    maxPlayers: number;
    maxHp: number;
    fillWithBots: boolean;
    itemsEnabled: boolean;
  }) => void;
  onJoinRoom: (code: string, playerName: string, avatar: AvatarStyle) => void;
  onLeaveRoom: () => void;
  onStartMpMatch: () => void;
  initialRoomCode?: string;
}

export function TitleLobby({
  botCount,
  setBotCount,
  maxHp,
  setMaxHp,
  itemsEnabled,
  setItemsEnabled,
  onStartSingle,
  mpConnected,
  mpClientId,
  mpRoom,
  mpRoomsList,
  mpError,
  onConnectMp,
  onRefreshRooms,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onStartMpMatch,
  initialRoomCode
}: TitleLobbyProps) {
  const [tab, setTab] = useState<'single' | 'multi'>(initialRoomCode ? 'multi' : 'single');
  const [nickname, setNickname] = useState('Игрок');
  const [avatar, setAvatar] = useState<AvatarStyle>('scar');
  const [roomCodeInput, setRoomCodeInput] = useState(initialRoomCode ?? '');
  const [mpMaxPlayers, setMpMaxPlayers] = useState(4);
  const [mpFillBots, setMpFillBots] = useState(true);
  const [copiedCode, setCopiedCode] = useState(false);

  const handleSwitchTab = (next: 'single' | 'multi') => {
    setTab(next);
    if (next === 'multi') {
      onConnectMp();
      onRefreshRooms();
    }
  };

  const handleCopyInvite = () => {
    if (!mpRoom) return;
    const url = `${window.location.origin}${window.location.pathname}?room=${mpRoom.code}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const isHost = mpRoom !== null && mpRoom.hostId === mpClientId;

  return (
    <div className="fixed inset-0 z-40 flex flex-col items-center justify-between p-4 sm:p-6 overflow-y-auto bg-[#070608]/78">
      {/* Top spacer */}
      <div className="w-full max-w-[820px] my-auto flex flex-col items-center">
        {/* Bespoke inline SVG Title Lockup & Revolver Cylinder Emblem */}
        <div className="flex flex-col items-center text-center mb-5">
          <svg
            viewBox="0 0 88 88"
            className="w-16 h-16 sm:w-20 sm:h-20 mb-2 drop-shadow-[0_6px_18px_rgba(180,35,28,0.45)]"
            aria-hidden="true"
          >
            <circle cx="44" cy="44" r="39" fill="#120f10" stroke="#c99b52" strokeWidth="2.4" />
            <circle cx="44" cy="44" r="32" fill="#23272e" stroke="#0b0c0f" strokeWidth="2" />
            {[0, 1, 2, 3, 4, 5].map(i => {
              const ang = -Math.PI / 2 + (i * Math.PI * 2) / 6;
              const cx = 44 + Math.cos(ang) * 18.5;
              const cy = 44 + Math.sin(ang) * 18.5;
              const isLive = i === 0;
              return (
                <g key={i}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r="6.6"
                    fill={isLive ? '#c99335' : '#0b0c0f'}
                    stroke={isLive ? '#f87171' : '#525864'}
                    strokeWidth="1.6"
                  />
                  {isLive && <circle cx={cx} cy={cy} r="2.7" fill="#8f4222" />}
                </g>
              );
            })}
            <circle cx="44" cy="44" r="6" fill="#16181d" stroke="#9aa3b0" strokeWidth="1.8" />
          </svg>

          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-[0.09em] text-[#f5ead9] leading-none [text-wrap:balance]">
            РУССКАЯ РУЛЕТКА
          </h1>
          <p className="mt-2 text-sm text-[#a69b8f]">
            Подпольный стол · 6 камор · наручники, предметы и сетевой режим
          </p>
        </div>

        {/* Main Noir Panel (solid dark obsidian, zero backdrop-blur, single elevation) */}
        <div className="w-full max-w-[780px] bg-[#120f11]/95 border border-[#c99b52]/35 rounded-xl p-4 sm:p-6 shadow-[0_24px_70px_rgba(0,0,0,0.88)]">
          {/* Mode Switcher */}
          <div className="flex items-center justify-between gap-3 pb-4 mb-5 border-b border-white/10 flex-wrap">
            <div className="inline-flex bg-[#09080a] p-1 rounded-lg border border-white/10" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'single'}
                onClick={() => handleSwitchTab('single')}
                className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === 'single'
                    ? 'bg-[#99251e] text-[#fff6ed]'
                    : 'text-[#a69b8f] hover:text-[#f2e8da]'
                }`}
              >
                Одиночная игра
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'multi'}
                onClick={() => handleSwitchTab('multi')}
                className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === 'multi'
                    ? 'bg-[#99251e] text-[#fff6ed]'
                    : 'text-[#a69b8f] hover:text-[#f2e8da]'
                }`}
              >
                По сети (Онлайн)
              </button>
            </div>

            {tab === 'multi' && (
              <div className="text-xs font-mono-num text-[#b5aa9d]">
                {mpConnected ? 'Сервер подключён' : 'Подключение к серверу...'}
              </div>
            )}
          </div>

          {tab === 'single' ? (
            <div>
              {/* Singleplayer configuration row */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
                <div>
                  <div className="text-xs font-semibold text-[#c99b52] mb-2">
                    Соперники за столом
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map(n => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setBotCount(n)}
                        className={`py-2 rounded-lg border font-display text-base font-semibold transition-colors cursor-pointer ${
                          botCount === n
                            ? 'bg-[#9e2720] border-[#f28b82] text-white'
                            : 'bg-[#1a1618] border-white/12 text-[#d6ccc0] hover:border-[#c99b52]/60'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold text-[#c99b52] mb-2">
                    Живучесть (HP)
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[2, 3, 4, 5].map(hp => (
                      <button
                        key={hp}
                        type="button"
                        onClick={() => setMaxHp(hp)}
                        className={`py-2 rounded-lg border font-display text-base font-semibold transition-colors cursor-pointer ${
                          maxHp === hp
                            ? 'bg-[#9e2720] border-[#f28b82] text-white'
                            : 'bg-[#1a1618] border-white/12 text-[#d6ccc0] hover:border-[#c99b52]/60'
                        }`}
                      >
                        {hp}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold text-[#c99b52] mb-2">
                    Тактические предметы
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setItemsEnabled(true)}
                      className={`py-2 rounded-lg border text-sm font-semibold transition-colors cursor-pointer ${
                        itemsEnabled
                          ? 'bg-[#2a382c] border-[#6ee7b7]/60 text-[#e7fff5]'
                          : 'bg-[#1a1618] border-white/12 text-[#a69b8f]'
                      }`}
                    >
                      Вкл (7 шт.)
                    </button>
                    <button
                      type="button"
                      onClick={() => setItemsEnabled(false)}
                      className={`py-2 rounded-lg border text-sm font-semibold transition-colors cursor-pointer ${
                        !itemsEnabled
                          ? 'bg-[#332722] border-[#c99b52]/70 text-[#f5ead9]'
                          : 'bg-[#1a1618] border-white/12 text-[#a69b8f]'
                      }`}
                    >
                      Классика
                    </button>
                  </div>
                </div>
              </div>

              {/* Character Roster Preview */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
                {CHARACTER_PROFILES.map((p, idx) => {
                  const active = idx < botCount;
                  return (
                    <div
                      key={p.id}
                      className={`rounded-lg p-3 border transition-opacity ${
                        active
                          ? 'bg-[#1b1617] border-[#c99b52]/45 opacity-100'
                          : 'bg-[#110e0f] border-white/5 opacity-35'
                      }`}
                    >
                      <div className="font-display text-sm font-semibold text-[#f3e6d4] truncate">
                        {p.name}
                      </div>
                      <p className="mt-1 text-xs text-[#9c9186] leading-snug line-clamp-2">
                        {p.trait}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Compact Tactical Summary Line */}
              <div className="text-xs text-[#b5aa9d] leading-relaxed mb-5 pb-4 border-b border-white/8">
                Холостой выстрел <strong className="text-[#f3e6d4]">в себя</strong> даёт дополнительный ход. В арсенале:{' '}
                <span className="text-[#e6dccd]">Наручники, Лупа, Пиво (сброс), Ножовка (урон ×2), Сигареты (+1 HP), Инвертор и Адреналин</span>
                {' '}— плюс бутылка водки «Удача 40°» на столе.
              </div>

              <button
                type="button"
                data-start="true"
                onClick={onStartSingle}
                className="w-full py-3.5 px-6 rounded-lg bg-[#a82920] hover:bg-[#be3026] active:translate-y-px border border-[#f2c97d]/60 text-[#fff8f0] font-display text-xl font-bold tracking-[0.1em] uppercase transition-colors cursor-pointer"
              >
                Сесть за стол
              </button>
            </div>
          ) : mpRoom ? (
            /* ==================== CONNECTED MULTIPLAYER ROOM ==================== */
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-white/10">
                <div>
                  <div className="text-xs text-[#a69b8f]">Код комнаты</div>
                  <div className="flex items-center gap-3 mt-0.5">
                    <span className="font-mono-num text-2xl font-bold tracking-[0.18em] text-[#f2c97d]">
                      {mpRoom.code}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyInvite}
                      className="px-3 py-1.5 text-xs font-semibold rounded-md bg-[#1f1a1b] hover:bg-[#2a2325] border border-[#c99b52]/40 text-[#f2e6d5] cursor-pointer whitespace-nowrap"
                    >
                      {copiedCode ? 'Ссылка скопирована' : 'Копировать ссылку'}
                    </button>
                  </div>
                </div>

                <div className="text-xs text-[#b5aa9d] font-mono-num">
                  Игроки: {mpRoom.players.length}/{mpRoom.maxPlayers} · {mpRoom.maxHp} HP ·{' '}
                  {mpRoom.itemsEnabled ? 'С предметами' : 'Классика'}
                </div>
              </div>

              {/* Players at the online table */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-5">
                {mpRoom.players.map(pl => (
                  <div
                    key={pl.id}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#1a1517] border border-[#c99b52]/30"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-[#f4eadc] truncate">
                        {pl.name} {pl.id === mpClientId ? '(Вы)' : ''}
                      </div>
                      <div className="text-xs text-[#9c9186]">
                        {pl.isHost ? 'Хост стола' : 'Готов к игре'}
                      </div>
                    </div>
                    <span className="text-xs font-mono-num text-[#c99b52] uppercase">
                      {CHARACTER_PROFILES.find(c => c.avatar === pl.avatar)?.shortName ?? pl.avatar}
                    </span>
                  </div>
                ))}

                {mpRoom.fillWithBots &&
                  Array.from({
                    length: Math.max(0, mpRoom.maxPlayers - mpRoom.players.length)
                  }).map((_, i) => (
                    <div
                      key={`bot_slot_${i}`}
                      className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#141112] border border-white/8 text-[#8f8479]"
                    >
                      <span className="text-sm">Свободное место (добавится ИИ-бот)</span>
                      <span className="text-xs font-mono-num">БОТ</span>
                    </div>
                  ))}
              </div>

              {mpError && (
                <div className="mb-4 px-3.5 py-2.5 rounded-lg bg-[#3b1210] border border-[#e8483c]/60 text-xs text-[#ffd5d1]">
                  {mpError}
                </div>
              )}

              <div className="flex items-center gap-3">
                {isHost ? (
                  <button
                    type="button"
                    data-start="true"
                    onClick={onStartMpMatch}
                    className="flex-1 py-3 px-5 rounded-lg bg-[#a82920] hover:bg-[#be3026] border border-[#f2c97d]/60 text-white font-display text-lg font-bold tracking-[0.08em] uppercase cursor-pointer"
                  >
                    Начать сетевую партию
                  </button>
                ) : (
                  <div className="flex-1 py-3 px-4 rounded-lg bg-[#1a1617] border border-white/10 text-center text-sm text-[#cfc5ba]">
                    Ожидание запуска от хоста...
                  </div>
                )}

                <button
                  type="button"
                  onClick={onLeaveRoom}
                  className="px-4 py-3 rounded-lg bg-[#1d191a] hover:bg-[#2a2325] border border-white/15 text-sm font-semibold text-[#e6dccd] cursor-pointer whitespace-nowrap"
                >
                  Выйти
                </button>
              </div>
            </div>
          ) : (
            /* ==================== MULTIPLAYER CREATE / JOIN ==================== */
            <div>
              {/* Player Profile Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
                <div>
                  <label htmlFor="mp-nickname" className="block text-xs font-semibold text-[#c99b52] mb-1.5">
                    Ваше имя за столом
                  </label>
                  <input
                    id="mp-nickname"
                    type="text"
                    maxLength={18}
                    value={nickname}
                    onChange={e => setNickname(e.target.value)}
                    placeholder="Введите имя..."
                    className="w-full px-3.5 py-2 rounded-lg bg-[#0b090a] border border-white/15 focus:border-[#c99b52] focus:outline-none text-sm text-[#f4eadc]"
                  />
                </div>

                <div>
                  <div className="text-xs font-semibold text-[#c99b52] mb-1.5">Образ игрока</div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {CHARACTER_PROFILES.map(c => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setAvatar(c.avatar)}
                        className={`py-2 px-1 rounded-lg border text-xs font-semibold transition-colors cursor-pointer truncate ${
                          avatar === c.avatar
                            ? 'bg-[#9e2720] border-[#f28b82] text-white'
                            : 'bg-[#191517] border-white/12 text-[#cfc5ba] hover:border-[#c99b52]/50'
                        }`}
                      >
                        {c.shortName}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {mpError && (
                <div className="mb-4 px-3.5 py-2.5 rounded-lg bg-[#3b1210] border border-[#e8483c]/60 text-xs text-[#ffd5d1]">
                  {mpError}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Create Room Panel */}
                <div className="p-4 rounded-lg bg-[#171315] border border-white/10">
                  <h2 className="font-display text-lg font-semibold text-[#f4eadc] mb-3">
                    Создать стол
                  </h2>
                  <div className="flex items-center justify-between text-xs text-[#cfc5ba] mb-2.5">
                    <span>Мест за столом:</span>
                    <div className="flex gap-1.5">
                      {[2, 3, 4].map(n => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setMpMaxPlayers(n)}
                          className={`w-8 py-1 rounded border font-mono-num font-bold cursor-pointer ${
                            mpMaxPlayers === n
                              ? 'bg-[#9e2720] border-[#f28b82] text-white'
                              : 'bg-[#0e0c0d] border-white/15 text-[#b5aa9d]'
                          }`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs text-[#cfc5ba] mb-4 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={mpFillBots}
                      onChange={e => setMpFillBots(e.target.checked)}
                      className="accent-[#c2352b]"
                    />
                    Заполнить свободные места ботами при старте
                  </label>

                  <button
                    type="button"
                    disabled={!mpConnected}
                    onClick={() =>
                      onCreateRoom({
                        playerName: nickname,
                        avatar,
                        maxPlayers: mpMaxPlayers,
                        maxHp,
                        fillWithBots: mpFillBots,
                        itemsEnabled
                      })
                    }
                    className="w-full py-2.5 px-4 rounded-lg bg-[#a82920] hover:bg-[#be3026] disabled:opacity-45 border border-[#f2c97d]/50 text-white font-display text-base font-semibold tracking-wider uppercase cursor-pointer"
                  >
                    Создать комнату
                  </button>
                </div>

                {/* Join Room Panel */}
                <div className="p-4 rounded-lg bg-[#171315] border border-white/10 flex flex-col justify-between">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#f4eadc] mb-3">
                      Войти по коду
                    </h2>
                    <div className="flex gap-2 mb-3">
                      <input
                        type="text"
                        aria-label="Код комнаты"
                        maxLength={6}
                        value={roomCodeInput}
                        onChange={e => setRoomCodeInput(e.target.value.toUpperCase())}
                        placeholder="НАПР. R7X2"
                        className="flex-1 px-3 py-2 rounded-lg bg-[#0b090a] border border-white/15 focus:border-[#c99b52] focus:outline-none font-mono-num text-sm uppercase tracking-widest text-[#f2c97d]"
                      />
                      <button
                        type="button"
                        disabled={!mpConnected || roomCodeInput.trim().length < 3}
                        onClick={() => onJoinRoom(roomCodeInput, nickname, avatar)}
                        className="px-4 py-2 rounded-lg bg-[#2b241d] hover:bg-[#3a3026] disabled:opacity-45 border border-[#c99b52]/50 text-sm font-semibold text-[#f5ead9] cursor-pointer whitespace-nowrap"
                      >
                        Войти
                      </button>
                    </div>
                  </div>

                  {/* Active public rooms list */}
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#9c9186] mb-1.5">
                      <span>Открытые столы</span>
                      <button
                        type="button"
                        onClick={onRefreshRooms}
                        className="text-[#c99b52] hover:underline cursor-pointer"
                      >
                        Обновить
                      </button>
                    </div>
                    {mpRoomsList.length === 0 ? (
                      <div className="text-xs text-[#7c7268] py-2">
                        Пока нет открытых столов — создайте свой.
                      </div>
                    ) : (
                      <div className="space-y-1.5 max-h-24 overflow-y-auto pr-1">
                        {mpRoomsList.map(r => (
                          <button
                            key={r.code}
                            type="button"
                            disabled={r.inProgress || r.playerCount >= r.maxPlayers}
                            onClick={() => onJoinRoom(r.code, nickname, avatar)}
                            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded bg-[#0e0c0d] hover:bg-[#221c1d] disabled:opacity-45 border border-white/10 text-xs cursor-pointer"
                          >
                            <span className="font-mono-num text-[#f2c97d] font-bold">{r.code}</span>
                            <span className="text-[#d6ccc0] truncate mx-2">{r.hostName}</span>
                            <span className="font-mono-num text-[#9c9186]">
                              {r.playerCount}/{r.maxPlayers}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Single flat borderless control hint in bottom safe margin */}
      <div className="mt-4 text-xs text-[#8f857b] text-center">
        Enter Старт · 1 В себя · 2 В соперника · 3 Крутить · M Звук · Esc Пауза
      </div>
    </div>
  );
}
