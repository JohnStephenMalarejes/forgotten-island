// ============================================================================
// Chapter 2: The Engine of Creation — The Dynamic Valley (PHP & Bootstrap)
// ============================================================================
// 44x26 Winding Canyon Valley Layout (West -> East):
//   - Far West:  Sunlit Valley Trailhead (Spawn, Guide Lira, Heal Spring)
//                + 2 Hidden Cliffside Caves (NW & SW)
//   - Center:    Lush Valley Basin split by a Turquoise River Lagoon
//                * North Canyon Ridge — PHP Script Gorge (Variable Thief, Loop Creature)
//                * South Meadow Terrace — Bootstrap Ruins (Function Phantom, Form Corruptor)
//   - East Gap:  Winding Valley River Gorge + Logic Gate Barrier + Canyon Bridge
//   - Far East:  Cliffside Valley Temple (Mini-Boss Terrace -> Throne Overlook)
//
// Tile legend (matches assets/tilesets/dynamic-valley.png):
//   0 = Sunlit valley meadow grass (walkable)
//   1 = Steep rocky canyon cliff wall (solid)
//   2 = Sandstone & cobble valley trail (walkable)
//   3 = Sparkling turquoise valley river / lagoon (solid)
//   4 = Ancient cliffside stone ruin wall (solid)
//   5 = Sunlit sandstone & indigo temple mosaic floor (walkable)
//   6 = Timber & iron canyon bridge (walkable)
//   7 = Corrupted logic barrier gate (solid until 3 valley enemies are defeated!)
//   8 = Mossy canyon cliff crevice (walkable secret passage)
// ============================================================================

import { Enemy } from '../entities/enemy.js';
import { Boss } from '../entities/boss.js';
import { CHAPTER_2_LESSONS } from '../data/chapter-2-data.js';

