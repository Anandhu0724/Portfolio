// NPCs (standing + roaming loops, idle animations, voice profiles) & World Life
// (butterflies, scattering birds, jumping fish, lily pads, fireflies, drifting cloud shadows, underwater bubbles).

import { TILE_SIZE, TILES } from "./assets.js";
import { FRIENDS } from "./data/portfolio.js";

const DIRS = ["down", "left", "right", "up"];
const DIR_VEC = {
  down: { x: 0, y: 1 },
  up: { x: 0, y: -1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 }
};

export class NPC {
  constructor(cfg, assets) {
    this.id = cfg.id;
    this.name = cfg.name;
    this.role = cfg.role || "";
    this.mapId = cfg.mapId;
    this.homeTx = cfg.tx;
    this.homeTy = cfg.ty;
    this.tx = cfg.tx;
    this.ty = cfg.ty;
    this.px = cfg.tx * TILE_SIZE;
    this.py = cfg.ty * TILE_SIZE;
    this.dir = cfg.dir || "down";
    this.roamRadius = cfg.roamRadius || 0;
    this.voice = cfg.voice || { blipPitch: 460, ttsPitch: 1.0, ttsRate: 1.05 };
    this.kind = cfg.kind || "standard";
    this.friendIndex = cfg.friendIndex ?? null;
    this.lines = cfg.lines || [];

    this.sheet = assets.getNpcSheet(cfg.id, cfg.appearance || {});
    this.moving = false;
    this.fromTx = this.tx;
    this.fromTy = this.ty;
    this.toTx = this.tx;
    this.toTy = this.ty;
    this.moveProgress = 0;
    this.waitTimer = 1.2 + Math.random() * 2.5;
    this.idlePhase = Math.random() * 6;
    this.paused = false;
  }

  faceToward(tx, ty) {
    const dx = tx - this.tx;
    const dy = ty - this.ty;
    if (Math.abs(dx) > Math.abs(dy)) this.dir = dx > 0 ? "right" : "left";
    else this.dir = dy > 0 ? "down" : "up";
  }

  update(dt, map, player, allNpcs) {
    this.idlePhase += dt;
    if (this.paused) return;

    if (this.moving) {
      this.moveProgress += 2.2 * dt;
      if (this.moveProgress >= 1) {
        this.tx = this.toTx;
        this.ty = this.toTy;
        this.px = this.tx * TILE_SIZE;
        this.py = this.ty * TILE_SIZE;
        this.moving = false;
        this.moveProgress = 0;
        this.waitTimer = 1.6 + Math.random() * 2.4;
      } else {
        this.px = (this.fromTx + (this.toTx - this.fromTx) * this.moveProgress) * TILE_SIZE;
        this.py = (this.fromTy + (this.toTy - this.fromTy) * this.moveProgress) * TILE_SIZE;
      }
      return;
    }

    // Idle look-around for standing NPCs
    this.waitTimer -= dt;
    if (this.waitTimer <= 0) {
      if (this.roamRadius <= 0) {
        this.dir = DIRS[Math.floor(Math.random() * DIRS.length)];
        this.waitTimer = 2.4 + Math.random() * 2.5;
        return;
      }
      const d = DIRS[Math.floor(Math.random() * DIRS.length)];
      this.dir = d;
      const v = DIR_VEC[d];
      const nx = this.tx + v.x;
      const ny = this.ty + v.y;
      const dist = Math.abs(nx - this.homeTx) + Math.abs(ny - this.homeTy);
      const occupied =
        (player.tx === nx && player.ty === ny) ||
        allNpcs.some((o) => o !== this && (o.tx === nx || o.toTx === nx) && (o.ty === ny || o.toTy === ny));
      if (dist <= this.roamRadius && !occupied && !map.isSolid(nx, ny, this.mapId === "underwater")) {
        this.fromTx = this.tx;
        this.fromTy = this.ty;
        this.toTx = nx;
        this.toTy = ny;
        this.moving = true;
        this.moveProgress = 0;
      } else {
        this.waitTimer = 1.2 + Math.random() * 1.5;
      }
    }
  }

