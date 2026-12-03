// ============================================================================
// Collision System — Tile Solidity, Map Bounds & Entity AABB Overlap
// ============================================================================

export class CollisionSystem {
  /**
   * Checks whether an AABB overlaps any solid tile or exits map boundaries.
   */
  static collidesWithMap(box, map, solidTileIds) {
    const ts = map.tileSize;
    const worldW = map.cols * ts;
    const worldH = map.rows * ts;

    // World boundaries
    if (
      box.x < 0 ||
      box.y < 0 ||
      box.x + box.w > worldW ||
      box.y + box.h > worldH
    ) {
      return true;
    }

    const leftTile = Math.floor(box.x / ts);
    const rightTile = Math.floor((box.x + box.w - 0.01) / ts);
    const topTile = Math.floor(box.y / ts);
    const bottomTile = Math.floor((box.y + box.h - 0.01) / ts);

    for (let row = topTile; row <= bottomTile; row++) {
      for (let col = leftTile; col <= rightTile; col++) {
        if (row < 0 || col < 0 || row >= map.rows || col >= map.cols) {
          return true;
        }
        const tileId = map.tiles[row][col];
        if (solidTileIds.has(tileId)) {
          return true;
        }
      }
    }

    return false;
  }

  /**
   * Resolves X and Y movement independently for smooth wall sliding.
   */
  static moveWithCollision(entity, dx, dy, map, solidTileIds, solidObjects = []) {
    const checkBlocked = (testBox) => {
      if (this.collidesWithMap(testBox, map, solidTileIds)) return true;
      for (const obj of solidObjects) {
        if (obj.solid && this.aabbOverlap(testBox, obj.hitbox)) {
          return true;
        }
      }
      return false;
    };

    // Move X
    if (dx !== 0) {
      const nextBoxX = entity.getHitboxAt(entity.x + dx, entity.y);
      if (!checkBlocked(nextBoxX)) {
        entity.x += dx;
      }
    }

    // Move Y
    if (dy !== 0) {
      const nextBoxY = entity.getHitboxAt(entity.x, entity.y + dy);
      if (!checkBlocked(nextBoxY)) {
        entity.y += dy;
      }
    }
  }

  static aabbOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  static distance(ax, ay, bx, by) {
    return Math.hypot(ax - bx, ay - by);
  }
}
