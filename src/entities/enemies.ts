import type { Direction, EnemyEntity, EnemySpawn, EnemyType, PlayerState, ProjectileEntity } from '../types/game.ts';
import { ROOM_HEIGHT, ROOM_WIDTH, TILE_SIZE } from '../types/game.ts';
import { boxHitsSolid, moveWithCollision } from '../engine/collision.ts';
import type { TileGetter } from '../engine/collision.ts';

const ENEMY_STATS: Record<EnemyType, { hp: number; speed: number }> = {
  slime_green: { hp: 2, speed: 24 },
  slime_blue: { hp: 3, speed: 30 },
  octorok: { hp: 2, speed: 22 },
  moblin: { hp: 4, speed: 32 },
  keese: { hp: 1, speed: 44 },
  frost_keese: { hp: 2, speed: 54 },
  stalfos: { hp: 4, speed: 34 },
  darknut: { hp: 7, speed: 28 },
  wizzrobe: { hp: 4, speed: 0 },
};

const DIRS: Direction[] = ['up', 'down', 'left', 'right'];

export function createEnemy(spawn: EnemySpawn, index: number): EnemyEntity {
  const stats = ENEMY_STATS[spawn.type];
  return {
    id: `${spawn.type}_${spawn.col}_${spawn.row}_${index}_${Math.random().toString(36).slice(2, 6)}`,
    type: spawn.type,
    x: spawn.col * TILE_SIZE,
    y: spawn.row * TILE_SIZE,
    vx: 0,
    vy: 0,
    facing: DIRS[index % 4],
    hp: stats.hp,
    maxHp: stats.hp,
    speed: stats.speed,
    aiTimer: 0.4 + Math.random() * 1.1,
    attackCooldown: 1.5 + Math.random() * 1.8,
    hurtTimer: 0,
    stunTimer: 0,
    knockVx: 0,
    knockVy: 0,
    animPhase: Math.random() * 10,
    hopZ: 0,
    hopVz: 0,
    phaseAlpha: 1,
    alive: true,
  };
}

function dirVector(dir: Direction): { x: number; y: number } {
  switch (dir) {
    case 'up': return { x: 0, y: -1 };
    case 'down': return { x: 0, y: 1 };
    case 'left': return { x: -1, y: 0 };
    case 'right': return { x: 1, y: 0 };
  }
}

