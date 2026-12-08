import type { AvatarStyle, ItemType } from './types.ts';

export interface CharacterProfile {
  id: string;
  name: string;
  shortName: string;
  trait: string;
  avatar: AvatarStyle;
  coatColor: string;
  shirtColor: string;
  skinColor: string;
  hairColor: string;
  riskTolerance: number;
  spinChance: number;
  quotes: {
    turn: string[];
    selfBlank: string[];
    shootOther: string[];
    hit: string[];
    heavyHit: string[];
    dead: string[];
    playerSelfBlank: string[];
    playerDrunk: string[];
    playerSmoke: string[];
    relieved: string[];
    cuffed: string[];
    cuffSkip: string[];
    sawed: string[];
    stolen: string[];
  };
}

export const CHARACTER_PROFILES: CharacterProfile[] = [
  {
    id: 'boris',
    name: 'Борис «Шрам»',
    shortName: 'Борис',
    trait: 'Ветеран. Берёт ножовку и рискует.',
    avatar: 'scar',
    coatColor: '#261c19',
    shirtColor: '#403430',
    skinColor: '#c99a7b',
    hairColor: '#261f1c',
    riskTolerance: 0.32,
    spinChance: 0.24,
    quotes: {
      turn: ['Моя очередь. Тихо.', 'Посмотрим, кто моргнёт первым.', 'Давай сюда железяку.'],
      selfBlank: ['Хех... Сталь меня любит.', 'Пусто. Хожу ещё раз.', 'Не сегодня, старуха.'],
      shootOther: ['Ничего личного.', 'Слишком спокойно сидишь.', 'Проверим твою шкуру!'],
      hit: ['Кх!.. Царапина...', 'Аргх! Кровь пошла... Живучий я!', 'Ещё держусь, гад...'],
      heavyHit: ['ТВОЮ МАТЬ! Двойной заряд!..', 'Кх-ха!.. Еле на стуле сижу...'],
      dead: ['Ну вот и всё... темнеет...'],
      playerSelfBlank: ['Смело. Уважаю.', 'Нервы железные, а?'],
      playerDrunk: ['Да он еле сидит!', 'Ещё рюмку — и под стол свалится.', 'Глаза уже в кучу!'],
      playerSmoke: ['Крепкий табак. Дыши, пока можешь.'],
      relieved: ['Фух... пронесло.', 'Криво целишься!'],
      cuffed: ['Эй! Сними железо, крыса!', 'Наручники?! Грязно играешь!'],
      cuffSkip: ['Гррх!.. Цепи держат... пропускаю ход.'],
      sawed: ['Спилим лишнее... Будет больно!'],
      stolen: ['Убери лапы от моих вещей!']
    }
  },
  {
    id: 'viktor',
    name: 'Виктор «Туз»',
    shortName: 'Виктор',
    trait: 'Шулер. Крутит барабан и крадёт вещи.',
    avatar: 'fedora',
    coatColor: '#1e232e',
    shirtColor: '#8d7a66',
    skinColor: '#d7ab8b',
    hairColor: '#1a181c',
    riskTolerance: 0.27,
    spinChance: 0.5,
    quotes: {
      turn: ['Покрутим судьбу!', 'Ставки растут, господа.', 'Эх, люблю этот звон!'],
      selfBlank: ['Туз в рукаве! Хожу снова.', 'Чисто! Фортуна моя.', 'Щёлк — и снова мой ход!'],
      shootOther: ['Улыбнись в дуло!', 'Кому сегодня не повезёт?', 'Ставлю на тебя!'],
      hit: ['Ай! Мой пиджак в крови!..', 'Чёрт, фингал будет!', 'Это было очень грубо...'],
      heavyHit: ['АГХ!! Чуть голову не снесло!', 'Слишком крупная ставка!..'],
      dead: ['Плохая раздача... пас...'],
      playerSelfBlank: ['Ого! Вот это кураж!', 'Браво, маэстро!'],
      playerDrunk: ['У тебя уже две головы двоятся?', 'Наливай ещё, мне легче выиграть!'],
      playerSmoke: ['Кольцо дыма пустишь?'],
      relieved: ['Мимо кассы, дружок!', 'Холостой! Ха!'],
      cuffed: ['Наручники?! Да я ж не при делах!', 'Побереги запястья, эй!'],
      cuffSkip: ['Чёртовы браслеты... ждите!'],
      sawed: ['Двойной калибр, господа!'],
      stolen: ['Эй, это мой козырь был!']
    }
  },
  {
    id: 'sergey',
    name: 'Сергей «Дым»',
    shortName: 'Сергей',
    trait: 'Нервный. Лечится и бьёт в других.',
    avatar: 'cap',
    coatColor: '#222823',
    shirtColor: '#454c46',
    skinColor: '#cfa587',
    hairColor: '#3a2f27',
    riskTolerance: 0.17,
    spinChance: 0.38,
    quotes: {
      turn: ['Ч-чёрт, опять я...', 'Только бы пусто, только бы пусто...', 'Руки дрожат...'],
      selfBlank: ['Фух!! Сердце встало!', 'Живой! Я живой!', 'Боже, пронесло...'],
      shootOther: ['Не в себя же стрелять!', 'Прости, брат, жить хочу!', 'Пусть тебе достанется!'],
      hit: ['Ааа! Кровь! Задело!', 'Больно, твою мать!', 'Очки треснули!..'],
      heavyHit: ['НЕЕЕТ! Я сейчас отключусь!..', 'АААГХ! Зачем ножовку взял?!'],
      dead: ['Я же говорил... не надо было садиться...'],
      playerSelfBlank: ['Ты вообще псих?!', 'Как ты не боишься?!'],
      playerDrunk: ['Он пьяный с пушкой, держите меня!', 'Хватит хлестать водку!'],
      playerSmoke: ['Оставь мне одну, если выживу...'],
      relieved: ['Уф! Чуть не помер!', 'Пусто! Слава небу!'],
      cuffed: ['Не приковывай меня, прошу!', 'Я ж даже не рыпался!'],
      cuffSkip: ['Не могу пошевелиться... грёбаные наручники!'],
      sawed: ['Если выстрелит — мало не покажется...'],
      stolen: ['Эй! Мне это самому нужно было!']
    }
  },
  {
    id: 'anton',
    name: 'Антон «Тихий»',
    shortName: 'Антон',
    trait: 'Расчётлив. Лупа, инвертор, точность.',
    avatar: 'trench',
    coatColor: '#18191f',
    shirtColor: '#2b2d36',
    skinColor: '#c6a288',
    hairColor: '#131418',
    riskTolerance: 0.24,
    spinChance: 0.22,
    quotes: {
      turn: ['Посчитаем шансы.', 'Хладнокровие — ключ.', '...'],
      selfBlank: ['Ожидаемо.', 'Вероятность была на моей стороне.', 'Продолжаем.'],
      shootOther: ['Логичная цель.', 'Ничего личного. Математика.', 'Твоя очередь.'],
      hit: ['...Неприятно.', 'Просчёт. Учту.', 'Кровь — лишь жидкость.'],
      heavyHit: ['...Критическое попадание.', 'Недооценил урон.'],
      dead: ['...Тишина.'],
      playerSelfBlank: ['Интересный ход.', 'Смело, но рискованно.'],
      playerDrunk: ['Алкоголь снижает моторику. Глупо.', 'Стол не движется. Это ты плывёшь.'],
      playerSmoke: ['Никотин сужает сосуды.'],
      relieved: ['Предсказуемо.', 'Пустая камора.'],
      cuffed: ['Тактический ход. Принято.', '...Защёлкнул.'],
      cuffSkip: ['...Жду снятия цепей.'],
      sawed: ['Удвоение летального исхода.'],
      stolen: ['Кража актива. Учту.']
    }
  }
];

