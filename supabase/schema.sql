-- ============================================================================
-- Бункер Онлайн — Supabase PostgreSQL Schema (Anti-Cheat RLS + Realtime)
-- Запустите этот скрипт целиком в Supabase SQL Editor.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Таблица комнат (public.rooms)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (char_length(code) BETWEEN 4 AND 6 AND code = upper(code)),
  host_player_id uuid,
  status text NOT NULL DEFAULT 'lobby' CHECK (status IN ('lobby', 'reveal', 'discussion', 'voting', 'finished')),
  round integer NOT NULL DEFAULT 0,
  bunker_capacity integer NOT NULL DEFAULT 2 CHECK (bunker_capacity >= 1),
  catastrophe jsonb,
  current_turn_player_id uuid,
  reveal_order uuid[] NOT NULL DEFAULT '{}',
  phase_ends_at timestamptz,
  game_log jsonb NOT NULL DEFAULT '[]'::jsonb,
  final_summary jsonb,
  state_version integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 2. Таблица игроков (public.players)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 32),
  avatar_color text NOT NULL DEFAULT '#f59e0b',
  session_token uuid NOT NULL DEFAULT gen_random_uuid(),
  is_host boolean NOT NULL DEFAULT false,
  is_bot boolean NOT NULL DEFAULT false,
  is_alive boolean NOT NULL DEFAULT true,
  seat_index integer NOT NULL DEFAULT 0,
  cards jsonb NOT NULL DEFAULT '{}'::jsonb,
  has_revealed_this_round boolean NOT NULL DEFAULT false,
  voted_for_player_id uuid REFERENCES public.players(id) ON DELETE SET NULL,
  joined_at timestamptz NOT NULL DEFAULT now()
);

-- Внешние ключи от rooms к players (добавляются идемпотентно после создания players)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_rooms_host_player'
  ) THEN
    ALTER TABLE public.rooms
      ADD CONSTRAINT fk_rooms_host_player
      FOREIGN KEY (host_player_id) REFERENCES public.players(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_rooms_current_turn_player'
  ) THEN
    ALTER TABLE public.rooms
      ADD CONSTRAINT fk_rooms_current_turn_player
      FOREIGN KEY (current_turn_player_id) REFERENCES public.players(id) ON DELETE SET NULL;
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 3. Индексы
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_rooms_code
  ON public.rooms (code);

CREATE INDEX IF NOT EXISTS idx_players_room_id
  ON public.players (room_id);

CREATE UNIQUE INDEX IF NOT EXISTS idx_players_room_lower_name
  ON public.players (room_id, lower(name));

CREATE UNIQUE INDEX IF NOT EXISTS idx_players_session_token
  ON public.players (session_token);

-- ----------------------------------------------------------------------------
-- 4. Триггеры для updated_at и синхронизации state_version (Realtime)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_rooms_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_rooms_updated_at ON public.rooms;
CREATE TRIGGER trg_rooms_updated_at
  BEFORE UPDATE ON public.rooms
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_rooms_updated_at();

-- Когда меняется состояние любого игрока (вход, вскрытие карты, голос, изгнание),
-- увеличиваем rooms.state_version. Клиент слушает только public.rooms по Realtime
-- и при изменении state_version запрашивает санитизированное состояние с сервера.
CREATE OR REPLACE FUNCTION public.bump_room_state_version()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  target_room_id uuid;
BEGIN
  IF TG_OP = 'DELETE' THEN
    target_room_id := OLD.room_id;
  ELSE
    target_room_id := NEW.room_id;
  END IF;
  IF target_room_id IS NOT NULL THEN
    UPDATE public.rooms
    SET state_version = state_version + 1,
        updated_at = now()
    WHERE id = target_room_id;
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_players_bump_room_version ON public.players;
CREATE TRIGGER trg_players_bump_room_version
  AFTER INSERT OR UPDATE OR DELETE ON public.players
  FOR EACH ROW
  EXECUTE FUNCTION public.bump_room_state_version();

-- ----------------------------------------------------------------------------
-- 5. Row Level Security (Anti-Cheat)
-- ----------------------------------------------------------------------------
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;

-- Публичное чтение комнат разрешено (в rooms хранятся только публичные данные).
-- Запись в rooms и любые операции с players разрешены только серверу (service_role).
DROP POLICY IF EXISTS "Allow public read of rooms" ON public.rooms;
CREATE POLICY "Allow public read of rooms"
  ON public.rooms
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- ВАЖНО: Для public.players намеренно НЕ создается ни одной политики для anon/authenticated.
-- Прямые SELECT/INSERT/UPDATE/DELETE из браузера заблокированы полностью:
-- закрытые карты (cards) и session_token не могут утечь через REST API или Realtime.
-- Дополнительно (defense in depth) отзываем привилегии на уровне таблиц.
REVOKE ALL ON public.players FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.rooms FROM anon, authenticated;
GRANT SELECT ON public.rooms TO anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.handle_rooms_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.bump_room_state_version() FROM PUBLIC, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 6. Настройка Supabase Realtime
-- ----------------------------------------------------------------------------
ALTER TABLE public.rooms REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'rooms'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.rooms;
  END IF;
END $$;
-- Таблицу public.players намеренно НЕ добавляем в supabase_realtime.
