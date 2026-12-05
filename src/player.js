// Grid-aligned Player controller: Walk, Run (2x), Bicycle (3x), Surface Swim, Underwater Float-Swim.
// Handles facing-before-moving, dust puffs, sand footprints, water ripples, and bump recoil.

import { TILE_SIZE, TILES } from "./assets.js";

const DIR_VEC = {
  down: { x: 0, y: 1 },
  up: { x: 0, y: -1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 }
};

export class Player {
  constructor(assets) {
    this.assets = assets;
    this.name = "Traveler";
    this.appearance = {
      gender: "boy",
      hairColor: "#1f2937",
      skinColor: "#eab691",
      topStyle: "hoodie",
      topColor: "#2563eb",
      bottomColor: "#1e293b",
      shoesColor: "#dc2626",
      hasCap: true,
      capColor: "#e11d48"
    };
    this.sheet = this.assets.buildCharacterSheet(this.appearance);

    this.tx = 21;
    this.ty = 47;
    this.px = this.tx * TILE_SIZE;
    this.py = this.ty * TILE_SIZE;
    this.dir = "down";

    this.moving = false;
    this.fromTx = this.tx;
    this.fromTy = this.ty;
    this.toTx = this.tx;
    this.toTy = this.ty;
    this.moveProgress = 0;

    this.turnGrace = 0;
    this.lastInputDir = null;
    this.walkAnimTimer = 0;
    this.walkFrame = 0;
    this.stepSoundFlag = false;

    this.hasRunningShoes = false;
    this.hasBike = false;
    this.onBike = false;
    this.swimming = false;

    this.bumpPlayedThisHold = false;
    this.bumpTimer = 0;

    // Visual particle trails
    this.particles = []; // { x, y, type, life, maxLife, radius }
    this.footprints = []; // { x, y, dir, life }
  }

  setAppearance(partial) {
    this.appearance = { ...this.appearance, ...partial };
    this.sheet = this.assets.buildCharacterSheet(this.appearance);
  }

  teleport(tx, ty, dir = "down") {
    this.tx = tx;
    this.ty = ty;
    this.fromTx = tx;
    this.fromTy = ty;
    this.toTx = tx;
    this.toTy = ty;
    this.px = tx * TILE_SIZE;
    this.py = ty * TILE_SIZE;
    this.dir = dir;
    this.moving = false;
    this.moveProgress = 0;
  }

  getSpeedTilesPerSec(isUnderwater, runningInput) {
    if (isUnderwater) return 3.4;
    if (this.swimming) return 4.0;
    if (this.onBike) return 11.8;
    if (runningInput && this.hasRunningShoes) return 8.2;
    return 4.3;
  }

