// ============================================================================
// Chapter Manager — Registry, Tile Renderer, Interactive Objects & World Loop
// ============================================================================
// Keeps the engine 100% chapter-agnostic: adding Chapter 2-7 only requires
// populating their respective chapter module and setting `isPlayable = true`.
// ============================================================================

import { PROLOGUE_CHAPTER } from './prologue.js';
import { CHAPTER_1 } from './chapter-1.js';
import { CHAPTER_2 } from './chapter-2.js';
import { CHAPTER_3 } from './chapter-3.js';
import { CHAPTER_4 } from './chapter-4.js';
import { CHAPTER_5 } from './chapter-5.js';
import { CHAPTER_6 } from './chapter-6.js';
import { FINAL_CHAPTER } from './final-chapter.js';
import { GAME_CONFIG } from '../config/game-config.js';
import { ASSETS_CONFIG } from '../config/assets-config.js';
import { CollisionSystem } from '../core/collision.js';

export const CHAPTER_REGISTRY = [
  PROLOGUE_CHAPTER,
  CHAPTER_1,
  CHAPTER_2,
  CHAPTER_3,
  CHAPTER_4,
  CHAPTER_5,
  CHAPTER_6,
  FINAL_CHAPTER,
];

export class ChapterManager {
  constructor() {
    this.activeDefinition = null;
    this.runtime = null;
    this.discoveredLessonIds = new Set();
  }

  getAllChapters() {
    return CHAPTER_REGISTRY;
  }

  getChapterDefinition(chapterNumber) {
    return CHAPTER_REGISTRY.find((c) => c.chapterNumber === chapterNumber) || null;
  }

  loadChapter(chapterNumber, player, camera) {
    const def = this.getChapterDefinition(chapterNumber);
    if (!def || !def.isPlayable || typeof def.createRuntime !== 'function') {
      return null;
    }

    this.activeDefinition = def;
    this.runtime = def.createRuntime();

    player.setPosition(this.runtime.spawn.x, this.runtime.spawn.y);
    const { cols, rows, tileSize } = this.runtime.map;
    camera.setWorldBounds(cols * tileSize, rows * tileSize);
    camera.follow(player.getCenter().x, player.getCenter().y, 1, true);

    return { definition: def, runtime: this.runtime };
  }

  getObjectiveText() {
    if (!this.runtime) return '';
    return this.runtime.getObjective(this.runtime.state, this.runtime.enemies);
  }

  getSolidObjects() {
    if (!this.runtime) return [];
    return this.runtime.objects.filter((o) => o.solid && !o.collected);
  }

  findNearbyInteractable(player) {
    if (!this.runtime) return null;
    const pc = player.getCenter();
    let best = null;
    let bestDist = GAME_CONFIG.PLAYER.INTERACT_RADIUS;

    for (const obj of this.runtime.objects) {
      if (obj.collected) continue;
      const ox = obj.x + obj.w / 2;
      const oy = obj.y + obj.h / 2;
      const d = CollisionSystem.distance(pc.x, pc.y, ox, oy);
      if (d <= bestDist) {
        best = obj;
        bestDist = d;
      }
    }
    return best;
  }

  updateWorld(dt, player, input, audio) {
    if (!this.runtime || !this.activeDefinition) return { encounter: null, nearbyObject: null };

    const solidObjects = this.getSolidObjects();
    player.update(
      dt,
      input,
      this.runtime.map,
      this.activeDefinition.solidTileIds,
      solidObjects,
      audio
    );

    let triggeredEnemy = null;
    for (const enemy of this.runtime.enemies) {
      const hit = enemy.update(
        dt,
        player,
        this.runtime.map,
        this.activeDefinition.solidTileIds,
        solidObjects
      );
      if (hit && !triggeredEnemy) {
        triggeredEnemy = enemy;
      }
    }

    const nearbyObject = this.findNearbyInteractable(player);
    return { encounter: triggeredEnemy, nearbyObject };
  }

  notifyEnemyDefeated(enemy) {
    if (!this.runtime || typeof this.runtime.onEnemyDefeated !== 'function') {
      return { completeChapter: false, notification: null };
    }
    return this.runtime.onEnemyDefeated(enemy, this.runtime.state, this.runtime.map);
  }

