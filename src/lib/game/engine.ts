import type { SupabaseClient } from '@supabase/supabase-js';
import { pickRandomThreat } from '@/data/gameData';
import type {
  FinalSummary,
  GameLogEntry,
  PlayerCards,
  PlayerRecord,
  RoomRecord,
  TraitKey,
} from '@/types/game';

export const DISCUSSION_DURATION_SEC = 120;
export const VOTING_DURATION_SEC = 45;

const ALL_TRAITS: TraitKey[] = [
  'profession',
  'health',
  'biology',
  'hobby',
  'luggage',
  'fact',
];

export const TRAIT_LABELS: Record<TraitKey, string> = {
  profession: 'Профессия',
  health: 'Здоровье',
  biology: 'Биология',
  hobby: 'Хобби',
  luggage: 'Багаж',
  fact: 'Доп. факт',
};

export function createLogEntry(
  round: number,
  message: string,
  type: GameLogEntry['type'] = 'system',
  votes?: GameLogEntry['votes']
): GameLogEntry {
  return {
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    round,
    message,
    type,
    ...(votes ? { votes } : {}),
  };
}

/**
 * Вычисляет итоговый вердикт выживания группы в бункере на основе их карт.
 */
export function evaluateFinalSurvival(
  room: RoomRecord,
  survivors: PlayerRecord[]
): FinalSummary {
  let score = 50;
  const details: string[] = [];

  const usefulProfessions = [
    'хирург',
    'врач',
    'инженер',
    'агроном',
    'механик',
    'вирусолог',
    'электрик',
    'повар',
    'биолог',
    'фармацевт',
    'физик',
    'спасатель',
    'строитель',
    'неонатолог',
  ];

  let medicalOrTechCount = 0;
  let healthyCount = 0;
  let severeIllnessCount = 0;

  for (const p of survivors) {
    const cards = p.cards as PlayerCards;
    const prof = (cards.profession?.value ?? '').toLowerCase();
    const health = (cards.health?.value ?? '').toLowerCase();
    const luggage = (cards.luggage?.value ?? '').toLowerCase();

    if (usefulProfessions.some((kw) => prof.includes(kw))) {
      medicalOrTechCount += 1;
      score += 12;
    }

    if (
      health.includes('идеально здоров') ||
      health.includes('высокий иммунитет') ||
      health.includes('острое зрение')
    ) {
      healthyCount += 1;
      score += 8;
    }

    if (
      health.includes('диабет') ||
      health.includes('эпилепсия') ||
      health.includes('шизофрения') ||
      health.includes('аритмия')
    ) {
      severeIllnessCount += 1;
      score -= 8;
    }

    if (
      luggage.includes('аптечк') ||
      luggage.includes('инструмент') ||
      luggage.includes('семян') ||
      luggage.includes('фильтр')
    ) {
      score += 7;
    }
  }

  if (medicalOrTechCount > 0) {
    details.push(
      `В команде ${medicalOrTechCount} критически важных специалистов для поддержания систем бункера и здоровья.`
    );
  } else {
    score -= 18;
    details.push(
      'Недостаток профильных технических и медицинских специалистов осложнил выживание.'
    );
  }

  if (healthyCount > 0) {
    details.push(
      `${healthyCount} чел. обладают крепким здоровьем и высоким иммунитетом.`
    );
  }

  if (severeIllnessCount > 0) {
    details.push(
      `Хронические заболевания у ${severeIllnessCount} выживших потребовали дополнительных ресурсов медотсека.`
    );
  }

  if (room.catastrophe) {
    details.push(
      `Группа адаптировалась к катастрофе «${room.catastrophe.title}», опираясь на особенности убежища.`
    );

    const activeThreats = room.catastrophe.threats ?? [];
    if (activeThreats.length > 0) {
      const penalty = activeThreats.length * 5;
      score -= penalty;
      details.push(
        `За время изоляции бункер столкнулся с угрозами (${activeThreats.length}): ${activeThreats
          .map((t) => `«${t.title}»`)
          .join(', ')}.`
      );
    }
  }

  const clampedScore = Math.max(5, Math.min(99, score));
  const survived = clampedScore >= 55;

  return {
    survived,
    score: clampedScore,
    headline: survived
      ? 'Бункер выстоял! Группа успешно пережила катастрофу.'
      : 'Бункер не выдержал. Выжившим не хватило ресурсов и навыков.',
    details,
  };
}

/**
 * Продвигает очередь вскрытия карт (включая автоматические ходы ботов)
 * или переводит комнату в фазу `discussion` (120 сек), если все живые игроки открыли карту.
 */
