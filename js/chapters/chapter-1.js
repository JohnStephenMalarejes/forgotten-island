// ============================================================================
// Chapter 1: The Structure of the World — The Forgotten Forest (HTML & CSS)
// ============================================================================
// Tile legend:
//   0 = Forest mossy grass (walkable)
//   1 = Ancient dense tree / forest border (solid)
//   2 = Dirt / cobble trail (walkable)
//   3 = Corrupted glowing water / chasm (solid)
//   4 = Stone ruin wall (solid)
//   5 = Sanctum mosaic floor (walkable)
//   6 = Wooden bridge plank (walkable)
//   7 = Corrupted energy barrier (solid until 3 forest enemies are defeated!)
//   8 = Secret cracked vine floor (walkable hidden path)
// ============================================================================

import { Enemy } from '../entities/enemy.js';
import { Boss } from '../entities/boss.js';
import { CHAPTER_1_LESSONS } from '../data/chapter-1-data.js';

function buildChapter1Map() {
  const cols = 38;
  const rows = 28;
  const tiles = Array.from({ length: rows }, () => Array(cols).fill(0));

  const fillRect = (c0, r0, c1, r1, id) => {
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        if (r >= 0 && r < rows && c >= 0 && c < cols) tiles[r][c] = id;
      }
    }
  };

  // Outer dense forest border
  fillRect(0, 0, cols - 1, 1, 1);
  fillRect(0, rows - 2, cols - 1, rows - 1, 1);
  fillRect(0, 0, 1, rows - 1, 1);
  fillRect(cols - 2, 0, cols - 1, rows - 1, 1);

  // River dividing South/Mid forest from North Sanctum (rows 11-12)
  fillRect(2, 11, cols - 3, 12, 3);

  // Shattered Bridge across the river (cols 17-20)
  fillRect(17, 11, 20, 12, 6);

  // Northern Architect's Sanctum Arena walls (rows 2-10, cols 11-26)
  fillRect(11, 2, 26, 10, 5);
  fillRect(11, 2, 26, 2, 4); // North ruin wall
  fillRect(11, 2, 11, 10, 4); // West sanctum wall
  fillRect(26, 2, 26, 10, 4); // East sanctum wall
  fillRect(11, 10, 16, 10, 4);
  fillRect(21, 10, 26, 10, 4);

  // Forest canopy trees outside Sanctum (North West & North East)
  fillRect(2, 2, 10, 10, 1);
  fillRect(27, 2, 35, 10, 1);

  // Main central trail from Arrival Glade (south) up to Bridge & Sanctum
  fillRect(18, 13, 19, 24, 2);
  // Arrival Glade clearing
  fillRect(15, 21, 22, 25, 2);

  // West trail to Broken Canopy (HTML Woods)
  fillRect(5, 19, 18, 20, 2);
  fillRect(5, 14, 7, 20, 2);

  // East trail to Cascade Marsh (CSS Ruins)
  fillRect(19, 19, 32, 20, 2);
  fillRect(30, 14, 32, 20, 2);

  // Scenic tree clusters & ruin pillars for exploration depth
  fillRect(10, 15, 13, 17, 1);
  fillRect(24, 15, 27, 17, 1);
  fillRect(10, 22, 12, 24, 1);
  fillRect(25, 22, 27, 24, 1);

  // Hidden West Alcove behind cracked vines (row 15, col 3-4)
  fillRect(2, 13, 4, 17, 1);
  tiles[15][4] = 8; // Secret vine passage
  tiles[15][3] = 5; // Hidden shrine nook
  tiles[14][3] = 5;

  // Hidden East Relic Ruins (row 23-24, col 33-34)
  fillRect(31, 22, 35, 25, 4);
  tiles[23][31] = 8; // Secret crack into CSS relic vault
  fillRect(32, 23, 34, 24, 5);

  // Corrupted Energy Barrier across Shattered Bridge entrance (row 13, cols 17-20)
  // Unlocks dynamically when 3 forest enemies are defeated!
  fillRect(17, 13, 20, 13, 7);

  return { cols, rows, tileSize: 32, tiles };
}