  /**
   * Renders the active tilemap, atmospheric details, interactive objects,
   * enemies, and player in proper Y-sorted order.
   */
  renderWorld(ctx, camera, player, spriteSystem, elapsedTime) {
    if (!this.runtime || !this.activeDefinition) return;

    const { map, objects, enemies } = this.runtime;
    const ts = map.tileSize;
    const chapterNum = this.activeDefinition.chapterNumber;
    const isPrologue = chapterNum === 0;
    const isKingdom = chapterNum === 2;

    // Clear viewport
    ctx.fillStyle = isPrologue ? '#060c14' : isKingdom ? '#0d0a1a' : '#081412';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    camera.applyTransform(ctx);

    // Visible tile culling for smooth 60fps performance on large maps
    const viewW = camera.viewportWidth / camera.scale;
    const viewH = camera.viewportHeight / camera.scale;
    const startCol = Math.max(0, Math.floor(camera.x / ts) - 1);
    const endCol = Math.min(map.cols - 1, Math.ceil((camera.x + viewW) / ts) + 1);
    const startRow = Math.max(0, Math.floor(camera.y / ts) - 1);
    const endRow = Math.min(map.rows - 1, Math.ceil((camera.y + viewH) / ts) + 1);

    const forestTileset = chapterNum === 1 ? spriteSystem.getImage('tileset_forest') : null;
    const valleyTileset = chapterNum === 2 ? spriteSystem.getImage('tileset_valley') : null;
    const activeTileset = forestTileset || valleyTileset;
    const srcTileSize =
      (valleyTileset ? ASSETS_CONFIG.tileset_valley?.tileSize : ASSETS_CONFIG.tileset_forest?.tileSize) || 64;

    if (activeTileset) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
    }

    for (let r = startRow; r <= endRow; r++) {
      for (let c = startCol; c <= endCol; c++) {
        const tileId = map.tiles[r][c];
        const x = c * ts;
        const y = r * ts;
        if (isPrologue) {
          this._drawPrologueTile(ctx, tileId, x, y, ts, elapsedTime);
        } else if (valleyTileset && tileId >= 0 && tileId <= 8) {
          ctx.drawImage(valleyTileset, tileId * srcTileSize, 0, srcTileSize, srcTileSize, x, y, ts, ts);
          // Subtle animated shimmer on valley river water (3) and arcane canyon barrier (7)
          if (tileId === 3) {
            const waveShift = Math.floor(Math.sin(elapsedTime * 3.2 + r * 0.9) * 3);
            ctx.fillStyle = 'rgba(186, 230, 253, 0.28)';
            ctx.fillRect(x + 6 + waveShift, y + 10, 10, 2);
            ctx.fillRect(x + 12 - waveShift, y + 22, 8, 2);
          } else if (tileId === 7) {
            const pulse = 0.18 + 0.24 * Math.sin(elapsedTime * 7.5 + r);
            ctx.fillStyle = `rgba(245, 208, 254, ${pulse})`;
            ctx.fillRect(x + 11, y, 10, ts);
          }
        } else if (isKingdom) {
          this._drawKingdomTile(ctx, tileId, x, y, ts, r, c, elapsedTime);
        } else if (forestTileset && tileId >= 0 && tileId <= 8) {
          ctx.drawImage(forestTileset, tileId * srcTileSize, 0, srcTileSize, srcTileSize, x, y, ts, ts);
          // Add subtle animated shimmer on water (3) and energy barrier (7)
          if (tileId === 3) {
            const waveShift = Math.floor(Math.sin(elapsedTime * 3 + c * 0.8) * 3);
            ctx.fillStyle = 'rgba(125, 211, 252, 0.25)';
            ctx.fillRect(x + 6 + waveShift, y + 10, 8, 2);
          } else if (tileId === 7) {
            const pulse = 0.18 + 0.22 * Math.sin(elapsedTime * 7 + c);
            ctx.fillStyle = `rgba(254, 205, 211, ${pulse})`;
            ctx.fillRect(x, y + 12, ts, 8);
          }
        } else {
          this._drawForestTile(ctx, tileId, x, y, ts, r, c, elapsedTime);
        }
      }
    }

