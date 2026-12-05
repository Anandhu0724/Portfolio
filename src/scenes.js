// Scene Manager: overworld, house interior, underwater world,
// smooth camera with strict edge clamping, iris/fade transitions, day/night lighting, and Y-sorted drawing.

import { TILE_SIZE, TILES } from "./assets.js";
import { createHouseMap, createOverworldMap, createUnderwaterMap } from "./map.js";

export class SceneManager {
  constructor(assets, worldLife) {
    this.assets = assets;
    this.worldLife = worldLife;
    this.maps = {
      overworld: createOverworldMap(assets),
      house: createHouseMap(assets),
      underwater: createUnderwaterMap(assets)
    };
    this.currentId = "overworld";
    this.camX = 0;
    this.camY = 0;
    this.shakeTimer = 0;
    this.shakeAmp = 0;

    // Scene transition overlay
    this.transition = {
      active: false,
      phase: "idle", // "out" | "in"
      progress: 0,
      onMidpoint: null
    };
    this.doorAnim = null; // { tx, ty, timer }

    // Day/night clock (0..1; 0.35 = bright day, 0.85 = night)
    this.timeOfDay = 0.32;
    this.dayNightPaused = false;
    this.isRaining = false;
  }

  get map() {
    return this.maps[this.currentId];
  }

  isNight() {
    return this.timeOfDay >= 0.72 || this.timeOfDay < 0.2;
  }

  triggerShake(amp = 2.5, duration = 0.16) {
    this.shakeAmp = amp;
    this.shakeTimer = duration;
  }

  triggerDoorAnim(tx, ty) {
    this.doorAnim = { tx, ty, timer: 0.25 };
  }

  switchScene(targetId, onMidpoint) {
    if (this.transition.active) return;
    this.transition = {
      active: true,
      phase: "out",
      progress: 0,
      onMidpoint: () => {
        this.currentId = targetId;
        onMidpoint?.();
      }
    };
  }

  update(dt, player, viewW, viewH, reducedMotion) {
    if (!this.dayNightPaused) {
      // Full 24h cycle every ~4 minutes
      this.timeOfDay = (this.timeOfDay + dt / 240) % 1;
    }

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }
    if (this.doorAnim) {
      this.doorAnim.timer -= dt;
      if (this.doorAnim.timer <= 0) this.doorAnim = null;
    }

    // Scene fade transition
    if (this.transition.active) {
      this.transition.progress += dt * 3.4;
      if (this.transition.phase === "out" && this.transition.progress >= 1) {
        this.transition.onMidpoint?.();
        this.transition.phase = "in";
        this.transition.progress = 0;
      } else if (this.transition.phase === "in" && this.transition.progress >= 1) {
        this.transition.active = false;
        this.transition.phase = "idle";
      }
    }

    // Smooth camera following player & clamped strictly inside map bounds
    const m = this.map;
    const mapW = m.w * TILE_SIZE;
    const mapH = m.h * TILE_SIZE;
    let targetCamX = player.px + TILE_SIZE / 2 - viewW / 2;
    let targetCamY = player.py + TILE_SIZE / 2 - viewH / 2;

    if (mapW <= viewW) {
      targetCamX = -(viewW - mapW) / 2;
    } else {
      targetCamX = Math.max(0, Math.min(mapW - viewW, targetCamX));
    }

    if (mapH <= viewH) {
      targetCamY = -(viewH - mapH) / 2;
    } else {
      targetCamY = Math.max(0, Math.min(mapH - viewH, targetCamY));
    }

    if (this.camX === 0 && this.camY === 0) {
      this.camX = targetCamX;
      this.camY = targetCamY;
    } else {
      const lerp = Math.min(1, dt * 12);
      this.camX += (targetCamX - this.camX) * lerp;
      this.camY += (targetCamY - this.camY) * lerp;
    }

    // Re-clamp after lerp so camera never drifts outside map
    if (mapW > viewW) this.camX = Math.max(0, Math.min(mapW - viewW, this.camX));
    if (mapH > viewH) this.camY = Math.max(0, Math.min(mapH - viewH, this.camY));

