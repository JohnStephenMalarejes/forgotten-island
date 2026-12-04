// ============================================================================
// Configurable Sprite & Asset Manifest
// ============================================================================
// Supports BOTH uniform grid spritesheets AND irregular frame coordinates!
// Missing images automatically render a clearly labeled fallback placeholder.
// ============================================================================

export const ASSETS_CONFIG = {
  player: {
    path: 'assets/player/code-seeker.png',
    frameWidth: 96,
    frameHeight: 96,
    placeholderColor: '#38bdf8',
    placeholderAccent: '#34d399',
    placeholderLabel: 'HERO',
    portrait: {
      sx: 28,
      sy: 3,
      sw: 40,
      sh: 40,
      accent: '#34d399',
      bg: 'radial-gradient(circle at 50% 35%, #123c36 0%, #081519 78%)',
      pixelated: true,
    },
    animations: {
      idle_down:  { row: 0, startCol: 0, count: 2, fps: 2.2 },
      idle_up:    { row: 1, startCol: 0, count: 2, fps: 2.2 },
      idle_left:  { row: 2, startCol: 0, count: 2, fps: 2.2 },
      idle_right: { row: 3, startCol: 0, count: 2, fps: 2.2 },
      walk_down:  { row: 0, startCol: 2, count: 4, fps: 8.5 },
      walk_up:    { row: 1, startCol: 2, count: 4, fps: 8.5 },
      walk_left:  { row: 2, startCol: 2, count: 4, fps: 8.5 },
      walk_right: { row: 3, startCol: 2, count: 4, fps: 8.5 },
    },
  },

  guide_lira: {
    path: 'assets/player/guide-lira.png',
    frameWidth: 96,
    frameHeight: 96,
    placeholderColor: '#fbbf24',
    placeholderAccent: '#38bdf8',
    placeholderLabel: 'GUIDE',
    portrait: {
      sx: 28,
      sy: 2,
      sw: 38,
      sh: 38,
      accent: '#fbbf24',
      bg: 'radial-gradient(circle at 50% 35%, #233c59 0%, #0b1622 78%)',
      pixelated: true,
    },
    animations: {
      idle: { row: 0, startCol: 0, count: 2, fps: 2.5 },
    },
  },

  enemy_missing_tag: {
    path: 'assets/enemies/missing-tag.png',
    frameWidth: 96,
    frameHeight: 96,
    placeholderColor: '#f43f5e',
    placeholderAccent: '#fbbf24',
    placeholderLabel: '<TAG?>',
    animations: {
      idle: { row: 0, startCol: 0, count: 4, fps: 4 },
      walk: { row: 0, startCol: 0, count: 4, fps: 6 },
    },
  },

  enemy_broken_element: {
    path: 'assets/enemies/broken-element.png',
    frameWidth: 96,
    frameHeight: 96,
    placeholderColor: '#f97316',
    placeholderAccent: '#fde047',
    placeholderLabel: 'DOM!',
    animations: {
      idle: { row: 0, startCol: 0, count: 4, fps: 3.5 },
      walk: { row: 0, startCol: 0, count: 4, fps: 6 },
    },
  },

  enemy_css_glitch: {
    path: 'assets/enemies/css-glitch.png',
    frameWidth: 96,
    frameHeight: 96,
    placeholderColor: '#a78bfa',
    placeholderAccent: '#38bdf8',
    placeholderLabel: '{CSS}',
    animations: {
      idle: { row: 0, startCol: 0, count: 4, fps: 4 },
      walk: { row: 0, startCol: 0, count: 4, fps: 6 },
    },
  },

  enemy_layout_phantom: {
    path: 'assets/enemies/layout-phantom.png',
    frameWidth: 96,
    frameHeight: 96,
    placeholderColor: '#2dd4bf',
    placeholderAccent: '#f43f5e',
    placeholderLabel: 'FLEX',
    animations: {
      idle: { row: 0, startCol: 0, count: 4, fps: 4 },
      walk: { row: 0, startCol: 0, count: 4, fps: 6 },
    },
  },

  boss_layout_destroyer: {
    path: 'assets/bosses/layout-destroyer.png',
    frameWidth: 128,
    frameHeight: 128,
    placeholderColor: '#e11d48',
    placeholderAccent: '#f59e0b',
    placeholderLabel: 'MINI-BOSS',
    portrait: {
      sx: 36,
      sy: 6,
      sw: 56,
      sh: 56,
      accent: '#f43f5e',
      bg: 'radial-gradient(circle at 50% 35%, #471422 0%, #14080e 78%)',
      pixelated: true,
    },
    animations: {
      idle: { row: 0, startCol: 0, count: 4, fps: 3.5 },
      walk: { row: 0, startCol: 0, count: 4, fps: 5 },
    },
  },

  boss_broken_architect: {
    path: 'assets/bosses/broken-architect.png',
    frameWidth: 160,
    frameHeight: 160,
    placeholderColor: '#be123c',
    placeholderAccent: '#38bdf8',
    placeholderLabel: 'ARCHITECT',
    portrait: {
      sx: 46,
      sy: 10,
      sw: 68,
      sh: 68,
      accent: '#f43f5e',
      bg: 'radial-gradient(circle at 50% 35%, #381847 0%, #100817 78%)',
      pixelated: true,
    },
    animations: {
      idle: { row: 0, startCol: 0, count: 4, fps: 3 },
      walk: { row: 0, startCol: 0, count: 4, fps: 5 },
    },
  },

  // Chapter 2: The Dynamic Kingdom (PHP & Bootstrap)
  enemy_variable_thief: {
    path: 'assets/enemies/variable-thief.png',
    frameWidth: 192,
    frameHeight: 192,
    placeholderColor: '#818cf8',
    placeholderAccent: '#fbbf24',
    placeholderLabel: '$VAR',
    animations: {
      idle: { row: 0, startCol: 0, count: 4, fps: 4 },
      walk: { row: 0, startCol: 0, count: 4, fps: 6 },
    },
  },

  enemy_loop_creature: {
    path: 'assets/enemies/loop-creature.png',
    frameWidth: 192,
    frameHeight: 192,
    placeholderColor: '#c084fc',
    placeholderAccent: '#38bdf8',
    placeholderLabel: 'LOOP',
    animations: {
      idle: { row: 0, startCol: 0, count: 4, fps: 4 },
      walk: { row: 0, startCol: 0, count: 4, fps: 6 },
    },
  },

  enemy_function_phantom: {
    path: 'assets/enemies/function-phantom.png',
    frameWidth: 192,
    frameHeight: 192,
    placeholderColor: '#38bdf8',
    placeholderAccent: '#c084fc',
    placeholderLabel: 'fn()',
    animations: {
      idle: { row: 0, startCol: 0, count: 4, fps: 4 },
      walk: { row: 0, startCol: 0, count: 4, fps: 6 },
    },
  },

  enemy_form_corruptor: {
    path: 'assets/enemies/form-corruptor.png',
    frameWidth: 192,
    frameHeight: 192,
    placeholderColor: '#e879f9',
    placeholderAccent: '#fb923c',
    placeholderLabel: 'POST!',
    animations: {
      idle: { row: 0, startCol: 0, count: 4, fps: 4 },
      walk: { row: 0, startCol: 0, count: 4, fps: 6 },
    },
  },

  boss_infinite_loop: {
    path: 'assets/bosses/infinite-loop.png',
    frameWidth: 256,
    frameHeight: 256,
    placeholderColor: '#a855f7',
    placeholderAccent: '#38bdf8',
    placeholderLabel: 'INF-LOOP',
    portrait: {
      sx: 90,
      sy: 20,
      sw: 76,
      sh: 76,
      accent: '#c084fc',
      bg: 'radial-gradient(circle at 50% 35%, #3b1763 0%, #110820 78%)',
      pixelated: false,
    },
    animations: {
      idle: { row: 0, startCol: 0, count: 4, fps: 3.5 },
      walk: { row: 0, startCol: 0, count: 4, fps: 5 },
    },
  },

  boss_logic_devourer: {
    path: 'assets/bosses/logic-devourer.png',
    frameWidth: 320,
    frameHeight: 320,
    placeholderColor: '#c026d3',
    placeholderAccent: '#fbbf24',
    placeholderLabel: 'DEVOURER',
    portrait: {
      sx: 108,
      sy: 26,
      sw: 96,
      sh: 96,
      accent: '#e879f9',
      bg: 'radial-gradient(circle at 50% 35%, #4a1259 0%, #13061c 78%)',
      pixelated: false,
    },
    animations: {
      idle: { row: 0, startCol: 0, count: 4, fps: 3 },
      walk: { row: 0, startCol: 0, count: 4, fps: 5 },
    },
  },

  tileset_forest: {
    path: 'assets/tilesets/forgotten-forest.png',
    tileSize: 64,
    placeholderLabel: 'TILESET',
  },

  tileset_valley: {
    path: 'assets/tilesets/dynamic-valley.png',
    tileSize: 128,
    placeholderLabel: 'VALLEY',
  },

  menu_backdrop: {
    path: 'assets/maps/menu-backdrop.png',
    frameWidth: 1376,
    frameHeight: 768,
    placeholderLabel: 'MENU BG',
  },

  menu_props: {
    path: 'assets/ui/menu-props.png',
    frameWidth: 320,
    frameHeight: 256,
    placeholderLabel: 'PROPS',
    animations: {
      cloud:          { frames: [{ x: 0,   y: 0, w: 320, h: 160 }], fps: 1 },
      mushroom:       { frames: [{ x: 320, y: 0, w: 128, h: 128 }], fps: 1 },
      banner_kingdom: { frames: [{ x: 448, y: 0, w: 192, h: 256 }], fps: 1 },
      banner_corrupt: { frames: [{ x: 640, y: 0, w: 192, h: 256 }], fps: 1 },
      bird:           { frames: [{ x: 832, y: 0, w: 128, h: 96  }], fps: 1 },
    },
  },

  menu_title_plaque: {
    path: 'assets/ui/menu-title-plaque.png',
    frameWidth: 900,
    frameHeight: 400,
    placeholderLabel: 'PLAQUE',
  },

  menu_signpost_pole: {
    path: 'assets/ui/menu-signpost-pole.png',
    frameWidth: 180,
    frameHeight: 780,
    placeholderLabel: 'POST',
  },

  menu_sign_plank: {
    path: 'assets/ui/menu-sign-plank.png',
    frameWidth: 540,
    frameHeight: 162,
    placeholderLabel: 'SIGN',
  },

  ui_memory_core: {
    path: 'assets/ui/memory-core.png',
    frameWidth: 64,
    frameHeight: 64,
    placeholderColor: '#fbbf24',
    placeholderAccent: '#38bdf8',
    placeholderLabel: 'CORE',
    animations: {
      idle: { row: 0, startCol: 0, count: 2, fps: 3 },
    },
  },

  ui_code_shrine: {
    path: 'assets/ui/code-shrine.png',
    frameWidth: 96,
    frameHeight: 96,
    placeholderColor: '#38bdf8',
    placeholderAccent: '#34d399',
    placeholderLabel: 'SHRINE',
    animations: {
      inactive:  { row: 0, startCol: 0, count: 1, fps: 1 },
      activated: { row: 0, startCol: 1, count: 1, fps: 1 },
    },
  },

  ui_heal_spring: {
    path: 'assets/ui/heal-spring.png',
    frameWidth: 96,
    frameHeight: 96,
    placeholderColor: '#34d399',
    placeholderAccent: '#ecfdf5',
    placeholderLabel: 'HEAL',
    animations: {
      idle: { row: 0, startCol: 0, count: 2, fps: 2.5 },
    },
  },

  ui_portal: {
    path: 'assets/ui/digital-portal.png',
    frameWidth: 256,
    frameHeight: 256,
    placeholderColor: '#34d399',
    placeholderAccent: '#38bdf8',
    placeholderLabel: 'PORTAL',
    animations: {
      idle: { row: 0, startCol: 0, count: 4, fps: 6 },
    },
  },

  fx_code_slash: {
    path: 'assets/effects/code-slash.png',
    frameWidth: 32,
    frameHeight: 32,
    placeholderColor: '#34d399',
    placeholderAccent: '#38bdf8',
    placeholderLabel: 'FX',
    animations: {
      slash: { row: 0, startCol: 0, count: 4, fps: 12 },
    },
  },
};