  render(ctx, camX, camY, assets) {
    const drawX = Math.floor(this.px - camX) - 2;
    const tap = !this.moving && Math.sin(this.idlePhase * 4) > 0.92 ? -1 : 0;
    const floatY = this.mapId === "underwater" ? Math.sin(this.idlePhase * 2.5) * 1.5 : 0;
    const drawY = Math.floor(this.py - camY) - 7 + tap + floatY;

    if (this.mapId !== "underwater" && assets.shadowCanvas) {
      ctx.drawImage(assets.shadowCanvas, Math.floor(this.px - camX), Math.floor(this.py - camY) + 10);
    }
    let sprite;
    if (this.mapId === "underwater") {
      const f = Math.floor(this.idlePhase * 2.5) % 2;
      sprite = this.sheet.swim[f][this.dir];
    } else if (this.moving) {
      const f = Math.floor(this.moveProgress * 4) % 2;
      sprite = f === 0 ? this.sheet.walk1[this.dir] : this.sheet.walk2[this.dir];
    } else {
      sprite = this.sheet.idle[this.dir];
    }
    ctx.drawImage(sprite, drawX, Math.floor(drawY));
  }
}

export function createAllNpcs(assets) {
  const list = [
    new NPC(
      {
        id: "anandhu_guide",
        name: "Anandhu Krishnan",
        role: "Creator & Guide",
        mapId: "house",
        tx: 9,
        ty: 6,
        dir: "down",
        roamRadius: 0,
        kind: "guide",
        voice: { blipPitch: 440, ttsPitch: 0.98, ttsRate: 1.05 },
        appearance: {
          gender: "boy",
          hairColor: "#111827",
          skinColor: "#d99b72",
          topStyle: "hoodie",
          topColor: "#dc2626",
          bottomColor: "#0f172a",
          shoesColor: "#f8fafc",
          hasCap: false
        }
      },
      assets
    ),
    new NPC(
      {
        id: "lab_npc",
        name: "Maya · Lab Engineer",
        role: "Full-Stack Researcher",
        mapId: "overworld",
        tx: 23,
        ty: 20,
        dir: "down",
        roamRadius: 2,
        voice: { blipPitch: 560, ttsPitch: 1.2, ttsRate: 1.08 },
        appearance: {
          gender: "girl",
          hairColor: "#312e81",
          skinColor: "#eab691",
          topStyle: "jacket",
          topColor: "#0284c7",
          bottomColor: "#1e293b",
          shoesColor: "#38bdf8",
          hasCap: false
        },
        lines: [
          "Welcome to the Tech Lab District, {player}!",
          "Anandhu ships full-stack web apps with Next.js, React, TypeScript, Supabase, and Vercel—like SpotSafe for Kerala road-safety black spots and Project Snehakoodu.",
          "Step into the Tech Lab for featured builds, or the Dev Center to fetch his live GitHub repositories!"
        ]
      },
      assets
    ),
    new NPC(
      {
        id: "pond_npc",
        name: "Kernel · Linux Enthusiast",
        role: "Arch & Garuda Tinkerer",
        mapId: "overworld",
        tx: 47,
        ty: 57,
        dir: "right",
        roamRadius: 2,
        voice: { blipPitch: 390, ttsPitch: 0.88, ttsRate: 1.02 },
        appearance: {
          gender: "boy",
          hairColor: "#334155",
          skinColor: "#e5ab84",
          topStyle: "hoodie",
          topColor: "#16a34a",
          bottomColor: "#0f172a",
          shoesColor: "#22c55e",
          hasCap: true,
          capColor: "#0f172a"
        },
        lines: [
          "Hey {player}! Watching the ripples on Idukki Lake?",
          "Anandhu started dual-booting after his friend Ashvel Ipe showed him OS installs—and ended up reinstalling nearly 50 OSes off a Ventoy USB stick!",
          "From Ghost Spectre and ReviOS to Linux Mint, Lubuntu, Arch Linux, and Garuda, breaking and fixing GRUB cured his fear of breaking machines. Walk out onto the dock to dive in!"
        ]
      },
      assets
    ),
    new NPC(
      {
        id: "gym_npc",
        name: "Arjun · Arena Captain",
        role: "Campus Community Lead",
        mapId: "overworld",
        tx: 63,
        ty: 18,
        dir: "down",
        roamRadius: 0,
        voice: { blipPitch: 420, ttsPitch: 0.95, ttsRate: 1.06 },
        appearance: {
          gender: "boy",
          hairColor: "#1e293b",
          skinColor: "#d99b72",
          topStyle: "jersey",
          topColor: "#d97706",
          bottomColor: "#1e293b",
          shoesColor: "#f59e0b",
          hasCap: true,
          capColor: "#b45309"
        },
        lines: [
          "Greetings, {player}! You've reached the Leadership Arena!",
          "Here we honor Anandhu's campus work: FOSS Club MBCCET Lead, Volunteer Secretary of NSS Unit 180 (92+ blood donors & Saptadina Sahvasa Camp), IIC Student Convener, and EDC / IEDC NEST.",
          "Step through the Hall of Fame doors behind me to inspect all 4 Gym Badges!"
        ]
      },
      assets
    ),
    new NPC(
      {
        id: "ridge_npc",
        name: "Nyx · CTF Runner",
        role: "Hackathon Ridge Scout",
        mapId: "overworld",
        tx: 93,
        ty: 21,
        dir: "down",
        roamRadius: 2,
        voice: { blipPitch: 510, ttsPitch: 1.12, ttsRate: 1.1 },
        appearance: {
          gender: "girl",
          hairColor: "#7c3aed",
          skinColor: "#eab691",
          topStyle: "hoodie",
          topColor: "#6d28d9",
          bottomColor: "#0f172a",
          shoesColor: "#a855f7",
          hasCap: false
        },
        lines: [
          "Night never ends up on Hackathon Ridge, {player}!",
          "Anandhu competed in NASA International Space Apps Challenge (2025 & 2026), co-organized Hack Till Dawn and DECENDA CTF, won top honors at µQuest, and got selected for KSUM INNOVISA.",
          "Inspect the glowing CTF Terminal right beside the stage for the full dossier!"
        ]
      },
      assets
    ),
    new NPC(
      {
        id: "uw_diver",
        name: "Coral · Lake Diver",
        role: "Depths Explorer",
        mapId: "underwater",
        tx: 22,
        ty: 16,
        dir: "down",
        roamRadius: 2,
        voice: { blipPitch: 540, ttsPitch: 1.15, ttsRate: 0.98 },
        appearance: {
          gender: "girl",
          hairColor: "#0284c7",
          skinColor: "#eab691",
          topStyle: "jersey",
          topColor: "#06b6d4",
          bottomColor: "#0f172a",
          shoesColor: "#22d3ee",
          hasCap: false
        },
        lines: [
          "Blub-blub! Welcome beneath Idukki Lake, {player}!",
          "Swim west to unlock the sunken Treasure Chest of hidden skills & fun facts, or swim east to open the Time Capsule of Anandhu's journey.",
          "Whenever you're ready to breathe fresh mountain air again, swim up to the glowing Surface Portal or press B!"
        ]
      },
      assets
    )
  ];

  // Add 5 Friends' Village NPCs dynamically from FRIENDS array
  const friendCoords = [
    [85, 54],
    [95, 54],
    [105, 54],
    [89, 68],
    [101, 68]
  ];
  FRIENDS.forEach((f, idx) => {
    const [fx, fy] = friendCoords[idx];
    list.push(
      new NPC(
        {
          id: f.id,
          name: f.name,
          role: f.role,
          mapId: "overworld",
          tx: fx,
          ty: fy,
          dir: "down",
          roamRadius: 1,
          kind: "friend",
          friendIndex: idx,
          voice: { blipPitch: 430 + idx * 35, ttsPitch: 0.95 + idx * 0.06, ttsRate: 1.04 },
          appearance: {
            gender: idx % 2 === 0 ? "boy" : "girl",
            hairColor: ["#1e293b", "#7c2d12", "#0f172a", "#4c1d95", "#334155"][idx],
            skinColor: "#e2a77f",
            topStyle: ["hoodie", "kurta", "jersey", "jacket", "hoodie"][idx],
            topColor: f.shirtColor || "#3b82f6",
            bottomColor: "#1e293b",
            shoesColor: "#f8fafc",
            hasCap: idx === 0
          },
          lines: f.dialogue
        },
        assets
      )
    );
  });

  return list;
}