    if (!reducedMotion && this.shakeTimer > 0) {
      this.camX += (Math.random() - 0.5) * this.shakeAmp;
      this.camY += (Math.random() - 0.5) * this.shakeAmp;
    }
  }

  render(ctx, viewW, viewH, player, npcs, nearbyTarget, opts = {}) {
    const { showNameTag = true, reducedMotion = false, animTime = 0 } = opts;
    const m = this.map;
    const isNight = this.isNight();
    const camX = Math.round(this.camX);
    const camY = Math.round(this.camY);

    ctx.fillStyle = m.id === "underwater" ? "#0b3b60" : m.id === "house" ? "#1e1b2e" : "#183018";
    ctx.fillRect(0, 0, viewW, viewH);

    // 1. Chunked Ground + Animated Tiles
    m.renderGround(ctx, camX, camY, viewW, viewH, animTime * 3, isNight);

    // Subtle glow on signposts / interactive terminals
    if (m.id === "overworld") {
      const pulse = 0.2 + 0.15 * Math.sin(animTime * 4);
      for (const [key, info] of m.interactables.entries()) {
        if (info.type === "sign" || info.type === "modal" || info.type === "dive_prompt") {
          const [ix, iy] = key.split(",").map(Number);
          const sx = ix * TILE_SIZE - camX;
          const sy = iy * TILE_SIZE - camY;
          if (sx < -16 || sy < -16 || sx > viewW + 16 || sy > viewH + 16) continue;
          ctx.fillStyle =
            info.modal === "hackathon"
              ? `rgba(34, 211, 238, ${pulse})`
              : `rgba(250, 204, 21, ${pulse * 0.7})`;
          ctx.fillRect(sx + 2, sy + 13, 12, 2);
        }
      }
    }

    // 2. Collectibles
    for (const c of m.collectibles) {
      if (c.collected) continue;
      const sx = c.tx * TILE_SIZE - camX;
      const sy = c.ty * TILE_SIZE - camY;
      if (sx < -16 || sy < -16 || sx > viewW + 16 || sy > viewH + 16) continue;
      const frame = Math.floor(animTime * 5) % this.assets.collectibleFrames.length;
      ctx.drawImage(this.assets.collectibleFrames[frame], sx, sy);
    }

    // 3. Y-sorted Renderables (Buildings, NPCs, Player)
    const drawList = [];

    for (const b of m.buildings) {
      const bx = b.tx * TILE_SIZE - camX;
      const by = b.ty * TILE_SIZE - camY;
      const bw = b.wTiles * TILE_SIZE;
      const bh = b.hTiles * TILE_SIZE;
      if (bx + bw < -16 || by + bh < -16 || bx > viewW + 16 || by > viewH + 16) continue;
      const useNight = isNight || b.key === "stage" || b.key.startsWith("tent");
      const sprite =
        this.assets.buildings.get(useNight ? `${b.key}_night` : b.key) ||
        this.assets.buildings.get(b.key);
      drawList.push({
        sortY: (b.ty + b.hTiles) * TILE_SIZE - 2,
        draw: () => {
          if (sprite) ctx.drawImage(sprite, bx, by);
          if (this.doorAnim && this.doorAnim.tx === b.doorTx && this.doorAnim.ty === b.doorTy) {
            ctx.fillStyle = "#090d16";
            ctx.fillRect(b.doorTx * TILE_SIZE - camX + 3, b.doorTy * TILE_SIZE - camY + 1, 10, 14);
          }
        }
      });
    }

    for (const n of npcs) {
      if (n.mapId !== m.id) continue;
      drawList.push({
        sortY: n.py + TILE_SIZE,
        draw: () => n.render(ctx, camX, camY, this.assets)
      });
    }

    drawList.push({
      sortY: player.py + TILE_SIZE,
      draw: () => {
        player.render(ctx, camX, camY, m.id === "underwater");
        if (showNameTag) {
          ctx.font = "bold 6px monospace";
          ctx.textAlign = "center";
          const tx = Math.floor(player.px - camX + 8);
          const ty = Math.floor(player.py - camY - 10);
          ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
          const w = Math.max(24, player.name.length * 4 + 6);
          ctx.fillRect(tx - w / 2, ty - 6, w, 8);
          ctx.fillStyle = "#f8fafc";
          ctx.fillText(player.name, tx, ty);
        }
      }
    });

    drawList.sort((a, b) => a.sortY - b.sortY);
    for (const item of drawList) item.draw();

    // 4. Interaction "!" / "A" Bubble above nearby interactable
    if (nearbyTarget) {
      const bx = Math.floor(nearbyTarget.tx * TILE_SIZE - camX + 8);
      const bob = Math.sin(animTime * 6) * 1.5;
      const by = Math.floor(nearbyTarget.ty * TILE_SIZE - camY - 12 + bob);
      ctx.fillStyle = "#fef08a";
      ctx.fillRect(bx - 5, by - 7, 10, 9);
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1;
      ctx.strokeRect(bx - 5, by - 7, 10, 9);
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 7px monospace";
      ctx.textAlign = "center";
      ctx.fillText("!", bx, by);
    }

    // 5. World Life & Atmosphere Overlays
    if (m.id === "overworld") {
      this.worldLife.renderOverworld(ctx, camX, camY, viewW, viewH, isNight, this.isRaining, reducedMotion);

      // Day/night subtle lighting tint + Hackathon Ridge twilight
      const zone = m.getZoneAt(player.tx, player.ty);
      if (zone.id === "ridge") {
        ctx.fillStyle = "rgba(15, 18, 48, 0.34)";
        ctx.fillRect(0, 0, viewW, viewH);
      } else if (isNight) {
        ctx.fillStyle = "rgba(10, 18, 45, 0.32)";
        ctx.fillRect(0, 0, viewW, viewH);
      } else if (this.timeOfDay > 0.62 && this.timeOfDay < 0.72) {
        ctx.fillStyle = "rgba(234, 88, 12, 0.12)";
        ctx.fillRect(0, 0, viewW, viewH);
      }
    } else if (m.id === "underwater") {
      this.worldLife.renderUnderwater(ctx, camX, camY, viewW, viewH);
      ctx.fillStyle = "rgba(14, 116, 144, 0.18)";
      ctx.fillRect(0, 0, viewW, viewH);
    }

    // 6. Scene Fade / Iris Transition
    if (this.transition.active) {
      const alpha =
        this.transition.phase === "out"
          ? Math.min(1, this.transition.progress)
          : Math.max(0, 1 - this.transition.progress);
      ctx.fillStyle = `rgba(5, 8, 18, ${alpha})`;
      ctx.fillRect(0, 0, viewW, viewH);
    }
  }
}