export async function advanceRevealTurnOrPhase(
  admin: SupabaseClient,
  room: RoomRecord,
  players: PlayerRecord[]
): Promise<void> {
  const playerMap = new Map(players.map((p) => [p.id, p]));
  let logs = [...(room.game_log ?? [])];

  // Проходим по reveal_order, чтобы найти следующего живого игрока без открытой карты
  for (const playerId of room.reveal_order) {
    const candidate = playerMap.get(playerId);
    if (!candidate || !candidate.is_alive || candidate.has_revealed_this_round) {
      continue;
    }

    // Проверяем, остались ли вообще закрытые карты у игрока
    const cards = { ...(candidate.cards as PlayerCards) };
    const closedTraits = ALL_TRAITS.filter(
      (k) => cards[k] && !cards[k].isRevealed
    );

    if (closedTraits.length === 0) {
      await admin
        .from('players')
        .update({ has_revealed_this_round: true })
        .eq('id', candidate.id);
      candidate.has_revealed_this_round = true;
      continue;
    }

    if (candidate.is_bot) {
      // Бот вскрывает карту автоматически
      let traitToReveal: TraitKey = 'profession';

      if (room.round > 1 || cards.profession?.isRevealed) {
        traitToReveal =
          closedTraits[Math.floor(Math.random() * closedTraits.length)];
      }

      if (cards[traitToReveal]) {
        cards[traitToReveal] = {
          ...cards[traitToReveal],
          isRevealed: true,
        };
      }

      await admin
        .from('players')
        .update({
          cards,
          has_revealed_this_round: true,
        })
        .eq('id', candidate.id);

      candidate.cards = cards;
      candidate.has_revealed_this_round = true;

      logs.push(
        createLogEntry(
          room.round,
          `${candidate.name} (бот) открыл карту «${TRAIT_LABELS[traitToReveal]}»: ${cards[traitToReveal]?.value}`,
          'reveal'
        )
      );
      continue;
    }

    // Очередь дошла до живого реального игрока
    await admin
      .from('rooms')
      .update({
        current_turn_player_id: candidate.id,
        game_log: logs,
      })
      .eq('id', room.id);
    return;
  }

  // Все живые игроки вскрыли карты в этом раунде -> переходим к дебатам (120 сек)
  const endsAt = new Date(
    Date.now() + DISCUSSION_DURATION_SEC * 1000
  ).toISOString();

  logs.push(
    createLogEntry(
      room.round,
      `Все игроки открыли характеристики. Начинаются общие дебаты (${DISCUSSION_DURATION_SEC} сек).`,
      'system'
    )
  );

  await admin
    .from('rooms')
    .update({
      status: 'discussion',
      current_turn_player_id: null,
      phase_ends_at: endsAt,
      game_log: logs,
    })
    .eq('id', room.id);
}

/**
 * Автоматически проставляет голоса живых ботов, если они ещё не проголосовали.
 */
export async function processBotsVoting(
  admin: SupabaseClient,
  players: PlayerRecord[]
): Promise<PlayerRecord[]> {
  const alivePlayers = players.filter((p) => p.is_alive);
  if (alivePlayers.length <= 1) return players;

  for (const player of alivePlayers) {
    if (player.is_bot && !player.voted_for_player_id) {
      const targets = alivePlayers.filter((t) => t.id !== player.id);
      const picked = targets[Math.floor(Math.random() * targets.length)];
      if (picked) {
        await admin
          .from('players')
          .update({ voted_for_player_id: picked.id })
          .eq('id', player.id);
        player.voted_for_player_id = picked.id;
      }
    }
  }

  return players;
}

/**
 * Подсчитывает голоса, изгоняет игрока с максимумом голосов (`is_alive = false`)
 * и переводит игру либо в `finished`, либо в следующий раунд `reveal`.
 */
