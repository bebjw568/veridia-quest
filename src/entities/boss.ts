import type { BossEntity, BossType, DungeonId, PlayerState, ProjectileEntity } from '../types/game.ts';
import { ROOM_HEIGHT, ROOM_WIDTH } from '../types/game.ts';

const BOSS_MAX_HP: Record<BossType, number> = {
  sylvarok: 24,
  cryolux: 28,
  ignis: 32,
  malakor: 40,
};

export function createBoss(bossType: BossType = 'sylvarok', dungeonId: DungeonId = 'roots'): BossEntity {
  const hp = BOSS_MAX_HP[bossType];
  return {
    active: false,
    defeated: false,
    engaged: false,
    bossType,
    dungeonId,
    x: ROOM_WIDTH / 2 - 16,
    y: 52,
    vx: 0,
    vy: 0,
    facing: 'down',
    hp,
    maxHp: hp,
    phase: 1,
    state: 'idle',
    stateTimer: 0.9,
    eyeOpen: false,
    shielded: bossType === 'malakor' || bossType === 'cryolux',
    hurtTimer: 0,
    stunTimer: 0,
    teleportTimer: 3.0,
    orbitAngle: 0,
    dashTargetX: ROOM_WIDTH / 2 - 16,
    dashTargetY: 110,
    animPhase: 0,
    deathTimer: 0,
    nextSummonPhase: 2,
    potsResetForPhase: 1,
  };
}

export interface BossCallbacks {
  spawnProjectile: (p: Omit<ProjectileEntity, 'id' | 'active' | 'animPhase'>) => void;
  summonKeese: (x: number, y: number, frost?: boolean) => void;
  resetPots: () => void;
  shake: (amount: number) => void;
  onRoar: () => void;
  onExplode: (x: number, y: number) => void;
  onDefeated: (x: number, y: number) => void;
}