function buildChapter2Map() {
  const cols = 44;
  const rows = 26;
  // Fill entire valley canvas with lush valley meadow grass (0)
  const tiles = Array.from({ length: rows }, () => Array(cols).fill(0));

  const fillRect = (c0, r0, c1, r1, id) => {
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        if (r >= 0 && r < rows && c >= 0 && c < cols) tiles[r][c] = id;
      }
    }
  };

  // -------------------------------------------------------------------------
  // 1. ORGANIC CANYON CLIFF RIDGES (outer valley walls with terraced edges)
  // -------------------------------------------------------------------------
  fillRect(0, 0, cols - 1, 1, 1);
  fillRect(0, rows - 2, cols - 1, rows - 1, 1);
  fillRect(0, 0, 1, rows - 1, 1);
  fillRect(cols - 2, 0, cols - 1, rows - 1, 1);

  // Sculpted rocky valley cliffs pinching the western entrance & corners
  fillRect(2, 2, 10, 8, 1);
  fillRect(2, 18, 10, 23, 1);
  fillRect(10, 2, 12, 3, 1);
  fillRect(24, 2, 27, 3, 1);
  fillRect(10, 22, 12, 23, 1);
  fillRect(24, 22, 27, 23, 1);
  // Natural canyon rock outcrops framing the valley floor
  fillRect(2, 9, 3, 10, 1);
  fillRect(2, 16, 3, 17, 1);

  // -------------------------------------------------------------------------
  // 2. FAR WEST: Valley Trailhead Meadow + 2 Hidden Cliffside Caves
  // -------------------------------------------------------------------------
  fillRect(4, 10, 10, 16, 0); // Meadow clearing
  fillRect(4, 11, 9, 15, 2);  // Sandstone trailhead clearing
  fillRect(5, 12, 8, 14, 5);  // Ancient valley arrival stone pad

  // Hidden North-West Cliff Cave (secret crevice at col 9, row 5)
  fillRect(3, 3, 9, 7, 1);
  fillRect(4, 4, 7, 6, 5);
  tiles[5][8] = 2;
  tiles[5][9] = 8; // Mossy glowing canyon crevice
  tiles[5][10] = 2;

  // Hidden South-West Cliff Cave (secret crevice at col 9, row 20)
  fillRect(3, 18, 9, 22, 1);
  fillRect(4, 19, 7, 21, 5);
  tiles[20][8] = 2;
  tiles[20][9] = 8; // Mossy glowing canyon crevice
  tiles[20][10] = 2;

  // -------------------------------------------------------------------------
  // 3. CENTRAL VALLEY BASIN: Turquoise Lagoon, North Gorge & South Meadow
  // -------------------------------------------------------------------------
  // Winding trail eastward from Trailhead into Central Basin
  fillRect(10, 12, 14, 13, 2);

  // Winding valley ring trail looping around the Central Turquoise Lagoon
  fillRect(13, 8, 15, 17, 2);
  fillRect(13, 7, 23, 8, 2);
  fillRect(13, 17, 23, 18, 2);
  fillRect(21, 8, 23, 17, 2);

  // Organic Central Valley Lagoon (sparkling mountain water, id = 3)
  fillRect(16, 10, 20, 15, 3);
  tiles[10][16] = 0; // Rounded grassy riverbank corners
  tiles[10][20] = 0;
  tiles[15][16] = 0;
  tiles[15][20] = 0;
  // Ancient mossy valley boulders along the banks
  tiles[9][15] = 1;
  tiles[9][21] = 1;
  tiles[16][15] = 1;
  tiles[16][21] = 1;

  // North Canyon Ridge — PHP Script Gorge (cols 11..25, rows 2..7)
  fillRect(11, 4, 24, 5, 2); // Gorge sandstone path
  fillRect(17, 5, 19, 7, 2); // Path south to lagoon loop
  // Canyon rock pillars jutting from northern cliff
  fillRect(14, 2, 15, 3, 1);
  fillRect(21, 2, 22, 3, 1);

  // South Meadow Terrace — Bootstrap Ancient Ruins (cols 11..25, rows 18..23)
  fillRect(12, 19, 24, 22, 5); // Sunlit valley ruin terrace
  fillRect(17, 18, 19, 20, 2); // Path north to lagoon loop
  // Ancient valley stone ruins on south edge
  fillRect(14, 22, 15, 23, 4);
  fillRect(21, 22, 22, 23, 4);

  // Eastern Canyon Overlook leading to the River Bridge
  fillRect(23, 11, 27, 14, 2);
  // Canyon cliff walls flanking the gorge bridge approach
  fillRect(26, 2, 27, 9, 1);
  fillRect(26, 16, 27, 23, 1);
  tiles[10][26] = 4; // Ruined stone bridgehead pillar (north)
  tiles[15][26] = 4; // Ruined stone bridgehead pillar (south)

  // -------------------------------------------------------------------------
  // 4. WINDING VALLEY RIVER GORGE & CANYON BRIDGE (cols 28..29)
  // -------------------------------------------------------------------------
  fillRect(28, 2, 29, 23, 3); // Sparkling valley river running N-S through the gorge
  // Slight organic river bends north & south of the bridge
  fillRect(27, 2, 27, 5, 3);
  fillRect(30, 2, 30, 4, 3);
  fillRect(27, 20, 27, 23, 3);
  fillRect(30, 21, 30, 23, 3);

  // Timber & Iron Valley Canyon Bridge (cols 28..29, rows 11..14)
  fillRect(28, 11, 29, 14, 6);

  // Corrupted Logic Gate Barrier sealing the bridge approach (col 27, rows 11..14)
  // Dissolves when 3 normal enemies in the Valley are defeated!
  fillRect(27, 11, 27, 14, 7);

  // -------------------------------------------------------------------------
  // 5. FAR EAST: Cliffside Valley Temple (Mini-Boss Terrace -> Throne Overlook)
  // -------------------------------------------------------------------------
  // Outer eastern canyon rock ridge framing the temple plateau
  fillRect(30, 2, 41, 23, 1);
  // Ancient stone temple perimeter walls inside the canyon cliffs
  fillRect(30, 7, 35, 18, 4);
  fillRect(35, 3, 41, 22, 4);

  // Outer Chamber: Cliffside Gatehouse Terrace (cols 30..34, rows 8..17)
  fillRect(30, 8, 34, 17, 2);
  fillRect(31, 9, 33, 16, 5);

  // Temple Archway between Antechamber and Throne Plateau (col 35, rows 11..14)
  fillRect(35, 11, 35, 14, 2);

  // Inner Chamber: Grand Valley Throne Plateau (cols 36..40, rows 4..21)
  fillRect(36, 4, 40, 21, 5);
  fillRect(36, 11, 40, 14, 2); // Central sunlit stone aisle
  // Carved temple pillars
  tiles[6][37] = 4;
  tiles[6][39] = 4;
  tiles[19][37] = 4;
  tiles[19][39] = 4;

  return { cols, rows, tileSize: 32, tiles };
}