export async function finalizeVoting(
  admin: SupabaseClient,
  room: RoomRecord,
  players: PlayerRecord[]
): Promise<void> {
  const alivePlayers = players.filter((p) => p.is_alive);
  const logs = [...(room.game_log ?? [])];

  const playerById = new Map(players.map((p) => [p.id, p]));
  const voteCounts = new Map<string, number>();
  const voteDetails: { voterName: string; targetName: string }[] = [];

  for (const p of alivePlayers) {
    if (p.voted_for_player_id) {
      voteCounts.set(
        p.voted_for_player_id,
        (voteCounts.get(p.voted_for_player_id) ?? 0) + 1
      );
      const target = playerById.get(p.voted_for_player_id);
      if (target) {
        voteDetails.push({
          voterName: p.name,
          targetName: target.name,
        });
      }
    }
  }

  if (voteDetails.length > 0) {
    logs.push(
      createLogEntry(
        room.round,
        `Расклад голосов (Р${room.round}): ${voteDetails
          .map((v) => `${v.voterName} → ${v.targetName}`)
          .join(', ')}.`,
        'vote',
        voteDetails
      )
    );
  }

  let maxVotes = -1;
  let candidates: PlayerRecord[] = [];

  for (const p of alivePlayers) {
    const count = voteCounts.get(p.id) ?? 0;
    if (count > maxVotes) {
      maxVotes = count;
      candidates = [p];
    } else if (count === maxVotes) {
      candidates.push(p);
    }
  }

  const exiled =
    candidates.length > 0
      ? candidates[Math.floor(Math.random() * candidates.length)]
      : null;

  if (exiled) {
    exiled.is_alive = false;
    logs.push(
      createLogEntry(
        room.round,
        `По итогам голосования изгнан(а): ${exiled.name} (голосов: ${Math.max(0, maxVotes)}). Теперь в режиме наблюдателя.`,
        'exile'
      )
    );
  }

  const remainingAlive = players
    .filter((p) => p.is_alive)
    .sort((a, b) => a.seat_index - b.seat_index);

  if (remainingAlive.length <= room.bunker_capacity) {
    const summary = evaluateFinalSurvival(room, remainingAlive);
    logs.push(
      createLogEntry(
        room.round,
        `Игра завершена! В бункер попали: ${remainingAlive.map((p) => p.name).join(', ')}.`,
        'system'
      )
    );

    // Атомарно захватываем переход voting -> finished, чтобы исключить гонку при одновременных запросах
    const { data: lockedRoom } = await admin
      .from('rooms')
      .update({
        status: 'finished',
        current_turn_player_id: null,
        phase_ends_at: null,
        final_summary: summary,
        game_log: logs,
      })
      .eq('id', room.id)
      .eq('status', 'voting')
      .eq('round', room.round)
      .select('id')
      .maybeSingle();

    if (!lockedRoom) return;

    if (exiled) {
      await admin
        .from('players')
        .update({ is_alive: false })
        .eq('id', exiled.id);
    }

    await admin
      .from('players')
      .update({
        voted_for_player_id: null,
        has_revealed_this_round: false,
      })
      .eq('room_id', room.id);
    return;
  }

  const nextRound = room.round + 1;
  const nextRevealOrder = remainingAlive.map((p) => p.id);

  logs.push(
    createLogEntry(
      nextRound,
      `Начинается раунд ${nextRound}. Каждый выживший должен открыть ещё одну характеристику.`,
      'system'
    )
  );

  // Каждые два раунда (2, 4, 6...) появляется новая угроза для бункера
  let updatedCatastrophe = room.catastrophe;
  if (updatedCatastrophe && nextRound % 2 === 0) {
    const existingThreats = updatedCatastrophe.threats ?? [];
    const newThreat = pickRandomThreat(
      nextRound,
      existingThreats.map((t) => t.id)
    );
    updatedCatastrophe = {
      ...updatedCatastrophe,
      threats: [...existingThreats, newThreat],
    };

    logs.push(
      createLogEntry(
        nextRound,
        `⚠ НОВАЯ УГРОЗА БУНКЕРУ: «${newThreat.title}» — ${newThreat.description}`,
        'threat'
      )
    );
  }

  // Атомарно захватываем переход voting -> reveal
  const { data: lockedNextRoom } = await admin
    .from('rooms')
    .update({
      status: 'reveal',
      round: nextRound,
      catastrophe: updatedCatastrophe,
      reveal_order: nextRevealOrder,
      phase_ends_at: null,
      game_log: logs,
    })
    .eq('id', room.id)
    .eq('status', 'voting')
    .eq('round', room.round)
    .select('id')
    .maybeSingle();

  if (!lockedNextRoom) return;

  if (exiled) {
    await admin
      .from('players')
      .update({ is_alive: false })
      .eq('id', exiled.id);
  }

  await admin
    .from('players')
    .update({
      voted_for_player_id: null,
      has_revealed_this_round: false,
    })
    .eq('room_id', room.id);

  for (const p of players) {
    p.voted_for_player_id = null;
    p.has_revealed_this_round = false;
  }

  const updatedRoom: RoomRecord = {
    ...room,
    status: 'reveal',
    round: nextRound,
    catastrophe: updatedCatastrophe,
    reveal_order: nextRevealOrder,
    phase_ends_at: null,
    game_log: logs,
  };

  await advanceRevealTurnOrPhase(admin, updatedRoom, players);
}

/**
 * Проверяет истекшие серверные таймеры (`discussion` -> `voting` -> подсчет голосов).
 */
export async function checkAndAdvanceTimers(
  admin: SupabaseClient,
  room: RoomRecord,
  players: PlayerRecord[]
): Promise<boolean> {
  if (!room.phase_ends_at) return false;
  const endsAtMs = new Date(room.phase_ends_at).getTime();
  if (Date.now() < endsAtMs) return false;

  if (room.status === 'discussion') {
    const votingEndsAt = new Date(
      Date.now() + VOTING_DURATION_SEC * 1000
    ).toISOString();
    const logs = [
      ...(room.game_log ?? []),
      createLogEntry(
        room.round,
        `Время дебатов вышло. Начинается голосование на изгнание (${VOTING_DURATION_SEC} сек).`,
        'vote'
      ),
    ];

    const { data: lockedDiscussion } = await admin
      .from('rooms')
      .update({
        status: 'voting',
        phase_ends_at: votingEndsAt,
        game_log: logs,
      })
      .eq('id', room.id)
      .eq('status', 'discussion')
      .eq('round', room.round)
      .select('id')
      .maybeSingle();

    if (!lockedDiscussion) return false;

    await processBotsVoting(admin, players);
    return true;
  }

  if (room.status === 'voting') {
    await processBotsVoting(admin, players);
    await finalizeVoting(admin, room, players);
    return true;
  }

  return false;
}