export function updateBoss(
  boss: BossEntity,
  player: PlayerState,
  dt: number,
  cb: BossCallbacks,
): void {
  if (!boss.active || boss.defeated) return;
  boss.animPhase += dt * 4;
  boss.orbitAngle += dt * (boss.phase === 3 ? 2.5 : 1.5);

  if (boss.hurtTimer > 0) boss.hurtTimer = Math.max(0, boss.hurtTimer - dt);

  if (boss.state === 'dying') {
    boss.deathTimer -= dt;
    if (Math.random() < dt * 13) {
      cb.onExplode(boss.x + 4 + Math.random() * 24, boss.y + 4 + Math.random() * 24);
      cb.shake(0.65);
    }
    if (boss.deathTimer <= 0) {
      boss.defeated = true;
      boss.active = false;
      cb.onDefeated(boss.x + 16, boss.y + 16);
    }
    return;
  }

  // Dynamic 3-phase threshold calculation
  const ratio = boss.hp / boss.maxHp;
  const newPhase: 1 | 2 | 3 = ratio <= 0.3 ? 3 : ratio <= 0.62 ? 2 : 1;
  if (newPhase > boss.phase) {
    boss.phase = newPhase;
    cb.onRoar();
    cb.shake(0.7);
    if (newPhase > boss.potsResetForPhase) {
      boss.potsResetForPhase = newPhase;
      cb.resetPots();
    }
    if (newPhase >= boss.nextSummonPhase && boss.bossType !== 'malakor') {
      boss.nextSummonPhase = newPhase + 1;
      cb.summonKeese(boss.x - 14, boss.y + 12, boss.bossType === 'cryolux');
      cb.summonKeese(boss.x + 34, boss.y + 12, boss.bossType === 'cryolux');
    }
  }

  if (boss.state === 'stunned') {
    boss.stunTimer -= dt;
    boss.eyeOpen = true;
    boss.shielded = false;
    if (boss.stunTimer <= 0) {
      boss.state = 'walk';
      boss.stateTimer = boss.phase === 3 ? 1.0 : 1.45;
      boss.eyeOpen = false;
      boss.shielded = boss.bossType === 'malakor' || boss.bossType === 'cryolux';
    }
    return;
  }

  const cx = boss.x + 16;
  const cy = boss.y + 16;
  const px = player.x + 8;
  const py = player.y + 8;
  const angleToPlayer = Math.atan2(py - cy, px - cx);
  boss.stateTimer -= dt;

  // --- MALAKOR (Final Boss: Teleports + Deflectable Echo Orbs Tennis!) ---
  if (boss.bossType === 'malakor') {
    switch (boss.state) {
      case 'idle':
        if (boss.stateTimer <= 0) { boss.state = 'telegraph'; boss.stateTimer = 0.7; boss.eyeOpen = true; }
        break;
      case 'walk':
        boss.x += Math.cos(boss.orbitAngle * 0.7) * 28 * dt;
        boss.y += Math.sin(boss.orbitAngle * 1.1) * 18 * dt;
        clampBossArena(boss);
        if (boss.stateTimer <= 0) {
          boss.state = 'telegraph';
          boss.eyeOpen = true;
          boss.stateTimer = boss.phase === 3 ? 0.5 : 0.72;
        }
        break;
      case 'telegraph':
        if (boss.stateTimer <= 0) {
          // Fires a large deflectable dark orb (hit with sword or Mirror Aegis to stun Malakor!)
          const spd = boss.phase === 3 ? 105 : 88;
          cb.spawnProjectile({
            kind: 'dark_orb', fromPlayer: false,
            x: cx, y: cy,
            vx: Math.cos(angleToPlayer) * spd,
            vy: Math.sin(angleToPlayer) * spd,
            dir: 'down', life: 3.0, maxLife: 3.0, damage: 2,
          });
          if (boss.phase >= 2) {
            for (const off of [-0.45, 0.45]) {
              cb.spawnProjectile({
                kind: 'boss_orb', fromPlayer: false,
                x: cx, y: cy,
                vx: Math.cos(angleToPlayer + off) * 76,
                vy: Math.sin(angleToPlayer + off) * 76,
                dir: 'down', life: 2.2, maxLife: 2.2, damage: 1,
              });
            }
          }
          boss.state = 'attack';
          boss.stateTimer = 0.85;
        }
        break;
      case 'attack':
        if (boss.stateTimer <= 0) {
          boss.state = 'teleport';
          boss.stateTimer = 0.35;
        }
        break;
      case 'teleport':
        if (boss.stateTimer <= 0) {
          boss.x = 44 + Math.random() * (ROOM_WIDTH - 120);
          boss.y = 42 + Math.random() * 68;
          boss.state = 'walk';
          boss.eyeOpen = false;
          boss.stateTimer = boss.phase === 3 ? 0.9 : 1.35;
        }
        break;
      case 'dash':
        boss.state = 'walk';
        break;
    }
    return;
  }

  // --- SYLVAROK / CRYOLUX / IGNIS ---
  switch (boss.state) {
    case 'idle':
      if (boss.stateTimer <= 0) { boss.state = 'walk'; boss.stateTimer = 1.25; }
      break;
    case 'walk': {
      boss.eyeOpen = false;
      const spd =
        boss.bossType === 'cryolux'
          ? boss.phase === 3 ? 48 : 34
          : boss.bossType === 'ignis'
            ? boss.phase === 3 ? 38 : 26
            : boss.phase === 3 ? 42 : 26;
      if (boss.bossType === 'cryolux') {
        boss.x += Math.cos(boss.orbitAngle) * spd * dt;
        boss.y += Math.sin(boss.orbitAngle * 1.4) * (spd * 0.65) * dt;
      } else {
        boss.x += Math.cos(angleToPlayer) * spd * dt;
        boss.y += Math.sin(angleToPlayer) * spd * dt;
      }
      clampBossArena(boss);
      if (boss.stateTimer <= 0) {
        boss.state = 'telegraph';
        boss.eyeOpen = true;
        boss.stateTimer = boss.phase === 3 ? 0.48 : 0.72;
      }
      break;
    }
    case 'telegraph':
      boss.eyeOpen = true;
      if (boss.stateTimer <= 0) {
        const doDash = (boss.phase >= 2 || boss.bossType === 'ignis') && Math.random() < 0.45;
        if (doDash) {
          boss.state = 'dash';
          boss.dashTargetX = Math.max(36, Math.min(ROOM_WIDTH - 68, px - 16));
          boss.dashTargetY = Math.max(36, Math.min(ROOM_HEIGHT - 72, py - 16));
          boss.stateTimer = 0.62;
          cb.onRoar();
        } else {
          boss.state = 'attack';
          boss.stateTimer = 0.55;
          const kind = boss.bossType === 'cryolux' ? 'frost_orb' : 'boss_orb';
          const spread = boss.phase === 3 ? [-0.5, -0.25, 0, 0.25, 0.5] : [-0.34, 0, 0.34];
          const spd = boss.phase === 3 ? 104 : 86;
          for (const off of spread) {
            cb.spawnProjectile({
              kind, fromPlayer: false,
              x: cx, y: cy,
              vx: Math.cos(angleToPlayer + off) * spd,
              vy: Math.sin(angleToPlayer + off) * spd,
              dir: 'down', life: 2.3, maxLife: 2.3, damage: 1,
            });
          }
        }
      }
      break;
    case 'attack':
      boss.eyeOpen = true;
      if (boss.stateTimer <= 0) {
        boss.state = 'walk';
        boss.stateTimer = boss.phase === 3 ? 0.9 : 1.45;
        boss.eyeOpen = false;
      }
      break;
    case 'dash': {
      boss.eyeOpen = true;
      const dx = boss.dashTargetX - boss.x;
      const dy = boss.dashTargetY - boss.y;
      const dist = Math.hypot(dx, dy);
      const spd = boss.phase === 3 ? 136 : 114;
      if (dist > 6 && boss.stateTimer > 0) {
        boss.x += (dx / dist) * spd * dt;
        boss.y += (dy / dist) * spd * dt;
        clampBossArena(boss);
      } else {
        cb.shake(0.8);
        cb.onExplode(boss.x + 16, boss.y + 24);
        const count = boss.bossType === 'ignis' ? (boss.phase === 3 ? 10 : 8) : (boss.phase === 3 ? 8 : 6);
        const kind = boss.bossType === 'cryolux' ? 'frost_orb' : 'boss_orb';
        for (let i = 0; i < count; i++) {
          const a = (Math.PI * 2 * i) / count;
          cb.spawnProjectile({
            kind, fromPlayer: false,
            x: boss.x + 16, y: boss.y + 16,
            vx: Math.cos(a) * 86, vy: Math.sin(a) * 86,
            dir: 'down', life: 2.2, maxLife: 2.2, damage: 1,
          });
        }
        boss.state = 'walk';
        boss.stateTimer = boss.phase === 3 ? 1.0 : 1.4;
      }
      break;
    }
    case 'teleport':
      boss.state = 'walk';
      break;
  }
}

function clampBossArena(boss: BossEntity): void {
  boss.x = Math.max(36, Math.min(ROOM_WIDTH - 68, boss.x));
  boss.y = Math.max(36, Math.min(ROOM_HEIGHT - 76, boss.y));
}