export const CHAPTER_2 = {
  chapterNumber: 2,
  shortName: 'CHAPTER 2',
  title: 'Chapter 2: The Engine of Creation',
  region: 'The Dynamic Valley',
  programmingLanguage: 'PHP & Bootstrap',
  description:
    'Journey through The Dynamic Valley to rebuild server-side PHP logic, form handling, and responsive Bootstrap grids. Face The Infinite Loop and THE LOGIC DEVOURER.',
  rewardItem: 'PHP & Bootstrap Memory Core',
  isPlayable: true,
  previewTheme: {
    bg: 'linear-gradient(135deg, #271b45 0%, #3b3169 52%, #2b6b6b 100%)',
    accent: '#a78bfa',
  },
  solidTileIds: new Set([1, 3, 4, 7]),

  introDialogue: [
    {
      speaker: 'NARRATOR // THE DYNAMIC VALLEY',
      tag: 'CHAPTER 2',
      text: 'Beyond The Forgotten Forest opens The Dynamic Valley — a sunlit canyon of terraced ruins and turquoise rivers where server-side PHP engines and responsive Bootstrap grids once powered the Digital Kingdom.',
    },
    {
      speaker: 'NARRATOR // THE DYNAMIC VALLEY',
      tag: 'OBJECTIVE',
      text: 'Speak with Architect Echo Lira at the West Trailhead, explore the North PHP Gorge & South Bootstrap Terrace, purify 3 corrupted enemies to shatter the River Bridge barrier, and storm the Eastern Cliff Temple!',
    },
  ],

  lessons: CHAPTER_2_LESSONS,

  createRuntime() {
    const map = buildChapter2Map();
    const ts = map.tileSize;

    const enemies = [
      // North Canyon Ridge — PHP Script Gorge
      new Enemy({
        id: 'ch2-variable-thief',
        name: 'Variable Thief',
        description: 'A hooded canyon rogue that strips $ signs and steals undeclared PHP variables.',
        enemyType: 'normal',
        spriteKey: 'enemy_variable_thief',
        difficultyPool: ['easy'],
        x: 17 * ts,
        y: 3 * ts,
        hp: 70,
        damage: 14,
        xpReward: 65,
        scoreReward: 100,
      }),
      new Enemy({
        id: 'ch2-loop-creature',
        name: 'Loop Creature',
        description: 'A spiraling arcane construct trapped in a runaway while-loop echoing through the gorge.',
        enemyType: 'normal',
        spriteKey: 'enemy_loop_creature',
        difficultyPool: ['easy', 'medium'],
        x: 23 * ts,
        y: 5 * ts,
        hp: 80,
        damage: 15,
        xpReward: 75,
        scoreReward: 120,
      }),

      // South Valley Meadow — Bootstrap Ruin Terrace
      new Enemy({
        id: 'ch2-function-phantom',
        name: 'Function Phantom',
        description: 'A spectral valley wraith that swallows return values and scrambles Bootstrap cards.',
        enemyType: 'normal',
        spriteKey: 'enemy_function_phantom',
        difficultyPool: ['easy', 'medium'],
        x: 17 * ts,
        y: 20 * ts,
        hp: 90,
        damage: 16,
        xpReward: 80,
        scoreReward: 130,
      }),
      new Enemy({
        id: 'ch2-form-corruptor',
        name: 'Form Corruptor',
        description: 'A corrupted crystal golem stalking the valley terrace for unsanitized $_POST forms.',
        enemyType: 'normal',
        spriteKey: 'enemy_form_corruptor',
        difficultyPool: ['medium', 'hard'],
        x: 23 * ts,
        y: 20 * ts,
        hp: 100,
        damage: 17,
        xpReward: 95,
        scoreReward: 150,
      }),

      // Mini-Boss guarding the Eastern Canyon Bridge Gatehouse
      new Boss({
        id: 'ch2-mini-boss',
        name: 'The Infinite Loop',
        description: 'Mini-Boss of the Valley Gorge Bridge. Traps travelers inside an endless execution cycle!',
        enemyType: 'mini_boss',
        spriteKey: 'boss_infinite_loop',
        difficultyPool: ['medium', 'hard'],
        bossMechanic: 'infinite_loop_trap',
        x: 32 * ts,
        y: 12 * ts,
        hp: 200,
        damage: 19,
        xpReward: 180,
        scoreReward: 290,
        introDialogue: [
          {
            speaker: 'THE INFINITE LOOP',
            portrait: 'boss_infinite_loop',
            tag: 'MINI-BOSS',
            text: 'WHILE (TRUE) { CONSUME($SEEKER); } — YOU WILL ECHO THROUGH THIS VALLEY FOR ETERNITY!',
          },
          {
            speaker: 'ARCHITECT ECHO LIRA',
            portrait: 'guide_lira',
            tag: 'TACTIC',
            text: 'Watch its cycle warning! When it charges "Infinite Loop Trap", answer the next PHP or Bootstrap question correctly to break the cycle for bonus damage!',
          },
        ],
      }),

      // Final Boss inside the Far-East Cliffside Valley Temple
      new Boss({
        id: 'ch2-final-boss',
        name: 'THE LOGIC DEVOURER',
        description: 'Final Boss of The Dynamic Valley. Restore all 3 Engine Pillars to defeat it!',
        enemyType: 'boss',
        spriteKey: 'boss_logic_devourer',
        difficultyPool: ['medium', 'hard', 'boss'],
        bossMechanic: 'engine_restoration',
        rewardItem: 'PHP & Bootstrap Memory Core',
        x: 38 * ts,
        y: 12 * ts - 12,
        hp: 320,
        damage: 21,
        xpReward: 360,
        scoreReward: 560,
        introDialogue: [
          {
            speaker: 'THE LOGIC DEVOURER',
            portrait: 'boss_logic_devourer',
            tag: 'FINAL BOSS',
            text: "DYNAMIC CODE IS CHAOS! THIS VALLEY'S FORMS, SCRIPTS, AND GRIDS SHALL ALL BE DEVOURED!",
          },
          {
            speaker: 'ARCHITECT ECHO LIRA',
            portrait: 'guide_lira',
            tag: 'BOSS MECHANIC',
            text: 'Answer PHP & Bootstrap boss challenges to restore all 3 Valley Engine Pillars: PHP Engine, Form Pipeline, and Bootstrap Grid!',
          },
        ],
      }),
    ];

    const objects = [
      // Guide NPC at West Valley Trailhead
      {
        id: 'ch2-guide',
        type: 'npc',
        name: 'Architect Echo Lira',
        spriteKey: 'guide_lira',
        x: 8 * ts,
        y: 11 * ts,
        w: 32,
        h: 32,
        solid: true,
        hitbox: { x: 8 * ts + 4, y: 11 * ts + 6, w: 24, h: 24 },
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
                  tag: 'CHAPTER 2 GUIDE',
                  text: `Welcome to The Dynamic Valley! Follow the paths around the Turquoise Lagoon to explore the North PHP Gorge & South Bootstrap Terrace. Purify 3 enemies (${normalDefeated}/3 defeated) to open the River Bridge.`,
                },
                {
                  speaker: 'ARCHITECT ECHO LIRA',
                  portrait: 'guide_lira',
                  tag: 'HINT',
                  text: 'Inspect all 3 Valley Code Shrines to master PHP, $_POST form security, MySQL prepared statements, and Bootstrap 5 grids. Watch the western canyon cliffs for glowing crevices hiding secret caves!',
                },
              ],
            };
          }

          return {
            dialogue: [
              {
                speaker: 'ARCHITECT ECHO LIRA',
                portrait: 'guide_lira',
                tag: 'BRIDGE UNLOCKED',
                text: 'The Canyon Barrier has dissolved! Cross the Eastern River Bridge, break The Infinite Loop in the Gatehouse Terrace, and defeat THE LOGIC DEVOURER inside the Cliffside Temple!',
              },
            ],
          };
        },
      },

      // Healing Spring in South-West Valley Meadow
      {
        id: 'ch2-heal-spring',
        type: 'heal',
        name: 'Source Restoration Spring',
        x: 6 * ts,
        y: 15 * ts,
        w: 32,
        h: 32,
        solid: true,
        hitbox: { x: 6 * ts + 2, y: 15 * ts + 2, w: 28, h: 28 },
        onInteract(state, ctx) {
          ctx.player.healFull();
          return {
            healed: true,
            dialogue: [
              {
                speaker: 'SOURCE RESTORATION SPRING',
                tag: 'CHECKPOINT',
                text: 'Cool mountain spring water infused with clean code restores your vitality. Your HP is 100/100 and your checkpoint has been saved!',
              },
            ],
          };
        },
      },

      // Code Shrine 1: PHP Core Engine (North-West Entrance to PHP Gorge)
      {
        id: 'ch2-shrine-php-core',
        type: 'shrine',
        name: 'PHP Core Forge Shrine',
        lessonId: 'lesson-php-core',
        x: 12 * ts,
        y: 6 * ts,
        w: 32,
        h: 32,
        solid: true,
        hitbox: { x: 12 * ts + 2, y: 6 * ts + 2, w: 28, h: 28 },
        activated: false,
        onInteract() {
          this.activated = true;
          return {
            lessonId: 'lesson-php-core',
            dialogue: CHAPTER_2_LESSONS[0].pages.map((p) => ({
              speaker: CHAPTER_2_LESSONS[0].speaker,
              tag: 'PHP LESSON',
              text: p.text,
              code: p.code,
            })),
          };
        },
      },

      // Code Shrine 2: PHP Functions, Forms & MySQL (South-West Entrance to Bootstrap Terrace)
      {
        id: 'ch2-shrine-php-data',
        type: 'shrine',
        name: 'Archive of Requests Shrine',
        lessonId: 'lesson-php-data',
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
            lessonId: 'lesson-php-data',
            dialogue: CHAPTER_2_LESSONS[1].pages.map((p) => ({
              speaker: CHAPTER_2_LESSONS[1].speaker,
              tag: 'PHP & MYSQL',
              text: p.text,
              code: p.code,
            })),
          };
        },
      },

      // Code Shrine 3: Bootstrap 5 Grid & Components (Eastern Gorge Overlook)
      {
        id: 'ch2-shrine-bootstrap',
        type: 'shrine',
        name: 'Bootstrap Valley Obelisk',
        lessonId: 'lesson-bootstrap-ui',
        x: 24 * ts,
        y: 10 * ts,
        w: 32,
        h: 32,
        solid: true,
        hitbox: { x: 24 * ts + 2, y: 10 * ts + 2, w: 28, h: 28 },
        activated: false,
        onInteract() {
          this.activated = true;
          return {
            lessonId: 'lesson-bootstrap-ui',
            dialogue: CHAPTER_2_LESSONS[2].pages.map((p) => ({
              speaker: CHAPTER_2_LESSONS[2].speaker,
              tag: 'BOOTSTRAP 5',
              text: p.text,
              code: p.code,
            })),
          };
        },
      },

      // Hidden Collectible 1: Server Script Shard (North-West Cliff Cave)
      {
        id: 'ch2-relic-php',
        type: 'collectible',
        name: 'Server Script Shard',
        itemType: 'relic',
        x: 5 * ts,
        y: 5 * ts,
        w: 28,
        h: 28,
        solid: false,
        collected: false,
        hitbox: { x: 5 * ts, y: 5 * ts, w: 28, h: 28 },
        onInteract() {
          if (this.collected) return null;
          this.collected = true;
          return {
            collectedItem: { name: 'Server Script Shard', type: 'relic', bonusScore: 100 },
            dialogue: [
              {
                speaker: 'HIDDEN VALLEY CAVE RELIC!',
                tag: 'COLLECTIBLE',
                text: 'You uncovered the Server Script Shard (+100 Score) inside the northern cliff cave! Inscribed inside: "Sanitize output with htmlspecialchars() and protect SQL with prepared statements."',
              },
            ],
          };
        },
      },

      // Hidden Collectible 2: Grid Blueprint Relic (South-West Cliff Cave)
      {
        id: 'ch2-relic-bootstrap',
        type: 'collectible',
        name: 'Grid Blueprint Relic',
        itemType: 'relic',
        x: 5 * ts,
        y: 20 * ts,
        w: 28,
        h: 28,
        solid: false,
        collected: false,
        hitbox: { x: 5 * ts, y: 20 * ts, w: 28, h: 28 },
        onInteract() {
          if (this.collected) return null;
          this.collected = true;
          return {
            collectedItem: { name: 'Grid Blueprint Relic', type: 'relic', bonusScore: 100 },
            dialogue: [
              {
                speaker: 'HIDDEN VALLEY CAVE RELIC!',
                tag: 'COLLECTIBLE',
                text: 'You uncovered the Grid Blueprint Relic (+100 Score) inside the southern canyon cave! Engraved on its rim: ".container -> .row -> .col-md-* builds 12 responsive columns across every viewport."',
              },
            ],
          };
        },
      },
    ];

    return {
      map,
      spawn: { x: 5 * ts, y: 12 * ts },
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
          // Dissolve Eastern River Bridge barrier tiles (col 27, rows 11-14)
          for (let r = 11; r <= 14; r++) {
            currentMap.tiles[r][27] = 2;
          }
          notification = {
            title: 'CANYON BARRIER DISSOLVED!',
            message: 'The Valley River Bridge east to The Infinite Loop and Cliffside Temple is now open!',
            type: 'success',
          };
        }

        if (enemy.id === 'ch2-mini-boss') {
          state.miniBossDefeated = true;
          notification = {
            title: 'MINI-BOSS DEFEATED!',
            message: 'Enter the Cliffside Temple east to confront THE LOGIC DEVOURER!',
            type: 'success',
          };
        }

        if (enemy.id === 'ch2-final-boss') {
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
          return `Purify corrupted valley enemies (${Math.min(normalDefeated, 3)}/3) to open the Eastern River Bridge`;
        }
        if (!state.miniBossDefeated) {
          return 'Cross the Valley River Bridge & defeat Mini-Boss: The Infinite Loop';
        }
        if (!state.bossDefeated) {
          return 'Enter the Cliffside Temple & defeat Final Boss: THE LOGIC DEVOURER';
        }
        return 'The Dynamic Valley has been restored!';
      },
    };
  },
};
