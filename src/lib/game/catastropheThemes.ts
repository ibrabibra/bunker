export interface CatastropheTheme {
  badgeLabel: string;
  pageBgClass: string;
  headerBgClass: string;
  accentBorderClass: string;
  badgeClass: string;
}

const DEFAULT_THEME: CatastropheTheme = {
  badgeLabel: 'ЧРЕЗВЫЧАЙНАЯ СИТУАЦИЯ',
  pageBgClass: 'bg-[#f6f7f9]',
  headerBgClass: 'bg-white/95 border-slate-200',
  accentBorderClass: 'border-l-4 border-l-amber-500',
  badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
};

/**
 * Индивидуальный визуальный стиль для каждой из 16 катастроф.
 */
export const CATASTROPHE_THEMES: Record<string, CatastropheTheme> = {
  'nuclear-winter': {
    badgeLabel: 'РАДИАЦИЯ • -45°C',
    pageBgClass: 'bg-gradient-to-b from-slate-100 via-sky-50/40 to-slate-200/70',
    headerBgClass: 'bg-slate-50/95 border-sky-200/80',
    accentBorderClass: 'border-l-4 border-l-sky-500',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  'spore-pandemic': {
    badgeLabel: 'БИОУГРОЗА • СПОРЫ',
    pageBgClass: 'bg-gradient-to-b from-stone-100 via-lime-50/40 to-emerald-50/50',
    headerBgClass: 'bg-lime-50/40 border-lime-200/90',
    accentBorderClass: 'border-l-4 border-l-lime-600',
    badgeClass: 'bg-lime-100/80 text-lime-900 border-lime-300',
  },
  'solar-flare': {
    badgeLabel: 'СОЛНЕЧНЫЙ УДАР • УФ',
    pageBgClass: 'bg-gradient-to-b from-amber-50/70 via-orange-50/40 to-stone-100',
    headerBgClass: 'bg-amber-50/60 border-amber-200',
    accentBorderClass: 'border-l-4 border-l-orange-500',
    badgeClass: 'bg-orange-100 text-orange-900 border-orange-200',
  },
  'ai-uprising': {
    badgeLabel: 'КИБЕР-БЛОКАДА • ДРОНЫ',
    pageBgClass: 'bg-gradient-to-b from-zinc-100 via-indigo-50/30 to-slate-200/60',
    headerBgClass: 'bg-indigo-50/30 border-indigo-200/80',
    accentBorderClass: 'border-l-4 border-l-indigo-600',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  },
  supervolcano: {
    badgeLabel: 'ПЕПЕЛ • КИСЛОТНЫЙ ДОЖДЬ',
    pageBgClass: 'bg-gradient-to-b from-stone-200/70 via-orange-50/30 to-stone-100',
    headerBgClass: 'bg-stone-100/95 border-orange-200/80',
    accentBorderClass: 'border-l-4 border-l-red-600',
    badgeClass: 'bg-red-50 text-red-800 border-red-200',
  },
  'ocean-rise': {
    badgeLabel: 'ПОДВОДНЫЙ РЕЖИМ • -30М',
    pageBgClass: 'bg-gradient-to-b from-cyan-50/60 via-sky-50/50 to-slate-100',
    headerBgClass: 'bg-cyan-50/50 border-cyan-200',
    accentBorderClass: 'border-l-4 border-l-cyan-600',
    badgeClass: 'bg-cyan-100/70 text-cyan-900 border-cyan-200',
  },
  'asteroid-impact': {
    badgeLabel: 'СЕЙСМОУДАР • ПЫЛЬ',
    pageBgClass: 'bg-gradient-to-b from-neutral-200/60 via-amber-50/30 to-stone-100',
    headerBgClass: 'bg-stone-50/95 border-stone-300',
    accentBorderClass: 'border-l-4 border-l-amber-700',
    badgeClass: 'bg-stone-200/80 text-stone-800 border-stone-300',
  },
  'grey-goo': {
    badgeLabel: 'НАНОКОРРОЗИЯ • ПЕРИМЕТР',
    pageBgClass: 'bg-gradient-to-b from-slate-200/70 via-zinc-100 to-slate-100',
    headerBgClass: 'bg-slate-100/95 border-slate-300',
    accentBorderClass: 'border-l-4 border-l-slate-700',
    badgeClass: 'bg-slate-200 text-slate-800 border-slate-300',
  },
  'oxygen-drop': {
    badgeLabel: 'ДЕФИЦИТ О₂ • 11%',
    pageBgClass: 'bg-gradient-to-b from-teal-50/60 via-slate-50 to-emerald-50/40',
    headerBgClass: 'bg-teal-50/50 border-teal-200',
    accentBorderClass: 'border-l-4 border-l-teal-600',
    badgeClass: 'bg-teal-100/70 text-teal-900 border-teal-200',
  },
  'magnetic-flip': {
    badgeLabel: 'МАГНИТНЫЙ ХАОС • РАДИАЦИЯ',
    pageBgClass: 'bg-gradient-to-b from-violet-50/50 via-slate-100 to-purple-50/40',
    headerBgClass: 'bg-violet-50/40 border-violet-200',
    accentBorderClass: 'border-l-4 border-l-violet-600',
    badgeClass: 'bg-violet-100/70 text-violet-900 border-violet-200',
  },
  'zombie-rabies': {
    badgeLabel: 'КАРАНТИН • ВИРУС-X',
    pageBgClass: 'bg-gradient-to-b from-rose-50/60 via-stone-100 to-red-50/30',
    headerBgClass: 'bg-rose-50/50 border-rose-200',
    accentBorderClass: 'border-l-4 border-l-rose-600',
    badgeClass: 'bg-rose-100 text-rose-900 border-rose-200',
  },
  'eternal-drought': {
    badgeLabel: 'ЗАСУХА • +58°C',
    pageBgClass: 'bg-gradient-to-b from-orange-50/70 via-amber-50/50 to-yellow-50/40',
    headerBgClass: 'bg-orange-50/60 border-orange-200',
    accentBorderClass: 'border-l-4 border-l-amber-600',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
  },
  'alien-terraform': {
    badgeLabel: 'КСЕНОСФЕРА • АММИАК',
    pageBgClass: 'bg-gradient-to-b from-fuchsia-50/40 via-slate-100 to-emerald-50/40',
    headerBgClass: 'bg-fuchsia-50/30 border-fuchsia-200',
    accentBorderClass: 'border-l-4 border-l-fuchsia-600',
    badgeClass: 'bg-fuchsia-100/70 text-fuchsia-900 border-fuchsia-200',
  },
  'emp-collapse': {
    badgeLabel: 'БЛЭКАУТ • БЕЗ СВЯЗИ',
    pageBgClass: 'bg-gradient-to-b from-slate-200/60 via-neutral-100 to-amber-50/30',
    headerBgClass: 'bg-neutral-100/95 border-neutral-300',
    accentBorderClass: 'border-l-4 border-l-neutral-700',
    badgeClass: 'bg-neutral-200 text-neutral-800 border-neutral-300',
  },
  'deep-freeze': {
    badgeLabel: 'ЛЕДНИКОВЫЙ СДВИГ • ЛЁД 4М',
    pageBgClass: 'bg-gradient-to-b from-blue-50/70 via-cyan-50/40 to-slate-100',
    headerBgClass: 'bg-blue-50/50 border-blue-200',
    accentBorderClass: 'border-l-4 border-l-blue-600',
    badgeClass: 'bg-blue-100/70 text-blue-900 border-blue-200',
  },
  'prion-collapse': {
    badgeLabel: 'ПРИОННЫЙ МОР • СТЕРИЛЬНОСТЬ',
    pageBgClass: 'bg-gradient-to-b from-emerald-50/50 via-stone-100 to-slate-100',
    headerBgClass: 'bg-emerald-50/40 border-emerald-200',
    accentBorderClass: 'border-l-4 border-l-emerald-600',
    badgeClass: 'bg-emerald-100/70 text-emerald-900 border-emerald-200',
  },
};

export function getCatastropheTheme(catastropheId?: string): CatastropheTheme {
  if (!catastropheId) return DEFAULT_THEME;
  return CATASTROPHE_THEMES[catastropheId] ?? DEFAULT_THEME;
}