export class WorldLifeManager {
  constructor() {
    this.butterflies = [];
    this.birds = [];
    this.fish = [];
    this.lilyPads = [];
    this.fireflies = [];
    this.clouds = [];
    this.rainDrops = [];
    this.uwBubbles = [];
    this.initEntities();
  }

  initEntities() {
    // Butterflies near Start Village & Friends' Village
    for (let i = 0; i < 16; i++) {
      const inFriends = i >= 8;
      this.butterflies.push({
        x: (inFriends ? 80 + Math.random() * 28 : 12 + Math.random() * 24) * TILE_SIZE,
        y: (inFriends ? 48 + Math.random() * 24 : 44 + Math.random() * 18) * TILE_SIZE,
        vx: (Math.random() - 0.5) * 14,
        vy: (Math.random() - 0.5) * 14,
        color: i % 2 === 0 ? "#facc15" : "#f472b6",
        phase: Math.random() * 6
      });
    }
    // Birds on paths
    for (let i = 0; i < 10; i++) {
      this.birds.push({
        x: (16 + Math.random() * 75) * TILE_SIZE,
        y: (22 + Math.random() * 34) * TILE_SIZE,
        homeX: 0,
        homeY: 0,
        fleeing: false,
        fleeTimer: 0,
        vx: 0,
        vy: 0,
        phase: Math.random() * 6
      });
      this.birds[i].homeX = this.birds[i].x;
      this.birds[i].homeY = this.birds[i].y;
    }
    // Lily pads & jumping fish in Idukki Lake (x: 41..68, y: 64..78)
    for (let i = 0; i < 14; i++) {
      this.lilyPads.push({
        x: (42 + Math.random() * 25) * TILE_SIZE,
        y: (64 + Math.random() * 13) * TILE_SIZE,
        phase: Math.random() * 6
      });
    }
    for (let i = 0; i < 6; i++) {
      this.fish.push({
        x: (43 + Math.random() * 23) * TILE_SIZE,
        y: (65 + Math.random() * 11) * TILE_SIZE,
        jumpTimer: 1 + Math.random() * 5,
        jumping: false,
        jumpProgress: 0
      });
    }
    // Fireflies (night + Hackathon Ridge)
    for (let i = 0; i < 36; i++) {
      const ridge = i < 14;
      this.fireflies.push({
        x: (ridge ? 83 + Math.random() * 28 : 10 + Math.random() * 98) * TILE_SIZE,
        y: (ridge ? 10 + Math.random() * 28 : 12 + Math.random() * 66) * TILE_SIZE,
        phase: Math.random() * 10,
        ridgeOnly: ridge
      });
    }
    // Drifting clouds
    for (let i = 0; i < 10; i++) {
      this.clouds.push({
        x: Math.random() * 120 * TILE_SIZE,
        y: (6 + Math.random() * 76) * TILE_SIZE,
        w: 48 + Math.random() * 48,
        h: 20 + Math.random() * 14,
        speed: 6 + Math.random() * 6
      });
    }
    // Raindrops
    for (let i = 0; i < 70; i++) {
      this.rainDrops.push({
        x: Math.random(),
        y: Math.random(),
        speed: 1.4 + Math.random() * 0.6
      });
    }
    // Underwater ambient bubbles
    for (let i = 0; i < 28; i++) {
      this.uwBubbles.push({
        x: (3 + Math.random() * 38) * TILE_SIZE,
        y: (3 + Math.random() * 26) * TILE_SIZE,
        speed: 10 + Math.random() * 12,
        r: Math.random() < 0.5 ? 2 : 3
      });
    }
  }

