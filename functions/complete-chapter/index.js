// ============================================================================
// Supabase Edge Function: complete-chapter
// Server-side recording of battle history, chapter completion, rewards,
// total experience/score, and unlocking the next chapter.
// ============================================================================
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing Authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userError } = await userClient.auth.getUser();
    if (userError || !userData?.user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const userId = userData.user.id;
    const payload = await req.json();
    const { action } = payload;
    const adminClient = createClient(supabaseUrl, supabaseServiceKey);

    // Action 1: Record a single battle result
    if (action === 'record_battle') {
      const {
        chapterNumber,
        enemyName,
        questionsAnswered = 0,
        correctAnswers = 0,
        incorrectAnswers = 0,
        score = 0,
        xpEarned = 0,
        playerHp = 100,
      } = payload;

      // Clamp reasonable bounds server-side
      const safeQuestions = Math.max(0, Math.min(200, Math.floor(questionsAnswered)));
      const safeCorrect = Math.max(0, Math.min(safeQuestions, Math.floor(correctAnswers)));
      const safeIncorrect = Math.max(0, Math.min(safeQuestions, Math.floor(incorrectAnswers)));
      const safeScore = Math.max(0, Math.min(safeCorrect * 80, Math.floor(score)));
      const safeXp = Math.max(0, Math.min(safeCorrect * 60 + 100, Math.floor(xpEarned)));

      const { data: chapter } = await adminClient
        .from('chapters')
        .select('id')
        .eq('chapter_number', chapterNumber)
        .single();

      if (!chapter) {
        return new Response(JSON.stringify({ error: 'Invalid chapter' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      let enemyId = null;
      if (enemyName) {
        const { data: enemy } = await adminClient
          .from('enemy_definitions')
          .select('id')
          .eq('chapter_id', chapter.id)
          .eq('name', enemyName)
          .maybeSingle();
        enemyId = enemy?.id ?? null;
      }

      await adminClient.from('battle_history').insert({
        user_id: userId,
        chapter_id: chapter.id,
        enemy_id: enemyId,
        questions_answered: safeQuestions,
        correct_answers: safeCorrect,
        incorrect_answers: safeIncorrect,
        score: safeScore,
      });

      const { data: progress } = await adminClient
        .from('player_progress')
        .select('*')
        .eq('user_id', userId)
        .single();

      const newExp = (progress?.total_experience ?? 0) + safeXp;
      const newLevel = Math.max(1, Math.floor(newExp / 250) + 1);
      const newScore = (progress?.total_score ?? 0) + safeScore;

      await adminClient
        .from('player_progress')
        .upsert(
          {
            user_id: userId,
            current_chapter: Math.max(progress?.current_chapter ?? 0, chapterNumber),
            current_level: newLevel,
            player_hp: Math.max(1, Math.min(100, Math.floor(playerHp))),
            total_experience: newExp,
            total_score: newScore,
          },
          { onConflict: 'user_id' }
        );

      return new Response(
        JSON.stringify({ ok: true, totalExperience: newExp, currentLevel: newLevel, totalScore: newScore }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Action 2: Complete a chapter, award Memory Core, unlock next chapter
    if (action === 'complete_chapter') {
      const { chapterNumber, score = 0, accuracy = 0, rewardItem } = payload;

      const { data: chapter } = await adminClient
        .from('chapters')
        .select('id, chapter_number')
        .eq('chapter_number', chapterNumber)
        .single();

      if (!chapter) {
        return new Response(JSON.stringify({ error: 'Chapter not found' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const safeScore = Math.max(0, Math.min(50000, Math.floor(score)));
      const safeAccuracy = Math.max(0, Math.min(100, Number(accuracy) || 0));

      const { data: existing } = await adminClient
        .from('chapter_progress')
        .select('best_score, accuracy')
        .eq('user_id', userId)
        .eq('chapter_id', chapter.id)
        .maybeSingle();

      await adminClient.from('chapter_progress').upsert(
        {
          user_id: userId,
          chapter_id: chapter.id,
          is_unlocked: true,
          is_completed: true,
          best_score: Math.max(existing?.best_score ?? 0, safeScore),
          accuracy: Math.max(Number(existing?.accuracy ?? 0), safeAccuracy),
          completed_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,chapter_id' }
      );

      // Award Chapter Memory Core if applicable
      if (rewardItem) {
        await adminClient.from('collected_items').upsert(
          {
            user_id: userId,
            item_name: rewardItem,
            item_type: 'memory_core',
            chapter_id: chapter.id,
          },
          { onConflict: 'user_id,item_name,chapter_id' }
        );
      }

      // Unlock next chapter
      const { data: nextChapter } = await adminClient
        .from('chapters')
        .select('id, chapter_number')
        .eq('chapter_number', chapterNumber + 1)
        .maybeSingle();

      if (nextChapter) {
        await adminClient.from('chapter_progress').upsert(
          {
            user_id: userId,
            chapter_id: nextChapter.id,
            is_unlocked: true,
            is_completed: false,
          },
          { onConflict: 'user_id,chapter_id', ignoreDuplicates: true }
        );
      }

      return new Response(
        JSON.stringify({ ok: true, unlockedChapter: nextChapter?.chapter_number ?? null }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(JSON.stringify({ error: 'Unknown action' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message || 'Server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
