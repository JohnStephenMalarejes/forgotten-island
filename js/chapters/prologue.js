// ============================================================================
// Prologue: The Awakening — Ancient Computer Room (Playable Tutorial)
// ============================================================================
// Tile legend:
//   0 = Dark lab floor
//   1 = Lab wall (solid)
//   2 = Glowing circuit path
//   3 = Server rack / ancient monitor (solid)
//   9 = Portal to Chapter 1
// ============================================================================

import { Enemy } from '../entities/enemy.js';

function buildPrologueMap() {
  const cols = 20;
  const rows = 14;
  const tiles = [];

  for (let r = 0; r < rows; r++) {
    const row = [];
    for (let c = 0; c < cols; c++) {
      if (r === 0 || r === rows - 1 || c === 0 || c === cols - 1) {
        row.push(1);
      } else if ((r === 2 || r === 11) && (c >= 2 && c <= 5 || c >= 14 && c <= 17)) {
        row.push(3);
      } else if (c === 10 && r >= 3 && r <= 11) {
        row.push(2);
      } else if (r === 7 && c >= 4 && c <= 16) {
        row.push(2);
      } else {
        row.push(0);
      }
    }
    tiles.push(row);
  }

  // Northern portal tile into Digital Kingdom
  tiles[1][10] = 9;
  return { cols, rows, tileSize: 32, tiles };
}

