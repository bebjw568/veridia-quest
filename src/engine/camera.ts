import { PLAYFIELD_HEIGHT, VIEW_WIDTH } from '../types/game.ts';

export class Camera {
  x = 0;
  y = 0;
  private shakeTrauma = 0;
  private shakeX = 0;
  private shakeY = 0;

  snapTo(targetX: number, targetY: number, maxW: number, maxH: number): void {
    this.x = clamp(targetX - VIEW_WIDTH / 2, 0, Math.max(0, maxW - VIEW_WIDTH));
    this.y = clamp(targetY - PLAYFIELD_HEIGHT / 2, 0, Math.max(0, maxH - PLAYFIELD_HEIGHT));
  }

  follow(targetX: number, targetY: number, maxW: number, maxH: number, dt: number): void {
    const desiredX = clamp(targetX - VIEW_WIDTH / 2, 0, Math.max(0, maxW - VIEW_WIDTH));
    const desiredY = clamp(targetY - PLAYFIELD_HEIGHT / 2, 0, Math.max(0, maxH - PLAYFIELD_HEIGHT));
    const alpha = Math.min(1, dt * 8);
    this.x += (desiredX - this.x) * alpha;
    this.y += (desiredY - this.y) * alpha;
  }

  addShake(amount: number): void {
    this.shakeTrauma = Math.min(1, Math.max(this.shakeTrauma, amount));
  }

  updateShake(dt: number): void {
    if (this.shakeTrauma > 0) {
      this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 2.8);
      const power = this.shakeTrauma * this.shakeTrauma * 5;
      this.shakeX = Math.round((Math.random() * 2 - 1) * power);
      this.shakeY = Math.round((Math.random() * 2 - 1) * power);
    } else {
      this.shakeX = 0;
      this.shakeY = 0;
    }
  }

  get renderX(): number {
    return Math.round(this.x) + this.shakeX;
  }

  get renderY(): number {
    return Math.round(this.y) + this.shakeY;
  }
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}
