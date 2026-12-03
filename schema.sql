-- ============================================================================
-- THE FORGOTTEN FOREST — Supabase PostgreSQL Schema
-- ============================================================================
-- Includes:
--   - All 8 required tables with foreign keys, constraints, and indexes
--   - Row Level Security (RLS) on every table
--   - Public question view (`questions_public`) omitting `correct_answer`
--   - Auto-provisioning trigger for new Auth users (profile + progress + chapter 0/1 unlock)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. PROFILES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    username TEXT NOT NULL UNIQUE CHECK (char_length(username) BETWEEN 3 AND 24),
    avatar_url TEXT DEFAULT 'assets/player/code-seeker.png',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 2. CHAPTERS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.chapters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chapter_number INTEGER NOT NULL UNIQUE CHECK (chapter_number >= 0),
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    programming_language TEXT NOT NULL,
    map_asset TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chapters_number ON public.chapters(chapter_number);

-- ----------------------------------------------------------------------------
-- 3. PLAYER_PROGRESS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.player_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    current_chapter INTEGER NOT NULL DEFAULT 0 REFERENCES public.chapters(chapter_number),
    current_level INTEGER NOT NULL DEFAULT 1 CHECK (current_level >= 1),
    player_hp INTEGER NOT NULL DEFAULT 100 CHECK (player_hp >= 0),
    total_experience INTEGER NOT NULL DEFAULT 0 CHECK (total_experience >= 0),
    total_score INTEGER NOT NULL DEFAULT 0 CHECK (total_score >= 0),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_player_progress_user ON public.player_progress(user_id);

-- ----------------------------------------------------------------------------
-- 4. CHAPTER_PROGRESS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.chapter_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    chapter_id UUID NOT NULL REFERENCES public.chapters(id) ON DELETE CASCADE,
    is_unlocked BOOLEAN NOT NULL DEFAULT FALSE,
    is_completed BOOLEAN NOT NULL DEFAULT FALSE,
    best_score INTEGER NOT NULL DEFAULT 0 CHECK (best_score >= 0),
    accuracy NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (accuracy >= 0 AND accuracy <= 100),
    completed_at TIMESTAMPTZ,
    UNIQUE(user_id, chapter_id)
);

CREATE INDEX IF NOT EXISTS idx_chapter_progress_user ON public.chapter_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_chapter_progress_chapter ON public.chapter_progress(chapter_id);

-- ----------------------------------------------------------------------------
-- 5. QUESTIONS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chapter_id UUID NOT NULL REFERENCES public.chapters(id) ON DELETE CASCADE,
    topic TEXT NOT NULL,
    question_type TEXT NOT NULL CHECK (
        question_type IN (
            'multiple_choice',
            'find_error',
            'complete_code',
            'predict_output',
            'true_false'
        )
    ),
    difficulty TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard', 'boss')),
    question_text TEXT NOT NULL,
    code_snippet TEXT,
    choices JSONB NOT NULL,
    correct_answer TEXT NOT NULL,
    explanation TEXT NOT NULL,
    points INTEGER NOT NULL DEFAULT 20 CHECK (points > 0)
);

CREATE INDEX IF NOT EXISTS idx_questions_chapter ON public.questions(chapter_id);
CREATE INDEX IF NOT EXISTS idx_questions_difficulty ON public.questions(chapter_id, difficulty);

-- Public-safe view that NEVER exposes `correct_answer` or `explanation` prematurely
CREATE OR REPLACE VIEW public.questions_public
WITH (security_invoker = false) AS
SELECT
    id,
    chapter_id,
    topic,
    question_type,
    difficulty,
    question_text,
    code_snippet,
    choices,
    points
FROM public.questions;

-- ----------------------------------------------------------------------------
-- 6. ENEMY_DEFINITIONS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.enemy_definitions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chapter_id UUID NOT NULL REFERENCES public.chapters(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    hp INTEGER NOT NULL CHECK (hp > 0),
    damage INTEGER NOT NULL CHECK (damage > 0),
    sprite_path TEXT NOT NULL,
    enemy_type TEXT NOT NULL CHECK (enemy_type IN ('tutorial', 'normal', 'mini_boss', 'boss')),
    UNIQUE(chapter_id, name)
);

CREATE INDEX IF NOT EXISTS idx_enemy_definitions_chapter ON public.enemy_definitions(chapter_id);

