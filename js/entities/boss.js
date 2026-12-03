// ============================================================================
// Boss Entity — Extends Enemy with Special Phase & Restoration Mechanics
// ============================================================================

import { Enemy } from './enemy.js';

export class Boss extends Enemy {
  constructor(config) {
    super({
      ...config,
      width: config.width || (config.enemyType === 'boss' ? 56 : 44),
      height: config.height || (config.enemyType === 'boss' ? 56 : 44),
      patrolRadius: config.patrolRadius ?? 18,
      aggroRadius: config.aggroRadius ?? 78,
      encounterRadius: config.encounterRadius ?? 36,
      speed: config.speed ?? 32,
    });

    this.bossMechanic = config.bossMechanic || null; // 'box_model_crush' | 'structural_restoration' | 'infinite_loop_trap' | 'engine_restoration'
    this.phases = config.phases || [];
    this.restoredPhases = 0;
    this.chargeCounter = 0;
    this.isChargingSpecial = false;
    this.introDialogue = config.introDialogue || [];
    this.defeatDialogue = config.defeatDialogue || [];
    this.rewardItem = config.rewardItem || null;
  }

  resetForBattle() {
    super.resetForBattle();
    this.restoredPhases = 0;
    this.chargeCounter = 0;
    this.isChargingSpecial = false;
  }

  /**
   * Evaluates boss-specific mechanics after a player's turn.
   * Returns a mechanic event message if triggered.
   */
  onTurnResolved(wasCorrect) {
    if (this.bossMechanic === 'box_model_crush' || this.bossMechanic === 'infinite_loop_trap') {
      const isLoop = this.bossMechanic === 'infinite_loop_trap';
      const moveName = isLoop ? 'INFINITE LOOP TRAP' : 'BOX MODEL CRUSH';
      const extraLabel = isLoop ? 'LOOP OVERFLOW DAMAGE' : 'OVERFLOW DAMAGE';

      if (this.isChargingSpecial) {
        this.isChargingSpecial = false;
        this.chargeCounter = 0;
        if (wasCorrect) {
          return {
            interrupted: true,
            bonusDamage: 15,
            banner: `${moveName} INTERRUPTED! +15 BONUS DAMAGE!`,
          };
        }
        return {
          specialHit: true,
          extraEnemyDamage: 10,
          banner: `${moveName} LANDS! +10 ${extraLabel}!`,
        };
      }

      this.chargeCounter += 1;
      if (this.chargeCounter >= 2 && this.hp > 0) {
        this.isChargingSpecial = true;
        return {
          charging: true,
          banner: `WARNING: CHARGING "${moveName}"! ANSWER CORRECTLY TO INTERRUPT!`,
        };
      }
    }

    if (
      this.bossMechanic === 'structural_restoration' ||
      this.bossMechanic === 'engine_restoration'
    ) {
      const hpRatio = this.hp / this.maxHp;
      let targetPhase = 0;
      if (hpRatio <= 0.68) targetPhase = 1;
      if (hpRatio <= 0.35) targetPhase = 2;
      if (this.hp <= 0) targetPhase = 3;

      if (targetPhase > this.restoredPhases) {
        this.restoredPhases = targetPhase;
        const labels =
          this.bossMechanic === 'engine_restoration'
            ? [
                'PHP ENGINE RESTORED!',
                'FORM PIPELINE RESTORED!',
                'BOOTSTRAP GRID FULLY RESTORED!',
              ]
            : [
                '<HEADER> PILLAR RESTORED!',
                'CSS GRID SKELETON RESTORED!',
                'SEMANTIC CORE FULLY RESTORED!',
              ];
        const prefix =
          this.bossMechanic === 'engine_restoration' ? 'ENGINE PILLAR' : 'STRUCTURE REPAIRED';
        return {
          phaseRestored: this.restoredPhases,
          banner: `${prefix} (${this.restoredPhases}/3): ${labels[this.restoredPhases - 1]}`,
        };
      }
    }

    return null;
  }
}