    // Draw non-solid / ground objects first (collectibles, portals, shrines)
    for (const obj of objects) {
      if (obj.collected) continue;
      this._drawWorldObject(ctx, obj, spriteSystem, elapsedTime);
    }

    // Y-sort entities (Player + Enemies) for classic RPG depth overlap
    const renderables = [
      { y: player.y + player.height, draw: () => player.render(ctx, spriteSystem) },
      ...enemies
        .filter((e) => !e.defeated)
        .map((e) => ({ y: e.y + e.height, draw: () => e.render(ctx, spriteSystem) })),
    ];
    renderables.sort((a, b) => a.y - b.y);
    renderables.forEach((item) => item.draw());

    // Subtle ambient chapter particles
    if (chapterNum === 1) {
      this._drawForestFireflies(ctx, map, elapsedTime);
    } else if (chapterNum === 2) {
      this._drawKingdomMotes(ctx, map, elapsedTime);
    }

    camera.restore(ctx);
  }

  _drawPrologueTile(ctx, id, x, y, ts, t) {
    switch (id) {
      case 0: // Lab floor
        ctx.fillStyle = '#0e1b26';
        ctx.fillRect(x, y, ts, ts);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
        ctx.strokeRect(x + 0.5, y + 0.5, ts - 1, ts - 1);
        break;
      case 1: // Metallic wall
        ctx.fillStyle = '#1b2e3d';
        ctx.fillRect(x, y, ts, ts);
        ctx.fillStyle = '#294559';
        ctx.fillRect(x, y, ts, 6);
        ctx.fillStyle = '#09131c';
        ctx.fillRect(x, y + ts - 4, ts, 4);
        break;
      case 2: // Glowing circuit floor path
        ctx.fillStyle = '#102536';
        ctx.fillRect(x, y, ts, ts);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
        ctx.fillRect(x + 12, y, 8, ts);
        ctx.fillRect(x, y + 12, ts, 8);
        break;
      case 3: // Ancient server rack
        ctx.fillStyle = '#13222e';
        ctx.fillRect(x, y, ts, ts);
        ctx.fillStyle = '#070d12';
        ctx.fillRect(x + 3, y + 3, ts - 6, ts - 6);
        ctx.fillStyle = Math.sin(t * 5 + x) > 0 ? '#34d399' : '#38bdf8';
        ctx.fillRect(x + 6, y + 7, 4, 4);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(x + 13, y + 7, 4, 4);
        ctx.fillStyle = '#1e3a4c';
        ctx.fillRect(x + 6, y + 16, ts - 12, 8);
        break;
      case 9: {
        // Subtle glowing circuit floor pad underneath the 2D Portal archway sprite
        ctx.fillStyle = '#0e1b26';
        ctx.fillRect(x, y, ts, ts);
        const glow = 0.2 + 0.12 * Math.sin(t * 4);
        ctx.fillStyle = `rgba(52, 211, 153, ${glow})`;
        ctx.fillRect(x + 2, y + 2, ts - 4, ts - 4);
        break;
      }
      default:
        ctx.fillStyle = '#0e1b26';
        ctx.fillRect(x, y, ts, ts);
    }
  }

  _drawForestTile(ctx, id, x, y, ts, r, c, t) {
    const hash = (r * 31 + c * 17) % 7;

    switch (id) {
      case 0: // Mossy forest grass
        ctx.fillStyle = hash % 2 === 0 ? '#142c24' : '#173329';
        ctx.fillRect(x, y, ts, ts);
        if (hash === 0 || hash === 3) {
          ctx.fillStyle = '#1f4738';
          ctx.fillRect(x + 6, y + 10, 4, 4);
          ctx.fillRect(x + 20, y + 22, 4, 4);
        }
        if (hash === 5) {
          ctx.fillStyle = '#34d399';
          ctx.fillRect(x + 14, y + 14, 3, 3);
        }
        break;

      case 1: // Ancient pixel tree canopy (solid)
        ctx.fillStyle = '#0c1c17';
        ctx.fillRect(x, y, ts, ts);
        ctx.fillStyle = '#123026';
        ctx.fillRect(x + 2, y + 2, ts - 4, ts - 6);
        ctx.fillStyle = '#1b4737';
        ctx.fillRect(x + 5, y + 4, ts - 10, ts - 14);
        ctx.fillStyle = '#265c47';
        ctx.fillRect(x + 8, y + 6, ts - 16, 8);
        // Trunk hint
        ctx.fillStyle = '#3b281c';
        ctx.fillRect(x + 12, y + ts - 6, 8, 6);
        break;

      case 2: // Dirt / Cobble Path
        ctx.fillStyle = '#2d3733';
        ctx.fillRect(x, y, ts, ts);
        ctx.fillStyle = '#394741';
        ctx.fillRect(x + 3, y + 3, 10, 8);
        ctx.fillRect(x + 17, y + 15, 11, 9);
        ctx.fillStyle = '#222b28';
        ctx.fillRect(x + 15, y + 5, 6, 5);
        break;

      case 3: {
        // Corrupted Glowing Stream (solid)
        ctx.fillStyle = '#0c273b';
        ctx.fillRect(x, y, ts, ts);
        const waveShift = Math.floor(Math.sin(t * 3 + c * 0.8) * 3);
        ctx.fillStyle = '#154d6e';
        ctx.fillRect(x + 4 + waveShift, y + 8, 12, 3);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(x + 10 - waveShift, y + 20, 10, 2);
        break;
      }

      case 4: // Ancient Stone Ruin Wall (solid)
        ctx.fillStyle = '#253542';
        ctx.fillRect(x, y, ts, ts);
        ctx.fillStyle = '#364d5e';
        ctx.fillRect(x + 2, y + 2, ts - 4, 10);
        ctx.fillStyle = '#16222b';
        ctx.fillRect(x, y + ts - 4, ts, 4);
        ctx.fillStyle = '#34d399';
        if (hash === 2) ctx.fillRect(x + 12, y + 14, 8, 2);
        break;

      case 5: // Sanctum Mosaic Stone Floor
        ctx.fillStyle = '#182834';
        ctx.fillRect(x, y, ts, ts);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
        ctx.strokeRect(x + 2, y + 2, ts - 4, ts - 4);
        break;

      case 6: // Wooden Bridge Planks
        ctx.fillStyle = '#4a3222';
        ctx.fillRect(x, y, ts, ts);
        ctx.fillStyle = '#63442e';
        ctx.fillRect(x + 2, y + 3, ts - 4, 6);
        ctx.fillRect(x + 2, y + 13, ts - 4, 6);
        ctx.fillRect(x + 2, y + 23, ts - 4, 6);
        break;

      case 7: {
        // Corrupted Energy Barrier (dissolves after 3 enemies)
        ctx.fillStyle = '#2d3733';
        ctx.fillRect(x, y, ts, ts);
        const pulse = 0.55 + 0.35 * Math.sin(t * 7 + c);
        ctx.fillStyle = `rgba(244, 63, 94, ${pulse})`;
        ctx.fillRect(x, y + 6, ts, 20);
        ctx.fillStyle = '#fecdd3';
        ctx.fillRect(x, y + 14, ts, 4);
        break;
      }

      case 8: // Hidden Cracked Vine Passage (walkable!)
        ctx.fillStyle = '#142c24';
        ctx.fillRect(x, y, ts, ts);
        ctx.fillStyle = '#255c47';
        ctx.fillRect(x + 4, y + 2, 6, ts - 4);
        ctx.fillRect(x + 22, y + 2, 6, ts - 4);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(x + 14, y + 14, 4, 4); // Subtle sparkle hint
        break;

      default:
        ctx.fillStyle = '#142c24';
        ctx.fillRect(x, y, ts, ts);
    }
  }

  _drawWorldObject(ctx, obj, spriteSystem, t) {
    if (obj.type === 'npc') {
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.ellipse(obj.x + 16, obj.y + 30, 12, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      const drawSize = 44;
      spriteSystem.drawAnimated(
        ctx,
        obj.spriteKey || 'guide_lira',
        'idle',
        t,
        obj.x - (drawSize - obj.w) / 2,
        obj.y - (drawSize - obj.h),
        drawSize,
        drawSize
      );

      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(7, 13, 18, 0.78)';
      const lw = ctx.measureText(obj.name).width + 8;
      ctx.fillRect(obj.x + 16 - lw / 2, obj.y - 22, lw, 11);
      ctx.fillStyle = '#fbbf24';
      ctx.fillText(obj.name, obj.x + 16, obj.y - 13);
      return;
    }

    if (obj.type === 'shrine') {
      const pulse = 0.22 + 0.16 * Math.sin(t * 3.5);
      // Soft ambient ground aura beneath the obelisk
      ctx.fillStyle = obj.activated
        ? `rgba(52, 211, 153, ${pulse})`
        : `rgba(56, 189, 248, ${pulse})`;
      ctx.beginPath();
      ctx.ellipse(obj.x + 16, obj.y + 29, 18, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      if (spriteSystem.hasLoadedImage('ui_code_shrine')) {
        const drawSize = 54;
        const drawX = obj.x - (drawSize - obj.w) / 2;
        const drawY = obj.y - (drawSize - obj.h) + 2;
        spriteSystem.drawAnimated(
          ctx,
          'ui_code_shrine',
          obj.activated ? 'activated' : 'inactive',
          t,
          drawX,
          drawY,
          drawSize,
          drawSize,
          { hideTag: true }
        );

        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        const label = obj.activated ? 'RESTORED' : 'SHRINE';
        const lw = ctx.measureText(label).width + 6;
        ctx.fillStyle = 'rgba(7, 13, 18, 0.78)';
        ctx.fillRect(obj.x + 16 - lw / 2, drawY - 10, lw, 10);
        ctx.fillStyle = obj.activated ? '#6ee7b7' : '#7dd3fc';
        ctx.fillText(label, obj.x + 16, drawY - 2);
      } else {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(obj.x + 4, obj.y + 4, 24, 26);
        ctx.strokeStyle = obj.activated ? '#34d399' : '#38bdf8';
        ctx.lineWidth = 2;
        ctx.strokeRect(obj.x + 4, obj.y + 4, 24, 26);
        ctx.fillStyle = obj.activated ? '#34d399' : '#38bdf8';
        ctx.fillRect(obj.x + 10, obj.y + 9, 12, 12);
      }
      return;
    }

    if (obj.type === 'heal') {
      const ripple = 0.25 + 0.15 * Math.sin(t * 4);
      ctx.fillStyle = `rgba(52, 211, 153, ${ripple})`;
      ctx.beginPath();
      ctx.ellipse(obj.x + 16, obj.y + 28, 20, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      if (spriteSystem.hasLoadedImage('ui_heal_spring')) {
        const drawSize = 46;
        const drawX = obj.x - (drawSize - obj.w) / 2;
        const drawY = obj.y - (drawSize - obj.h) + 4;
        spriteSystem.drawAnimated(
          ctx,
          'ui_heal_spring',
          'idle',
          t,
          drawX,
          drawY,
          drawSize,
          drawSize,
          { hideTag: true }
        );

        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(7, 13, 18, 0.78)';
        ctx.fillRect(obj.x + 16 - 16, drawY - 10, 32, 10);
        ctx.fillStyle = '#6ee7b7';
        ctx.fillText('HEAL', obj.x + 16, drawY - 2);
      } else {
        ctx.fillStyle = '#1e3a34';
        ctx.fillRect(obj.x + 2, obj.y + 4, 28, 24);
        ctx.fillStyle = '#34d399';
        ctx.fillRect(obj.x + 6, obj.y + 8, 20, 16);
      }
      return;
    }

    if (obj.type === 'portal') {
      const pulse = 0.25 + 0.16 * Math.sin(t * 4);
      // Ambient emerald-cyan portal floor reflection
      ctx.fillStyle = `rgba(52, 211, 153, ${pulse})`;
      ctx.beginPath();
      ctx.ellipse(obj.x + 16, obj.y + 30, 28, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      const drawSize = 68;
      const drawX = obj.x - (drawSize - obj.w) / 2;
      const drawY = obj.y - (drawSize - obj.h) + 6;

      if (spriteSystem.hasLoadedImage('ui_portal')) {
        spriteSystem.drawAnimated(
          ctx,
          'ui_portal',
          'idle',
          t,
          drawX,
          drawY,
          drawSize,
          drawSize,
          { hideTag: true }
        );
      } else {
        ctx.fillStyle = '#34d399';
        ctx.fillRect(obj.x + 4, obj.y + 4, 24, 24);
      }

      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      const label = 'PORTAL';
      const lw = ctx.measureText(label).width + 8;
      ctx.fillStyle = 'rgba(7, 13, 18, 0.82)';
      ctx.fillRect(obj.x + 16 - lw / 2, drawY - 10, lw, 10);
      ctx.fillStyle = '#6ee7b7';
      ctx.fillText(label, obj.x + 16, drawY - 2);
      return;
    }

    if (obj.type === 'collectible') {
      const bob = Math.sin(t * 5) * 3;
      if (spriteSystem.hasLoadedImage('ui_memory_core')) {
        spriteSystem.drawAnimated(
          ctx,
          'ui_memory_core',
          'idle',
          t,
          obj.x,
          obj.y + bob,
          30,
          30,
          { hideTag: true }
        );
      } else {
        ctx.save();
        ctx.translate(obj.x + 14, obj.y + 14 + bob);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(-7, -7, 14, 14);
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 2;
        ctx.strokeRect(-7, -7, 14, 14);
        ctx.restore();
      }
    }
  }

  _drawKingdomTile(ctx, id, x, y, ts, r, c, t) {
    const hash = (r * 29 + c * 19) % 7;

    switch (id) {
      case 0: // Sunlit valley meadow grass
        ctx.fillStyle = hash % 2 === 0 ? '#2b4f3a' : '#315941';
        ctx.fillRect(x, y, ts, ts);
        if (hash === 1 || hash === 4) {
          ctx.fillStyle = '#3f7351';
          ctx.fillRect(x + 6, y + 8, 4, 4);
          ctx.fillRect(x + 20, y + 20, 4, 4);
        }
        if (hash === 5) {
          ctx.fillStyle = '#fde68a';
          ctx.fillRect(x + 14, y + 13, 3, 3);
        }
        break;

      case 1: // Steep ochre-brown canyon cliff wall (solid)
        ctx.fillStyle = '#3d281f';
        ctx.fillRect(x, y, ts, ts);
        ctx.fillStyle = '#6b4735';
        ctx.fillRect(x + 2, y + 2, ts - 4, 12);
        ctx.fillStyle = '#855a44';
        ctx.fillRect(x + 4, y + 3, ts - 8, 5);
        ctx.fillStyle = '#291a14';
        ctx.fillRect(x, y + ts - 5, ts, 5);
        break;

      case 2: // Warm sandstone valley trail
        ctx.fillStyle = '#6e5a46';
        ctx.fillRect(x, y, ts, ts);
        ctx.fillStyle = '#856e56';
        ctx.fillRect(x + 3, y + 4, 11, 8);
        ctx.fillRect(x + 17, y + 16, 11, 9);
        ctx.fillStyle = '#574636';
        ctx.fillRect(x + 16, y + 5, 7, 5);
        break;

      case 3: {
        // Sparkling turquoise valley river (solid)
        ctx.fillStyle = '#0e5870';
        ctx.fillRect(x, y, ts, ts);
        const shift = Math.floor(Math.sin(t * 3.5 + r * 0.9) * 3);
        ctx.fillStyle = '#22a2bd';
        ctx.fillRect(x + 4 + shift, y + 8, 14, 3);
        ctx.fillStyle = '#7dd3fc';
        ctx.fillRect(x + 10 - shift, y + 20, 12, 2);
        break;
      }

      case 4: // Ancient cliffside valley ruin wall (solid)
        ctx.fillStyle = '#3b3254';
        ctx.fillRect(x, y, ts, ts);
        ctx.fillStyle = '#56497a';
        ctx.fillRect(x + 2, y + 2, ts - 4, 11);
        ctx.fillStyle = '#a78bfa';
        if (hash === 2 || hash === 5) ctx.fillRect(x + 13, y + 14, 6, 4);
        ctx.fillStyle = '#221c33';
        ctx.fillRect(x, y + ts - 4, ts, 4);
        break;

      case 5: // Sunlit sandstone & indigo temple mosaic floor
        ctx.fillStyle = (r + c) % 2 === 0 ? '#4d4166' : '#574a73';
        ctx.fillRect(x, y, ts, ts);
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.24)';
        ctx.strokeRect(x + 2, y + 2, ts - 4, ts - 4);
        break;

      case 6: // Timber & iron canyon bridge across vertical river
        ctx.fillStyle = '#593d28';
        ctx.fillRect(x, y, ts, ts);
        ctx.fillStyle = '#785438';
        ctx.fillRect(x + 3, y + 2, 6, ts - 4);
        ctx.fillRect(x + 13, y + 2, 6, ts - 4);
        ctx.fillRect(x + 23, y + 2, 6, ts - 4);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(x, y + 2, ts, 2);
        ctx.fillRect(x, y + ts - 4, ts, 2);
        break;

      case 7: {
        // Vertical Corrupted Logic Gate Barrier
        ctx.fillStyle = '#6e5a46';
        ctx.fillRect(x, y, ts, ts);
        const pulse = 0.55 + 0.35 * Math.sin(t * 7.5 + r);
        ctx.fillStyle = `rgba(192, 38, 211, ${pulse})`;
        ctx.fillRect(x + 6, y, 20, ts);
        ctx.fillStyle = '#f5d0fe';
        ctx.fillRect(x + 14, y, 4, ts);
        break;
      }

      case 8: // Hidden mossy canyon cliff crevice (walkable!)
        ctx.fillStyle = '#3d281f';
        ctx.fillRect(x, y, ts, ts);
        ctx.fillStyle = '#573c2e';
        ctx.fillRect(x + 2, y + 2, 8, ts - 4);
        ctx.fillRect(x + 22, y + 2, 8, ts - 4);
        ctx.fillStyle = Math.sin(t * 6) > 0 ? '#fbbf24' : '#38bdf8';
        ctx.fillRect(x + 14, y + 14, 4, 4);
        break;

      default:
        ctx.fillStyle = '#2b4f3a';
        ctx.fillRect(x, y, ts, ts);
    }
  }

  _drawKingdomMotes(ctx, map, t) {
    ctx.save();
    for (let i = 0; i < 20; i++) {
      const fx = ((i * 181) % (map.cols * map.tileSize)) + Math.sin(t * 1.1 + i) * 24;
      const fy = ((i * 127) % (map.rows * map.tileSize)) + Math.cos(t * 0.95 + i * 2) * 16;
      const alpha = 0.25 + 0.5 * Math.abs(Math.sin(t * 2.2 + i));
      ctx.fillStyle =
        i % 3 === 0
          ? `rgba(251, 191, 36, ${alpha})`
          : i % 2 === 0
          ? `rgba(167, 139, 250, ${alpha})`
          : `rgba(56, 189, 248, ${alpha})`;
      ctx.fillRect(Math.round(fx), Math.round(fy), 3, 3);
    }
    ctx.restore();
  }

  _drawForestFireflies(ctx, map, t) {
    ctx.save();
    for (let i = 0; i < 18; i++) {
      const fx = ((i * 197) % (map.cols * map.tileSize)) + Math.sin(t * 0.9 + i) * 26;
      const fy = ((i * 131) % (map.rows * map.tileSize)) + Math.cos(t * 1.1 + i * 2) * 18;
      const alpha = 0.25 + 0.45 * Math.abs(Math.sin(t * 2 + i));
      ctx.fillStyle = i % 3 === 0 ? `rgba(56, 189, 248, ${alpha})` : `rgba(52, 211, 153, ${alpha})`;
      ctx.fillRect(Math.round(fx), Math.round(fy), 3, 3);
    }
    ctx.restore();
  }
}