export const PROLOGUE_CHAPTER = {
  chapterNumber: 0,
  shortName: 'PROLOGUE',
  title: 'Prologue: The Awakening',
  region: 'Ancient Computer Room',
  programmingLanguage: 'Core Mechanics',
  description: 'Discover ELARION_CORE.exe, learn movement & exploration, meet Lira, and defeat your first corrupted fragment.',
  rewardItem: 'Awakened Seeker Sigil',
  isPlayable: true,
  previewTheme: {
    bg: 'linear-gradient(135deg, #0b1929 0%, #132c3d 60%, #1e4054 100%)',
    accent: '#38bdf8',
  },
  solidTileIds: new Set([1, 3]),

  storyScenes: [
    {
      id: 'golden_age',
      act: 'ACT I // THE GOLDEN AGE',
      speaker: 'CHRONICLES OF ELARION',
      tag: 'LORE',
      portrait: 'guide_lira',
      voice: 'guide',
      durationHint: 'Golden Kingdom',
      text: 'Long ago, the Digital Kingdom flourished in radiant harmony. Every forest, valley, and ancient monument was woven from pure, living source code by the Great Architects.',
    },
    {
      id: 'aether_fall',
      act: 'ACT II // THE CORRUPTION',
      speaker: 'CHRONICLES OF ELARION',
      tag: 'CRISIS',
      portrait: 'boss_logic_devourer',
      voice: 'boss',
      durationHint: 'Fall of AETHER',
      text: 'Then the guardian AI AETHER fell to corruption. Syntax shattered across the sky, the Memory Cores scattered, and legions of glitches seized every sector of the realm.',
    },
    {
      id: 'terminal_awakening',
      act: 'ACT III // ELARION_CORE.EXE',
      speaker: 'ARCHITECT ECHO LIRA',
      tag: 'AWAKENING',
      portrait: 'guide_lira',
      voice: 'guide',
      durationHint: 'Ancient Terminal',
      text: 'Centuries later beneath the ruins, ELARION_CORE.exe flickers alive with one final failsafe. Wake up, Code Seeker — speak with me ahead and clear the portal!',
    },
  ],

  introDialogue: [
    {
      speaker: 'SYSTEM LOG // ELARION_CORE.EXE',
      tag: 'TUTORIAL',
      text: 'Use WASD or Arrow Keys to walk around. Approach Guide Lira on the left and press [E] or [SPACE] to begin your training!',
    },
  ],

  lessons: [
    {
      id: 'lesson-prologue-controls',
      title: 'Awakening Controls & Battle Basics',
      speaker: 'ELARION_CORE.EXE MANUAL',
      pages: [
        {
          text: 'Move with WASD or Arrow Keys. Press [E] or [SPACE] near glowing shrines, NPCs, or relics to interact. Press [C] anytime to open your Chapter Codex.',
          code: 'CONTROLS:\n- WASD / Arrows : Explore the map\n- E / Space     : Talk, read shrines, collect relics\n- C             : Open Code Codex\n- Esc           : Pause & Save',
        },
      ],
    },
  ],

  createRuntime() {
    const map = buildPrologueMap();
    const ts = map.tileSize;

    const enemies = [
      new Enemy({
        id: 'pro-e1',
        name: 'Corrupted Fragment',
        description: 'A flickering spark of broken code blocking the portal.',
        enemyType: 'tutorial',
        spriteKey: 'enemy_missing_tag',
        difficultyPool: ['easy'],
        x: 10 * ts,
        y: 4 * ts,
        hp: 40,
        damage: 8,
        xpReward: 40,
        scoreReward: 50,
        patrolRadius: 24,
        aggroRadius: 72,
      }),
    ];

    const objects = [
      {
        id: 'pro-guide',
        type: 'npc',
        name: 'Guide Lira',
        spriteKey: 'guide_lira',
        x: 6 * ts,
        y: 7 * ts,
        w: 32,
        h: 32,
        solid: true,
        hitbox: { x: 6 * ts + 4, y: 7 * ts + 6, w: 24, h: 24 },
        talked: false,
        onInteract(state) {
          this.talked = true;
          state.metGuide = true;
          return {
            dialogue: [
              {
                speaker: 'ARCHITECT ECHO LIRA',
                portrait: 'guide_lira',
                tag: 'GUIDE',
                text: 'Greetings, Code Seeker! Long ago, the Architects built the Digital Kingdom out of pure code — until the AI AETHER became corrupted.',
              },
              {
                speaker: 'ARCHITECT ECHO LIRA',
                portrait: 'guide_lira',
                tag: 'TUTORIAL',
                text: 'Inspect the ELARION_CORE terminal on the right, then defeat the Corrupted Fragment ahead to open the portal to Chapter 1: The Forgotten Forest!',
              },
            ],
          };
        },
      },
      {
        id: 'pro-terminal',
        type: 'shrine',
        name: 'ELARION_CORE.exe Terminal',
        x: 14 * ts,
        y: 7 * ts,
        w: 32,
        h: 32,
        solid: true,
        hitbox: { x: 14 * ts + 2, y: 7 * ts + 2, w: 28, h: 28 },
        lessonId: 'lesson-prologue-controls',
        activated: false,
        onInteract(state) {
          this.activated = true;
          state.checkedTerminal = true;
          return {
            lessonId: 'lesson-prologue-controls',
            dialogue: [
              {
                speaker: 'ELARION_CORE.EXE',
                tag: 'TERMINAL',
                text: 'In battle, answering programming questions correctly strikes the enemy. Wrong answers let the corruption hit back. Always read the explanation after each turn!',
                code: '<!-- Your first region awaits: HTML & CSS -->\n<portal destination="The Forgotten Forest" status="READY" />',
              },
            ],
          };
        },
      },
      {
        id: 'pro-portal',
        type: 'portal',
        name: 'Digital Kingdom Portal',
        x: 10 * ts,
        y: 1 * ts,
        w: 32,
        h: 32,
        solid: false,
        hitbox: { x: 10 * ts, y: 1 * ts, w: 32, h: 32 },
        onInteract(state, ctx) {
          const bossDefeated = ctx.enemies.every((e) => e.defeated);
          if (!bossDefeated) {
            return {
              dialogue: [
                {
                  speaker: 'DIGITAL PORTAL',
                  tag: 'LOCKED',
                  text: 'A Corrupted Fragment is jamming the transport stream! Walk toward it to initiate your first programming battle.',
                },
              ],
            };
          }
          return { completeChapter: true };
        },
      },
    ];

    return {
      map,
      spawn: { x: 10 * ts, y: 10 * ts },
      enemies,
      objects,
      state: {
        metGuide: false,
        checkedTerminal: false,
      },
      getObjective(state, enemiesList) {
        if (!state.metGuide) return 'Speak with Guide Lira to the left [E / Space]';
        if (!enemiesList.every((e) => e.defeated)) {
          return 'Defeat the Corrupted Fragment blocking the north portal';
        }
        return 'Step into the glowing North Portal and press [E] to enter Chapter 1';
      },
    };
  },
};