  update(dt, player, isNight, isRaining, reducedMotion) {
    if (reducedMotion) return;

    // Butterflies scatter near player
    for (const b of this.butterflies) {
      b.phase += dt * 8;
      const dx = b.x - player.px;
      const dy = b.y - player.py;
      const d = Math.hypot(dx, dy);
      if (d < 36 && d > 1) {
        b.vx = (dx / d) * 32;
        b.vy = (dy / d) * 32;
      } else if (Math.random() < 0.03) {
        b.vx = (Math.random() - 0.5) * 14;
        b.vy = (Math.random() - 0.5) * 14;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }

    // Birds scatter into air
    for (const bird of this.birds) {
      bird.phase += dt * 6;
      if (!bird.fleeing && Math.hypot(bird.x - player.px, bird.y - player.py) < 42) {
        bird.fleeing = true;
        bird.fleeTimer = 2.4;
        const ang = Math.atan2(bird.y - player.py, bird.x - player.px);
        bird.vx = Math.cos(ang) * 58;
        bird.vy = Math.sin(ang) * 48 - 22;
      }
      if (bird.fleeing) {
        bird.x += bird.vx * dt;
        bird.y += bird.vy * dt;
        bird.fleeTimer -= dt;
        if (bird.fleeTimer <= 0) {
          bird.fleeing = false;
          bird.x = bird.homeX;
          bird.y = bird.homeY;
        }
      }
    }

    // Jumping fish
    for (const f of this.fish) {
      if (f.jumping) {
        f.jumpProgress += dt * 1.4;
        if (f.jumpProgress >= 1) {
          f.jumping = false;
          f.jumpTimer = 2 + Math.random() * 5;
        }
      } else {
        f.jumpTimer -= dt;
        if (f.jumpTimer <= 0) {
          f.jumping = true;
          f.jumpProgress = 0;
        }
      }
    }

    for (const c of this.clouds) {
      c.x += c.speed * dt;
      if (c.x > 125 * TILE_SIZE) c.x = -c.w;
    }
    for (const f of this.fireflies) f.phase += dt * 3;
    for (const lp of this.lilyPads) lp.phase += dt * 1.6;
    if (isRaining) {
      for (const r of this.rainDrops) {
        r.y += r.speed * dt;
        r.x -= 0.25 * dt;
        if (r.y > 1) r.y -= 1;
        if (r.x < 0) r.x += 1;
      }
    }
    for (const ub of this.uwBubbles) {
      ub.y -= ub.speed * dt;
      if (ub.y < 32) ub.y = 29 * TILE_SIZE;
    }
  }

  renderOverworld(ctx, camX, camY, viewW, viewH, isNight, isRaining, reducedMotion) {
    // Lily pads & jumping fish
    for (const lp of this.lilyPads) {
      const sx = Math.floor(lp.x - camX + Math.sin(lp.phase) * 1);
      const sy = Math.floor(lp.y - camY);
      if (sx < -12 || sy < -12 || sx > viewW + 12 || sy > viewH + 12) continue;
      ctx.fillStyle = "#16a34a";
      ctx.fillRect(sx, sy, 8, 6);
      ctx.fillStyle = "#4ade80";
      ctx.fillRect(sx + 1, sy + 1, 5, 4);
      ctx.fillStyle = "#f472b6";
      ctx.fillRect(sx + 3, sy + 2, 2, 2);
    }

    for (const f of this.fish) {
      const sx = Math.floor(f.x - camX);
      const sy = Math.floor(f.y - camY);
      if (sx < -16 || sy < -16 || sx > viewW + 16 || sy > viewH + 16) continue;
      if (f.jumping) {
        const arc = Math.sin(f.jumpProgress * Math.PI) * 12;
        ctx.fillStyle = "#fb923c";
        ctx.fillRect(sx + Math.floor(f.jumpProgress * 8), Math.floor(sy - arc), 5, 3);
        ctx.fillStyle = "rgba(224, 242, 254, 0.75)";
        ctx.fillRect(sx - 2, sy + 2, 10, 2);
      } else {
        ctx.fillStyle = "rgba(15, 23, 42, 0.28)";
        ctx.fillRect(sx, sy, 6, 3);
      }
    }

    // Birds
    for (const bird of this.birds) {
      const sx = Math.floor(bird.x - camX);
      const sy = Math.floor(bird.y - camY);
      if (sx < -12 || sy < -12 || sx > viewW + 12 || sy > viewH + 12) continue;
      const hop = bird.fleeing ? 0 : Math.abs(Math.sin(bird.phase)) * 2;
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(sx, Math.floor(sy - hop), 4, 3);
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(sx + 4, Math.floor(sy - hop + 1), 1, 1);
    }

    // Butterflies
    for (const b of this.butterflies) {
      const sx = Math.floor(b.x - camX);
      const sy = Math.floor(b.y - camY);
      if (sx < -8 || sy < -8 || sx > viewW + 8 || sy > viewH + 8) continue;
      const wing = Math.sin(b.phase) > 0 ? 3 : 1;
      ctx.fillStyle = b.color;
      ctx.fillRect(sx - wing, sy, wing, 2);
      ctx.fillRect(sx + 1, sy, wing, 2);
    }

    // Cloud shadows
    if (!reducedMotion) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.11)";
      for (const c of this.clouds) {
        const sx = Math.floor(c.x - camX);
        const sy = Math.floor(c.y - camY);
        if (sx + c.w < 0 || sy + c.h < 0 || sx > viewW || sy > viewH) continue;
        ctx.fillRect(sx, sy, c.w, c.h);
      }
    }