  update(dt, map, npcs, input, audio, hooks = {}) {
    const isUnderwater = map.id === "underwater";
    const isIndoors = map.id === "house";

    // Auto-dismount bike indoors or underwater
    if ((isIndoors || isUnderwater) && this.onBike) {
      this.onBike = false;
      hooks.onAutoDismount?.();
    }

    // Update particles & sand footprints
    for (let i = this.particles.length - 1; i >= 0; i--) {
      this.particles[i].life -= dt;
      if (this.particles[i].type === "bubble") this.particles[i].y -= 14 * dt;
      if (this.particles[i].life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.footprints.length - 1; i >= 0; i--) {
      this.footprints[i].life -= dt;
      if (this.footprints[i].life <= 0) this.footprints.splice(i, 1);
    }

    if (this.bumpTimer > 0) this.bumpTimer = Math.max(0, this.bumpTimer - dt);

    const dir = input.getDirection();
    const runningInput = input.isRunning();

    if (!dir) {
      this.bumpPlayedThisHold = false;
      this.turnGrace = 0;
      this.lastInputDir = null;
    }

    if (this.moving) {
      const speed = this.getSpeedTilesPerSec(isUnderwater, runningInput);
      this.moveProgress += speed * dt;
      this.walkAnimTimer += dt * (speed * 2.2);
      this.walkFrame = Math.floor(this.walkAnimTimer) % 2;

      if (!this.stepSoundFlag && this.moveProgress >= 0.48) {
        this.stepSoundFlag = true;
        if (this.onBike) {
          audio.playBikeTick();
        } else if (isUnderwater) {
          audio.playBubble(0.22);
        } else {
          const surf = map.getSurfaceType(this.toTx, this.toTy);
          audio.playFootstep(surf, runningInput && this.hasRunningShoes);
        }
      }

      if (this.moveProgress >= 1) {
        this.tx = this.toTx;
        this.ty = this.toTy;
        this.px = this.tx * TILE_SIZE;
        this.py = this.ty * TILE_SIZE;
        this.moving = false;
        this.moveProgress = 0;

        // Check tile events upon arrival
        const curTile = map.getTile(this.tx, this.ty);
        const wasSwim = this.swimming;
        this.swimming =
          isUnderwater || curTile === TILES.WATER || curTile === TILES.WATER_SHALLOW;
        if (!wasSwim && this.swimming && !isUnderwater) {
          audio.playSplash();
          hooks.onFirstSwim?.();
        }
        if (curTile === TILES.SAND && !this.onBike) {
          this.footprints.push({ x: this.tx * TILE_SIZE + 5, y: this.ty * TILE_SIZE + 12, life: 2.8 });
        }
        if (this.swimming) {
          this.particles.push({
            x: this.px + 8,
            y: this.py + 12,
            type: isUnderwater ? "bubble" : "ripple",
            life: 0.65,
            maxLife: 0.65
          });
        }

        hooks.onStepTile?.(this.tx, this.ty, curTile);
      } else {
        const t = this.moveProgress;
        this.px = (this.fromTx + (this.toTx - this.fromTx) * t) * TILE_SIZE;
        this.py = (this.fromTy + (this.toTy - this.fromTy) * t) * TILE_SIZE;
        return;
      }
    }

    // Idle state: handle new movement input
    if (!this.moving && dir) {
      if (this.dir !== dir) {
        // Classic GBA feel: face direction first
        this.dir = dir;
        this.turnGrace = 0.065;
        this.lastInputDir = dir;
        this.bumpPlayedThisHold = false;
        return;
      }
      if (this.turnGrace > 0 && this.lastInputDir === dir) {
        this.turnGrace -= dt;
        return;
      }

      const v = DIR_VEC[dir];
      const nx = this.tx + v.x;
      const ny = this.ty + v.y;

      // Check NPC collision
      const npcBlocking = npcs.some((n) => n.tx === nx && n.ty === ny);
      const nextTile = map.getTile(nx, ny);
      const isWaterTile = nextTile === TILES.WATER || nextTile === TILES.WATER_SHALLOW;

      // Auto-dismount bike at lake edge when stepping onto water
      if (this.onBike && isWaterTile) {
        this.onBike = false;
        hooks.onAutoDismount?.("Dismounted bicycle at the lake edge!");
      }

      const canEnterWater = true; // Player can wade/swim into Idukki Lake from shore/dock
      if (npcBlocking || map.isSolid(nx, ny, canEnterWater)) {
        if (!this.bumpPlayedThisHold) {
          this.bumpPlayedThisHold = true;
          this.bumpTimer = 0.14;
          audio.playBump();
          hooks.onBump?.(nx, ny, nextTile);
        }
        return;
      }

      // Start step
      this.fromTx = this.tx;
      this.fromTy = this.ty;
      this.toTx = nx;
      this.toTy = ny;
      this.moving = true;
      this.moveProgress = 0;
      this.stepSoundFlag = false;

      if ((runningInput && this.hasRunningShoes) || this.onBike) {
        if (!isUnderwater && !isWaterTile) {
          this.particles.push({
            x: this.px + 8,
            y: this.py + 14,
            type: "dust",
            life: 0.35,
            maxLife: 0.35
          });
        }
      }
    }
  }

  getFrontTile() {
    const v = DIR_VEC[this.dir] || DIR_VEC.down;
    return { x: this.tx + v.x, y: this.ty + v.y };
  }

  render(ctx, camX, camY, isUnderwater) {
    // Sand footprints
    for (const fp of this.footprints) {
      ctx.fillStyle = `rgba(120, 80, 40, ${Math.min(0.45, fp.life * 0.25)})`;
      ctx.fillRect(Math.floor(fp.x - camX), Math.floor(fp.y - camY), 2, 2);
      ctx.fillRect(Math.floor(fp.x + 4 - camX), Math.floor(fp.y + 1 - camY), 2, 2);
    }

    // Particles (dust, ripples, bubbles)
    for (const p of this.particles) {
      const a = Math.max(0, p.life / p.maxLife);
      const sx = Math.floor(p.x - camX);
      const sy = Math.floor(p.y - camY);
      if (p.type === "dust") {
        ctx.fillStyle = `rgba(241, 245, 249, ${a * 0.75})`;
        ctx.fillRect(sx - 2, sy - 2, 4, 4);
      } else if (p.type === "ripple") {
        ctx.strokeStyle = `rgba(186, 230, 253, ${a * 0.85})`;
        ctx.lineWidth = 1;
        const r = Math.floor((1 - a) * 8) + 3;
        ctx.strokeRect(sx - r, sy - Math.floor(r / 2), r * 2, r);
      } else if (p.type === "bubble") {
        ctx.fillStyle = `rgba(224, 242, 254, ${a * 0.8})`;
        ctx.fillRect(sx, sy, 2, 2);
      }
    }

    const drawX = Math.floor(this.px - camX) - 2;
    const bumpOffset = this.bumpTimer > 0 ? (Math.sin(this.bumpTimer * 60) * 1.5) : 0;
    const floatY = isUnderwater ? Math.sin(performance.now() * 0.004) * 1.5 : 0;
    const drawY = Math.floor(this.py - camY) - 7 + bumpOffset + floatY;

    if (!this.swimming && !isUnderwater && this.assets.shadowCanvas) {
      ctx.drawImage(this.assets.shadowCanvas, Math.floor(this.px - camX), Math.floor(this.py - camY) + 10);
    }

    let sprite;
    if (this.swimming || isUnderwater) {
      const idx = this.moving ? this.walkFrame : Math.floor(performance.now() / 450) % 2;
      sprite = this.sheet.swim[idx][this.dir];
    } else if (this.onBike) {
      const idx = this.moving ? this.walkFrame : 0;
      sprite = this.sheet.bike[idx][this.dir];
    } else if (this.moving) {
      sprite = this.walkFrame === 0 ? this.sheet.walk1[this.dir] : this.sheet.walk2[this.dir];
    } else {
      sprite = this.sheet.idle[this.dir];
    }

    ctx.drawImage(sprite, drawX, Math.floor(drawY));
  }
}