export function updateEnemy(
  e: EnemyEntity,
  player: PlayerState,
  getTile: TileGetter,
  spawnProjectile: (p: Omit<ProjectileEntity, 'id' | 'active' | 'animPhase'>) => void,
  dt: number,
): void {
  if (!e.alive) return;
  e.animPhase += dt * (e.type === 'keese' || e.type === 'frost_keese' ? 11 : 4.2);

  if (e.hurtTimer > 0) e.hurtTimer = Math.max(0, e.hurtTimer - dt);
  if (e.attackCooldown > 0) e.attackCooldown = Math.max(0, e.attackCooldown - dt);

  if (Math.abs(e.knockVx) > 4 || Math.abs(e.knockVy) > 4) {
    const mode = e.type === 'keese' || e.type === 'frost_keese' ? 'fly' : 'walk';
    const res = moveWithCollision(e.x, e.y, e.knockVx * dt, e.knockVy * dt, 2, 3, 12, 11, getTile, mode, false);
    e.x = res.x;
    e.y = res.y;
    const damp = Math.pow(0.02, dt);
    e.knockVx *= damp;
    e.knockVy *= damp;
    return;
  }
  e.knockVx = 0;
  e.knockVy = 0;

  if (e.stunTimer > 0) {
    e.stunTimer = Math.max(0, e.stunTimer - dt);
    return;
  }

  if (e.hopZ > 0 || e.hopVz > 0) {
    e.hopVz -= 160 * dt;
    e.hopZ += e.hopVz * dt;
    if (e.hopZ <= 0) { e.hopZ = 0; e.hopVz = 0; }
  }

  const dxToP = player.x - e.x;
  const dyToP = player.y - e.y;
  const dist = Math.hypot(dxToP, dyToP);
  e.aiTimer -= dt;

  if (e.type === 'slime_green' || e.type === 'slime_blue') {
    if (e.aiTimer <= 0) {
      e.aiTimer = 0.8 + Math.random() * 0.9;
      const ang = dist < 105 && (e.type === 'slime_blue' || Math.random() < 0.55)
        ? Math.atan2(dyToP, dxToP)
        : Math.random() * Math.PI * 2;
      e.vx = Math.cos(ang) * e.speed;
      e.vy = Math.sin(ang) * e.speed;
      e.hopVz = 52;
    }
    const moveScale = e.hopZ > 0 ? 1.25 : 0.25;
    const res = moveWithCollision(e.x, e.y, e.vx * moveScale * dt, e.vy * moveScale * dt, 2, 4, 12, 10, getTile, 'walk', false);
    e.x = res.x; e.y = res.y;
    if (res.blockedX) e.vx = -e.vx;
    if (res.blockedY) e.vy = -e.vy;
  } else if (e.type === 'keese' || e.type === 'frost_keese') {
    if (e.aiTimer <= 0) {
      e.aiTimer = 0.5 + Math.random() * 0.85;
      if (Math.random() < 0.25) { e.vx = 0; e.vy = 0; }
      else {
        const ang = dist < 130 && Math.random() < 0.65
          ? Math.atan2(dyToP, dxToP) + (Math.random() - 0.5) * 0.65
          : Math.random() * Math.PI * 2;
        e.vx = Math.cos(ang) * e.speed;
        e.vy = Math.sin(ang) * e.speed;
      }
    }
    const res = moveWithCollision(e.x, e.y, e.vx * dt, e.vy * dt, 2, 2, 12, 10, getTile, 'fly', false);
    e.x = res.x; e.y = res.y;
    if (res.blockedX) e.vx = -e.vx;
    if (res.blockedY) e.vy = -e.vy;
  } else if (e.type === 'octorok') {
    if (e.aiTimer <= 0) {
      e.aiTimer = 1.0 + Math.random() * 1.1;
      e.facing = DIRS[Math.floor(Math.random() * 4)];
      const v = dirVector(e.facing);
      e.vx = v.x * e.speed; e.vy = v.y * e.speed;
    }
    const res = moveWithCollision(e.x, e.y, e.vx * dt, e.vy * dt, 2, 3, 12, 11, getTile, 'walk', false);
    e.x = res.x; e.y = res.y;
    if (res.blockedX || res.blockedY) e.aiTimer = 0;
    if (e.attackCooldown <= 0 && dist < 135) {
      e.facing = Math.abs(dxToP) > Math.abs(dyToP) ? (dxToP > 0 ? 'right' : 'left') : (dyToP > 0 ? 'down' : 'up');
      const v = dirVector(e.facing);
      spawnProjectile({
        kind: 'rock', fromPlayer: false,
        x: e.x + 8 + v.x * 8, y: e.y + 8 + v.y * 8,
        vx: v.x * 94, vy: v.y * 94, dir: e.facing, life: 1.9, maxLife: 1.9, damage: 1,
      });
      e.attackCooldown = 2.1 + Math.random() * 1.1;
    }
  } else if (e.type === 'moblin') {
    if (e.aiTimer <= 0) {
      e.aiTimer = 0.75 + Math.random() * 0.8;
      e.facing = dist < 110
        ? (Math.abs(dxToP) > Math.abs(dyToP) ? (dxToP > 0 ? 'right' : 'left') : (dyToP > 0 ? 'down' : 'up'))
        : DIRS[Math.floor(Math.random() * 4)];
      const v = dirVector(e.facing);
      e.vx = v.x * e.speed; e.vy = v.y * e.speed;
    }
    const res = moveWithCollision(e.x, e.y, e.vx * dt, e.vy * dt, 2, 3, 12, 12, getTile, 'walk', false);
    e.x = res.x; e.y = res.y;
    if (res.blockedX || res.blockedY) e.aiTimer = 0;
    if (e.attackCooldown <= 0 && dist < 130) {
      e.facing = Math.abs(dxToP) > Math.abs(dyToP) ? (dxToP > 0 ? 'right' : 'left') : (dyToP > 0 ? 'down' : 'up');
      const v = dirVector(e.facing);
      spawnProjectile({
        kind: 'spear', fromPlayer: false,
        x: e.x + 8 + v.x * 9, y: e.y + 8 + v.y * 9,
        vx: v.x * 108, vy: v.y * 108, dir: e.facing, life: 1.6, maxLife: 1.6, damage: 1,
      });
      e.attackCooldown = 2.3 + Math.random() * 0.9;
    }
  } else if (e.type === 'stalfos' || e.type === 'darknut') {
    if (e.aiTimer <= 0) {
      e.aiTimer = 0.55 + Math.random() * 0.55;
      if (dist < 140) {
        const ang = Math.atan2(dyToP, dxToP) + (e.type === 'darknut' ? 0 : (Math.random() - 0.5) * 0.4);
        e.vx = Math.cos(ang) * e.speed;
        e.vy = Math.sin(ang) * e.speed;
        e.facing = Math.abs(dxToP) > Math.abs(dyToP) ? (dxToP > 0 ? 'right' : 'left') : (dyToP > 0 ? 'down' : 'up');
      } else {
        const ang = Math.random() * Math.PI * 2;
        e.vx = Math.cos(ang) * e.speed * 0.65;
        e.vy = Math.sin(ang) * e.speed * 0.65;
      }
    }
    const res = moveWithCollision(e.x, e.y, e.vx * dt, e.vy * dt, 2, 3, 12, 12, getTile, 'walk', false);
    e.x = res.x; e.y = res.y;
    if (res.blockedX) e.vx = -e.vx;
    if (res.blockedY) e.vy = -e.vy;
  } else if (e.type === 'wizzrobe') {
    // Phases in, casts magic bolt, teleports to a clear open tile!
    if (e.aiTimer > 1.2) {
      e.phaseAlpha = Math.max(0.2, e.phaseAlpha - dt * 2.2);
    } else {
      e.phaseAlpha = Math.min(1, e.phaseAlpha + dt * 3);
    }
    if (e.aiTimer <= 0) {
      const ang = Math.atan2(dyToP, dxToP);
      if (e.phaseAlpha > 0.7 && dist < 170) {
        spawnProjectile({
          kind: 'magic_bolt', fromPlayer: false,
          x: e.x + 8, y: e.y + 8,
          vx: Math.cos(ang) * 92, vy: Math.sin(ang) * 92,
          dir: 'down', life: 2.2, maxLife: 2.2, damage: 1,
        });
      }
      // Teleport nearby inside valid open floor
      for (let tries = 0; tries < 10; tries++) {
        const tx = Math.max(3, Math.min(Math.floor(ROOM_WIDTH / TILE_SIZE) - 4, Math.floor(e.x / TILE_SIZE) + Math.floor(Math.random() * 9 - 4)));
        const ty = Math.max(3, Math.min(Math.floor(ROOM_HEIGHT / TILE_SIZE) - 4, Math.floor(e.y / TILE_SIZE) + Math.floor(Math.random() * 7 - 3)));
        if (!boxHitsSolid(tx * TILE_SIZE + 2, ty * TILE_SIZE + 2, 12, 12, getTile, 'walk')) {
          e.x = tx * TILE_SIZE;
          e.y = ty * TILE_SIZE;
          break;
        }
      }
      e.aiTimer = 2.6 + Math.random() * 0.8;
      e.phaseAlpha = 0.2;
    }
  }
}