    // Fireflies at night or on Hackathon Ridge
    for (const f of this.fireflies) {
      if (!isNight && !f.ridgeOnly) continue;
      const sx = Math.floor(f.x - camX);
      const sy = Math.floor(f.y - camY);
      if (sx < -4 || sy < -4 || sx > viewW + 4 || sy > viewH + 4) continue;
      const glow = 0.4 + 0.6 * Math.abs(Math.sin(f.phase));
      ctx.fillStyle = `rgba(250, 204, 21, ${glow})`;
      ctx.fillRect(sx, sy, 2, 2);
    }

    // Rain overlay
    if (isRaining && !reducedMotion) {
      ctx.strokeStyle = "rgba(186, 230, 253, 0.48)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const r of this.rainDrops) {
        const rx = Math.floor(r.x * viewW);
        const ry = Math.floor(r.y * viewH);
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 2, ry + 6);
      }
      ctx.stroke();
    }
  }

  renderUnderwater(ctx, camX, camY, viewW, viewH) {
    // Diagonal sunlit rays from surface
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const rx = ((i * 140 - camX * 0.4) % (viewW + 120));
      const grad = ctx.createLinearGradient(rx, 0, rx + 50, viewH);
      grad.addColorStop(0, "rgba(186, 230, 253, 0.18)");
      grad.addColorStop(1, "rgba(186, 230, 253, 0.0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.lineTo(rx + 28, 0);
      ctx.lineTo(rx + 78, viewH);
      ctx.lineTo(rx + 36, viewH);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Floating bubbles
    ctx.fillStyle = "rgba(224, 242, 254, 0.65)";
    for (const ub of this.uwBubbles) {
      const sx = Math.floor(ub.x - camX);
      const sy = Math.floor(ub.y - camY);
      if (sx < -6 || sy < -6 || sx > viewW + 6 || sy > viewH + 6) continue;
      ctx.fillRect(sx, sy, ub.r, ub.r);
    }
  }
}