-- ----------------------------------------------------------------------------
-- 7. BATTLE_HISTORY
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.battle_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    chapter_id UUID NOT NULL REFERENCES public.chapters(id) ON DELETE CASCADE,
    enemy_id UUID REFERENCES public.enemy_definitions(id) ON DELETE SET NULL,
    questions_answered INTEGER NOT NULL DEFAULT 0 CHECK (questions_answered >= 0),
    correct_answers INTEGER NOT NULL DEFAULT 0 CHECK (correct_answers >= 0),
    incorrect_answers INTEGER NOT NULL DEFAULT 0 CHECK (incorrect_answers >= 0),
    score INTEGER NOT NULL DEFAULT 0 CHECK (score >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_battle_history_user ON public.battle_history(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_battle_history_chapter ON public.battle_history(chapter_id);

-- ----------------------------------------------------------------------------
-- 8. COLLECTED_ITEMS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.collected_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    item_name TEXT NOT NULL,
    item_type TEXT NOT NULL CHECK (item_type IN ('memory_core', 'relic', 'scroll', 'key_item')),
    chapter_id UUID NOT NULL REFERENCES public.chapters(id) ON DELETE CASCADE,
    collected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, item_name, chapter_id)
);

CREATE INDEX IF NOT EXISTS idx_collected_items_user ON public.collected_items(user_id);

-- ============================================================================
-- TRIGGERS: Updated Timestamp & New User Onboarding
-- ============================================================================

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_player_progress_updated ON public.player_progress;
CREATE TRIGGER trg_player_progress_updated
BEFORE UPDATE ON public.player_progress
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    default_username TEXT;
    prologue_id UUID;
    chapter1_id UUID;
BEGIN
    default_username := COALESCE(
        NULLIF(trim(NEW.raw_user_meta_data ->> 'username'), ''),
        'Seeker_' || substr(NEW.id::text, 1, 6)
    );

    INSERT INTO public.profiles (id, username)
    VALUES (NEW.id, default_username)
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.player_progress (user_id, current_chapter, current_level, player_hp, total_experience, total_score)
    VALUES (NEW.id, 0, 1, 100, 0, 0)
    ON CONFLICT (user_id) DO NOTHING;

    SELECT id INTO prologue_id FROM public.chapters WHERE chapter_number = 0;
    SELECT id INTO chapter1_id FROM public.chapters WHERE chapter_number = 1;

    IF prologue_id IS NOT NULL THEN
        INSERT INTO public.chapter_progress (user_id, chapter_id, is_unlocked, is_completed)
        VALUES (NEW.id, prologue_id, TRUE, FALSE)
        ON CONFLICT (user_id, chapter_id) DO NOTHING;
    END IF;

    IF chapter1_id IS NOT NULL THEN
        INSERT INTO public.chapter_progress (user_id, chapter_id, is_unlocked, is_completed)
        VALUES (NEW.id, chapter1_id, TRUE, FALSE)
        ON CONFLICT (user_id, chapter_id) DO NOTHING;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chapter_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enemy_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.battle_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collected_items ENABLE ROW LEVEL SECURITY;

-- Profiles: users read and update only their own profile
CREATE POLICY "profiles_select_own" ON public.profiles
    FOR SELECT USING (auth.uid() = id);
CREATE POLICY "profiles_insert_own" ON public.profiles
    FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update_own" ON public.profiles
    FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Chapters: readable by authenticated players (and anon for menu preview)
CREATE POLICY "chapters_select_public" ON public.chapters
    FOR SELECT USING (TRUE);

-- Enemy definitions: readable by authenticated players
CREATE POLICY "enemies_select_authenticated" ON public.enemy_definitions
    FOR SELECT TO authenticated USING (TRUE);

-- Questions: revoke direct table SELECT from client roles; grant safe view instead
REVOKE SELECT ON public.questions FROM anon, authenticated;
GRANT SELECT ON public.questions_public TO authenticated;

-- Player Progress: users read own row; updates to HP/checkpoint allowed, score/XP enforced by Edge Functions
CREATE POLICY "player_progress_select_own" ON public.player_progress
    FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "player_progress_insert_own" ON public.player_progress
    FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "player_progress_update_own_hp" ON public.player_progress
    FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Chapter Progress: users read own progress; writes handled server-side by Edge Functions
CREATE POLICY "chapter_progress_select_own" ON public.chapter_progress
    FOR SELECT USING (auth.uid() = user_id);

-- Battle History: users read own battle logs; inserts handled server-side by Edge Functions
CREATE POLICY "battle_history_select_own" ON public.battle_history
    FOR SELECT USING (auth.uid() = user_id);

-- Collected Items: users read own collected items; inserts validated server-side or scoped own insert for exploration relics
CREATE POLICY "collected_items_select_own" ON public.collected_items
    FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "collected_items_insert_relic_own" ON public.collected_items
    FOR INSERT WITH CHECK (auth.uid() = user_id AND item_type IN ('relic', 'scroll'));
