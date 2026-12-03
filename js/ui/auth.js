// ============================================================================
// Authentication Pages Controller (login.html & register.html)
// Handles Supabase Register, Login, and Forgot Password flows.
// ============================================================================

import { getSupabaseClient, isSupabaseConfigured } from '../config/supabase.js';
import { soundManager } from '../audio/SoundManager.js';

const msgEl = document.getElementById('auth-message');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const forgotBtn = document.getElementById('btn-forgot-password');
const forgotForm = document.getElementById('forgot-form');

function showMessage(text, variant = 'info') {
  if (!msgEl) return;
  msgEl.textContent = text;
  msgEl.className = `auth-message ${variant}`;
  msgEl.classList.remove('hidden');
}

async function initAuthPage() {
  soundManager.preloadSounds(['ui_click', 'ui_hover', 'ui_menu_open', 'ui_menu_close']);

  document.addEventListener('pointerover', (e) => {
    const btn = e.target?.closest?.('.pixel-btn:not(:disabled), .link-btn');
    if (btn && !btn.contains(e.relatedTarget)) {
      soundManager.play('ui_hover');
    }
  });
  document.addEventListener('click', (e) => {
    const btn = e.target?.closest?.('.pixel-btn:not(:disabled), .link-btn');
    if (btn) {
      soundManager.play('ui_click');
    }
  });

  if (!isSupabaseConfigured()) {
    showMessage(
      'Supabase credentials are not configured yet in js/config/supabase-env.js. Add your Project URL and anon key to enable account login, or return to the game to play in Local Preview Mode.',
      'error'
    );
  }

  forgotBtn?.addEventListener('click', () => {
    const wasHidden = forgotForm?.classList.contains('hidden');
    forgotForm?.classList.toggle('hidden');
    soundManager.play(wasHidden ? 'ui_menu_open' : 'ui_menu_close');
  });

  // Login Handler
  loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    const supabase = await getSupabaseClient();
    if (!supabase) {
      showMessage('Please configure js/config/supabase-env.js with your Supabase project keys first.', 'error');
      return;
    }

    const btn = document.getElementById('btn-login-submit');
    btn.disabled = true;
    btn.textContent = 'AUTHENTICATING...';

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    btn.disabled = false;
    btn.textContent = 'LOGIN TO KINGDOM';

    if (error) {
      showMessage(error.message, 'error');
      return;
    }

    showMessage('Welcome back, Code Seeker! Loading your saved adventure...', 'success');
    window.setTimeout(() => {
      window.location.href = 'index.html';
    }, 700);
  });

  // Forgot Password Handler
  forgotForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('reset-email').value.trim();
    const supabase = await getSupabaseClient();
    if (!supabase) {
      showMessage('Configure Supabase keys in js/config/supabase-env.js to send password resets.', 'error');
      return;
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/login.html`,
    });

    if (error) {
      showMessage(error.message, 'error');
      return;
    }

    showMessage('Password reset link sent! Check your email inbox.', 'success');
  });

  // Register Handler
  registerForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('reg-username').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value;

    const supabase = await getSupabaseClient();
    if (!supabase) {
      showMessage('Please configure js/config/supabase-env.js with your Supabase project keys first.', 'error');
      return;
    }

    const btn = document.getElementById('btn-register-submit');
    btn.disabled = true;
    btn.textContent = 'CREATING SEEKER...';

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { username },
      },
    });

    btn.disabled = false;
    btn.textContent = 'AWAKEN SEEKER';

    if (error) {
      showMessage(error.message, 'error');
      return;
    }

    if (data?.session) {
      showMessage('Seeker profile created! Entering the Digital Kingdom...', 'success');
      window.setTimeout(() => {
        window.location.href = 'index.html';
      }, 800);
    } else {
      showMessage(
        'Account created! Please check your email to confirm your address, then sign in.',
        'success'
      );
    }
  });
}

initAuthPage();