export interface ItemMeta {
  type: ItemType;
  name: string;
  shortName: string;
  description: string;
  needsTarget: boolean;
  accent: string;
}

export const ITEMS_META: Record<ItemType, ItemMeta> = {
  handcuffs: {
    type: 'handcuffs',
    name: 'Наручники',
    shortName: 'Пропуск хода',
    description: 'Приковать соперника к столу — он пропустит следующий ход',
    needsTarget: true,
    accent: '#94a3b8'
  },
  magnifier: {
    type: 'magnifier',
    name: 'Лупа',
    shortName: 'Узнать патрон',
    description: 'Заглянуть в текущую камору (видно только вам)',
    needsTarget: false,
    accent: '#eab308'
  },
  beer: {
    type: 'beer',
    name: 'Пиво',
    shortName: 'Сброс каморы',
    description: 'Выпить и сбросить текущую камору на стол',
    needsTarget: false,
    accent: '#d97706'
  },
  hacksaw: {
    type: 'hacksaw',
    name: 'Ножовка',
    shortName: 'Урон ×2',
    description: 'Усилить ствол: следующий боевой выстрел нанесёт 2 урона',
    needsTarget: false,
    accent: '#dc2626'
  },
  cigarette: {
    type: 'cigarette',
    name: 'Сигареты',
    shortName: '+1 HP',
    description: 'Глубокая затяжка: восстанавливает +1 HP и снимает дрожь',
    needsTarget: false,
    accent: '#ea580c'
  },
  inverter: {
    type: 'inverter',
    name: 'Инвертор',
    shortName: 'Смена каморы',
    description: 'Меняет текущую камору на противоположную (боевой ↔ холостой)',
    needsTarget: false,
    accent: '#38bdf8'
  },
  adrenaline: {
    type: 'adrenaline',
    name: 'Адреналин',
    shortName: 'Украсть вещь',
    description: 'Украсть случайный предмет у выбранного соперника',
    needsTarget: true,
    accent: '#22c55e'
  }
};

export const ALL_ITEM_TYPES: ItemType[] = [
  'handcuffs',
  'magnifier',
  'beer',
  'hacksaw',
  'cigarette',
  'inverter',
  'adrenaline'
];

export const VODKA_TOASTS = [
  'Храбрость +0%, вертолёты +40%.',
  'Удача не выросла, зато стол поплыл...',
  '+100% к уверенности, −80% к координации.',
  '«Удача 40°» пошла! Глаза уже двоятся.',
  'Кажется, за столом стало вдвое больше соперников...'
];

export const QUICK_CHAT_PHRASES = [
  'Крути барабан!',
  'Не дрожи, жми!',
  'Оставь наручники себе...',
  'Щас будет больно!',
  'За удачу! 40°',
  'Повезло, чертяка...'
];