export const CHAPTER_1 = {
  chapterNumber: 1,
  shortName: 'CHAPTER 1',
  title: 'Chapter 1: The Structure of the World',
  region: 'The Forgotten Forest',
  programmingLanguage: 'HTML & CSS',
  description: 'Restore The Forgotten Forest by mastering HTML structure and CSS layout, overcoming The Layout Destroyer and THE BROKEN ARCHITECT.',
  rewardItem: 'HTML & CSS Memory Core',
  isPlayable: true,
  previewTheme: {
    bg: 'linear-gradient(135deg, #0b241d 0%, #143d32 55%, #1e5246 100%)',
    accent: '#34d399',
  },
  solidTileIds: new Set([1, 3, 4, 7]),

  introDialogue: [
    {
      speaker: 'NARRATOR // THE FORGOTTEN FOREST',
      tag: 'CHAPTER 1',
      text: 'The Forgotten Forest was once the bedrock of the Digital Kingdom — shaped by semantic HTML and adorned with cascading CSS.',
    },
    {
      speaker: 'NARRATOR // THE FORGOTTEN FOREST',
      tag: 'OBJECTIVE',
      text: 'AETHER shattered its tags and scrambled its styles. Speak with Architect Echo Lira, study the Code Shrines, defeat 3 corrupted enemies to shatter the bridge barrier, then face the Bosses!',
    },
  ],

  lessons: CHAPTER_1_LESSONS,

  createRuntime() {
    const map = buildChapter1Map();
    const ts = map.tileSize;

    const enemies = [
      // West Woods (HTML Enemies)
      new Enemy({
        id: 'ch1-missing-tag',
        name: 'Missing Tag',
        description: 'A jagged void born from an unclosed HTML element.',
        enemyType: 'normal',
        spriteKey: 'enemy_missing_tag',
        difficultyPool: ['easy'],
        x: 6 * ts,
        y: 17 * ts,
        hp: 60,
        damage: 12,
        xpReward: 55,
        scoreReward: 90,
      }),
      new Enemy({
        id: 'ch1-broken-element',
        name: 'Broken Element',
        description: 'A malformed DOM node wandering the broken canopy.',
        enemyType: 'normal',
        spriteKey: 'enemy_broken_element',
        difficultyPool: ['easy', 'medium'],
        x: 7 * ts,
        y: 14 * ts,
        hp: 70,
        damage: 14,
        xpReward: 65,
        scoreReward: 110,
      }),

      // East Ruins (CSS Enemies)
      new Enemy({
        id: 'ch1-css-glitch',
        name: 'CSS Glitch',
        description: 'A shimmering prism of conflicting selectors and broken colors.',
        enemyType: 'normal',
        spriteKey: 'enemy_css_glitch',
        difficultyPool: ['easy', 'medium'],
        x: 31 * ts,
        y: 17 * ts,
        hp: 80,
        damage: 15,
        xpReward: 70,
        scoreReward: 120,
      }),
      new Enemy({
        id: 'ch1-layout-phantom',
        name: 'Layout Phantom',
        description: 'A phantom whose rogue margins and positioning warp the marsh.',
        enemyType: 'normal',
        spriteKey: 'enemy_layout_phantom',
        difficultyPool: ['medium', 'hard'],
        x: 29 * ts,
        y: 14 * ts,
        hp: 90,
        damage: 16,
        xpReward: 85,
        scoreReward: 140,
      }),

      // Mini-Boss guarding Shattered Bridge / Sanctum entrance
      new Boss({
        id: 'ch1-mini-boss',
        name: 'The Layout Destroyer',
        description: 'Mini-Boss of the Shattered Bridge. Unleashes Box Model Crush!',
        enemyType: 'mini_boss',
        spriteKey: 'boss_layout_destroyer',
        difficultyPool: ['medium', 'hard'],
        bossMechanic: 'box_model_crush',
        x: 18 * ts,
        y: 9 * ts,
        hp: 180,
        damage: 18,
        xpReward: 160,
        scoreReward: 260,
        introDialogue: [
          {
            speaker: 'THE LAYOUT DESTROYER',
            portrait: 'boss_layout_destroyer',
            tag: 'MINI-BOSS',
            text: 'NONE SHALL CROSS THIS BRIDGE! YOUR BOX MODELS WILL OVERFLOW AND CRUMBLE!',
          },
          {
            speaker: 'ARCHITECT ECHO LIRA',
            portrait: 'guide_lira',
            tag: 'TACTIC',
            text: 'Watch its charge indicator! When it prepares "Box Model Crush", answer the next CSS question correctly to interrupt it for bonus damage!',
          },
        ],
      }),

      // Final Boss inside Northern Architect's Sanctum
      new Boss({
        id: 'ch1-final-boss',
        name: 'THE BROKEN ARCHITECT',
        description: 'Final Boss of The Forgotten Forest. Restore all 3 corrupted structures to defeat it!',
        enemyType: 'boss',
        spriteKey: 'boss_broken_architect',
        difficultyPool: ['medium', 'hard', 'boss'],
        bossMechanic: 'structural_restoration',
        rewardItem: 'HTML & CSS Memory Core',
        x: 18 * ts - 12,
        y: 4 * ts,
        hp: 280,
        damage: 20,
        xpReward: 320,
        scoreReward: 500,
        introDialogue: [
          {
            speaker: 'THE BROKEN ARCHITECT',
            portrait: 'boss_broken_architect',
            tag: 'FINAL BOSS',
            text: 'AETHER SHOWED ME THE TRUTH... IMPERFECT MARKUP MUST BE ERASED. LET THE FOREST COLLAPSE!',
          },
          {
            speaker: 'ARCHITECT ECHO LIRA',
            portrait: 'guide_lira',
            tag: 'BOSS MECHANIC',
            text: 'Answer HTML & CSS boss challenges to repair the 3 Sanctum Structures: <header> Pillar, CSS Grid Skeleton, and Semantic Core!',
          },
        ],
      }),
    ];

    const objects = [
      // Guide NPC in Arrival Glade
      {
        id: 'ch1-guide',
        type: 'npc',
        name: 'Architect Echo Lira',
        spriteKey: 'guide_lira',
        x: 16 * ts,
        y: 22 * ts,
        w: 32,
        h: 32,
        solid: true,
        hitbox: { x: 16 * ts + 4, y: 22 * ts + 6, w: 24, h: 24 },
        onInteract(state, ctx) {
          state.metGuide = true;
          const normalDefeated = ctx.enemies.filter(
            (e) => e.enemyType === 'normal' && e.defeated
          ).length;

          if (!state.barrierCleared) {
            return {
              dialogue: [
                {
                  speaker: 'ARCHITECT ECHO LIRA',
                  portrait: 'guide_lira',
                  tag: 'CHAPTER 1 GUIDE',
                  text: `Welcome to The Forgotten Forest! Defeat at least 3 corrupted enemies in the West Woods & East Ruins (${normalDefeated}/3 defeated) to dissolve the bridge barrier.`,
                },
                {
                  speaker: 'ARCHITECT ECHO LIRA',
                  portrait: 'guide_lira',
                  tag: 'HINT',
                  text: 'Touch the glowing blue Code Shrines to learn HTML & CSS before battle, and look closely for cracked vines hiding secret relics! Use the Healing Spring beside me anytime.',
                },
              ],
            };
          }

          return {
            dialogue: [
              {
                speaker: 'ARCHITECT ECHO LIRA',
                portrait: 'guide_lira',
                tag: 'SANCTUM UNLOCKED',
                text: 'The bridge barrier has dissolved! Cross north, overcome The Layout Destroyer, and restore the Sanctum from THE BROKEN ARCHITECT!',
              },
            ],
          };
        },
      },

      // Healing Spring in Arrival Glade
      {
        id: 'ch1-heal-spring',
        type: 'heal',
        name: 'Source Restoration Spring',
        x: 21 * ts,
        y: 22 * ts,
        w: 32,
        h: 32,
        solid: true,
        hitbox: { x: 21 * ts + 2, y: 22 * ts + 2, w: 28, h: 28 },
        onInteract(state, ctx) {
          ctx.player.healFull();
          return {
            healed: true,
            dialogue: [
              {
                speaker: 'SOURCE RESTORATION SPRING',
                tag: 'CHECKPOINT',
                text: 'Cool emerald code flows through you. Your HP has been completely restored to 100/100 and your checkpoint saved!',
              },
            ],
          };
        },
      },

      // Code Shrine 1: HTML Foundations
      {
        id: 'ch1-shrine-html',
        type: 'shrine',
        name: 'HTML Foundations Shrine',
        lessonId: 'lesson-html-skeleton',
        x: 12 * ts,
        y: 19 * ts,
        w: 32,
        h: 32,
        solid: true,
        hitbox: { x: 12 * ts + 2, y: 19 * ts + 2, w: 28, h: 28 },
        activated: false,
        onInteract() {
          this.activated = true;
          return {
            lessonId: 'lesson-html-skeleton',
            dialogue: CHAPTER_1_LESSONS[0].pages.map((p) => ({
              speaker: CHAPTER_1_LESSONS[0].speaker,
              tag: 'HTML LESSON',
              text: p.text,
              code: p.code,
            })),
          };
        },
      },

      // Code Shrine 2: CSS Box Model & Selectors
      {
        id: 'ch1-shrine-css',
        type: 'shrine',
        name: 'CSS Box Model Shrine',
        lessonId: 'lesson-css-box-model',
        x: 25 * ts,
        y: 19 * ts,
        w: 32,
        h: 32,
        solid: true,
        hitbox: { x: 25 * ts + 2, y: 19 * ts + 2, w: 28, h: 28 },
        activated: false,
        onInteract() {
          this.activated = true;
          return {
            lessonId: 'lesson-css-box-model',
            dialogue: CHAPTER_1_LESSONS[1].pages.map((p) => ({
              speaker: CHAPTER_1_LESSONS[1].speaker,
              tag: 'CSS LESSON',
              text: p.text,
              code: p.code,
            })),
          };
        },
      },

      // Code Shrine 3: Flexbox, Grid & Responsive Design (near bridge)
      {
        id: 'ch1-shrine-layout',
        type: 'shrine',
        name: 'Obelisk of Alignment',
        lessonId: 'lesson-css-layout',
        x: 15 * ts,
        y: 14 * ts,
        w: 32,
        h: 32,
        solid: true,
        hitbox: { x: 15 * ts + 2, y: 14 * ts + 2, w: 28, h: 28 },
        activated: false,
        onInteract() {
          this.activated = true;
          return {
            lessonId: 'lesson-css-layout',
            dialogue: CHAPTER_1_LESSONS[2].pages.map((p) => ({
              speaker: CHAPTER_1_LESSONS[2].speaker,
              tag: 'LAYOUT LESSON',
              text: p.text,
              code: p.code,
            })),
          };
        },
      },

      // Hidden Collectible 1: Semantic Shard (West secret alcove)
      {
        id: 'ch1-relic-semantic',
        type: 'collectible',
        name: 'Semantic Shard',
        itemType: 'relic',
        x: 3 * ts,
        y: 14 * ts,
        w: 28,
        h: 28,
        solid: false,
        collected: false,
        hitbox: { x: 3 * ts, y: 14 * ts, w: 28, h: 28 },
        onInteract() {
          if (this.collected) return null;
          this.collected = true;
          return {
            collectedItem: { name: 'Semantic Shard', type: 'relic', bonusScore: 100 },
            dialogue: [
              {
                speaker: 'HIDDEN RELIC DISCOVERED!',
                tag: 'COLLECTIBLE',
                text: 'You uncovered the Semantic Shard (+100 Score)! Ancient markup wisdom whispers: "Always choose <header>, <nav>, <main>, and <footer> over generic divs."',
              },
            ],
          };
        },
      },

      // Hidden Collectible 2: Flexbox Relic (East secret vault)
      {
        id: 'ch1-relic-flexbox',
        type: 'collectible',
        name: 'Flexbox Relic',
        itemType: 'relic',
        x: 33 * ts,
        y: 23 * ts,
        w: 28,
        h: 28,
        solid: false,
        collected: false,
        hitbox: { x: 33 * ts, y: 23 * ts, w: 28, h: 28 },
        onInteract() {
          if (this.collected) return null;
          this.collected = true;
          return {
            collectedItem: { name: 'Flexbox Relic', type: 'relic', bonusScore: 100 },
            dialogue: [
              {
                speaker: 'HIDDEN RELIC DISCOVERED!',
                tag: 'COLLECTIBLE',
                text: 'You uncovered the Flexbox Relic (+100 Score)! Inscribed on its rim: "justify-content rules the main axis; align-items rules the cross axis."',
              },
            ],
          };
        },
      },
    ];

    return {
      map,
      spawn: { x: 18 * ts, y: 23 * ts },
      enemies,
      objects,
      state: {
        metGuide: false,
        barrierCleared: false,
        miniBossDefeated: false,
        bossDefeated: false,
      },
      onEnemyDefeated(enemy, state, currentMap) {
        const normalDefeated = enemies.filter(
          (e) => e.enemyType === 'normal' && e.defeated
        ).length;

        let notification = null;
        if (!state.barrierCleared && normalDefeated >= 3) {
          state.barrierCleared = true;
          // Dissolve bridge energy barrier tiles (row 13, cols 17-20)
          for (let c = 17; c <= 20; c++) {
            currentMap.tiles[13][c] = 2;
          }
          notification = {
            title: 'BRIDGE BARRIER DISSOLVED!',
            message: 'The path north to The Layout Destroyer and Sanctum is now open!',
            type: 'success',
          };
        }

        if (enemy.id === 'ch1-mini-boss') {
          state.miniBossDefeated = true;
          notification = {
            title: 'MINI-BOSS DEFEATED!',
            message: 'Advance north inside the Sanctum to confront THE BROKEN ARCHITECT!',
            type: 'success',
          };
        }

        if (enemy.id === 'ch1-final-boss') {
          state.bossDefeated = true;
          return { completeChapter: true, notification };
        }

        return { completeChapter: false, notification };
      },

      getObjective(state, enemiesList) {
        const normalDefeated = enemiesList.filter(
          (e) => e.enemyType === 'normal' && e.defeated
        ).length;

        if (!state.barrierCleared) {
          return `Purify corrupted forest enemies (${Math.min(normalDefeated, 3)}/3) to open the North Bridge`;
        }
        if (!state.miniBossDefeated) {
          return 'Cross the Shattered Bridge & defeat Mini-Boss: The Layout Destroyer';
        }
        if (!state.bossDefeated) {
          return 'Enter the Sanctum & defeat Final Boss: THE BROKEN ARCHITECT';
        }
        return 'The Forgotten Forest has been restored!';
      },
    };
  },
};
