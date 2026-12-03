// ============================================================================
// Supabase Edge Function: validate-answer
// Server-side answer validation so clients never see `correct_answer`
// and cannot forge quiz correctness, damage, or battle points.
// ============================================================================
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const DAMAGE_TABLE = {
  easy: 20,
  medium: 30,
  hard: 50,
  boss: 55,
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

    // Verify caller identity using their JWT
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userError } = await userClient.auth.getUser();
    if (userError || !userData?.user) {
      return new Response(JSON.stringify({ error: 'Unauthorized player session' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { questionId, selectedAnswer, enemyType = 'normal' } = await req.json();
    if (!questionId || typeof selectedAnswer !== 'string') {
      return new Response(JSON.stringify({ error: 'questionId and selectedAnswer are required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Service-role client reads authoritative `questions` table
    const adminClient = createClient(supabaseUrl, supabaseServiceKey);
    const { data: question, error: qError } = await adminClient
      .from('questions')
      .select('id, difficulty, correct_answer, explanation, points')
      .eq('id', questionId)
      .single();

    if (qError || !question) {
      return new Response(JSON.stringify({ error: 'Question not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const isCorrect = selectedAnswer.trim() === question.correct_answer.trim();
    let damageDealt = 0;
    if (isCorrect) {
      if (enemyType === 'boss' || enemyType === 'mini_boss') {
        const bossScale = { easy: 40, medium: 45, hard: 55, boss: 60 };
        damageDealt = bossScale[question.difficulty] ?? 50;
      } else {
        damageDealt = DAMAGE_TABLE[question.difficulty] ?? 20;
      }
    }

    return new Response(
      JSON.stringify({
        isCorrect,
        correctAnswer: question.correct_answer,
        explanation: question.explanation,
        damageDealt,
        pointsEarned: isCorrect ? question.points : 0,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message || 'Validation error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
