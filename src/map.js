// World map generator (120x90 open world + House Interior + Underwater Scene)
// Uses a seeded PRNG for reproducible terrain and pre-renders static tiles into 16x16-tile chunks.

import { TILES, TILE_SIZE } from "./assets.js";
import { COLLECTIBLES, FRIENDS } from "./data/portfolio.js";

export const OVERWORLD_W = 120;
export const OVERWORLD_H = 90;
export const CHUNK_TILES = 16;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const ZONES = [
  {
    id: "village",
    name: "Start Village",
    subtitle: "About Anandhu & Tech Inventory",
    x1: 8, y1: 40, x2: 39, y2: 67,
    spawn: { x: 21, y: 48 },
    color: "#22c55e",
    music: "village",
    ambience: "village"
  },
  {
    id: "lab",
    name: "Tech Lab District",
    subtitle: "Projects Showcase & Live GitHub",
    x1: 8, y1: 6, x2: 46, y2: 37,
    spawn: { x: 23, y: 21 },
    color: "#0ea5e9",
    music: "lab",
    ambience: "lab"
  },
  {
    id: "arena",
    name: "Leadership Arena",
    subtitle: "Hall of Fame & Campus Badges",
    x1: 47, y1: 6, x2: 80, y2: 36,
    spawn: { x: 63, y: 19 },
    color: "#f59e0b",
    music: "arena",
    ambience: "village"
  },
  {
    id: "ridge",
    name: "Hackathon Ridge",
    subtitle: "Night Highlands & CTF Terminal",
    x1: 81, y1: 6, x2: 114, y2: 41,
    spawn: { x: 96, y: 23 },
    color: "#8b5cf6",
    music: "ridge",
    ambience: "ridge"
  },
  {
    id: "friends",
    name: "Friends' Village",
    subtitle: "Thank-You Town & Mentors",
    x1: 77, y1: 43, x2: 114, y2: 81,
    spawn: { x: 95, y: 58 },
    color: "#ec4899",
    music: "village",
    ambience: "village"
  },
  {
    id: "lake",
    name: "Idukki Lake",
    subtitle: "Dock, Linux Shore & Dive Spot",
    x1: 35, y1: 58, x2: 75, y2: 84,
    spawn: { x: 52, y: 58 },
    color: "#38bdf8",
    music: "lake",
    ambience: "lake"
  },
  {
    id: "forest",
    name: "Forest & Mountain Paths",
    subtitle: "Crossroads, Collectibles & Trails",
    x1: 40, y1: 37, x2: 76, y2: 57,
    spawn: { x: 56, y: 47 },
    color: "#16a34a",
    music: "village",
    ambience: "forest"
  }
];

const SOLID_TILES = new Set([
  TILES.TREE_OAK,
  TILES.TREE_PINE,
  TILES.TREE_PALM,
  TILES.CLIFF_WALL,
  TILES.FENCE,
  TILES.LAMP,
  TILES.SIGNPOST,
  TILES.NOTICE_BOARD,
  TILES.MAILBOX,
  TILES.CTF_TERMINAL,
  TILES.LETS_TALK_SIGN,
  TILES.BUSH,
  TILES.WALL_INDOOR,
  TILES.WARDROBE,
  TILES.DESK_PC,
  TILES.BED,
  TILES.MIRROR_FRAME,
  TILES.PLANT_POT,
  TILES.UW_ROCK,
  TILES.UW_WALL,
  TILES.UW_CORAL_PINK,
  TILES.UW_CORAL_CYAN,
  TILES.UW_CHEST,
  TILES.UW_CAPSULE
]);

const ANIMATED_TILES = new Set([
  TILES.WATER,
  TILES.WATER_SHALLOW,
  TILES.FLOWER_RED,
  TILES.FLOWER_BLUE,
  TILES.FLOWER_GOLD,
  TILES.UW_SEAWEED,
  TILES.UW_SURFACE_EXIT
]);

export class WorldMap {
  constructor(id, w, h, assets) {
    this.id = id;
    this.w = w;
    this.h = h;
    this.assets = assets;
    this.tiles = new Uint16Array(w * h);
    this.solidMask = new Uint8Array(w * h); // extra solid mask for building footprints
    this.buildings = []; // { key, tx, ty, wTiles, hTiles, doorTx, doorTy, action }
    this.interactables = new Map(); // "x,y" -> { type, data }
    this.doors = new Map(); // "x,y" -> { action, target }
    this.collectibles = []; // { id, tx, ty, item, collected }
    this.chunks = new Map(); // "cx,cy" -> canvas
    this.chunkNight = false;
  }

  idx(x, y) {
    return y * this.w + x;
  }

  inBounds(x, y) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }

  getTile(x, y) {
    if (!this.inBounds(x, y)) return TILES.CLIFF_WALL;
    return this.tiles[this.idx(x, y)];
  }

  setTile(x, y, tileId) {
    if (!this.inBounds(x, y)) return;
    this.tiles[this.idx(x, y)] = tileId;
  }

  fillRect(x1, y1, x2, y2, tileId) {
    for (let y = y1; y <= y2; y++) {
      for (let x = x1; x <= x2; x++) {
        this.setTile(x, y, tileId);
      }
    }
  }

  carvePath(x1, y1, x2, y2, tileId = TILES.PATH_DIRT, halfWidth = 1) {
    const cx = Math.min(x1, x2);
    const cx2 = Math.max(x1, x2);
    const cy = Math.min(y1, y2);
    const cy2 = Math.max(y1, y2);
    // Horizontal then vertical
    this.fillRect(cx - halfWidth, y1 - halfWidth, cx2 + halfWidth, y1 + halfWidth, tileId);
    this.fillRect(x2 - halfWidth, cy - halfWidth, x2 + halfWidth, cy2 + halfWidth, tileId);
  }

  placeBuilding(key, tx, ty, wTiles, hTiles, doorOffsetX, action) {
    const b = {
      key,
      tx,
      ty,
      wTiles,
      hTiles,
      doorTx: tx + doorOffsetX,
      doorTy: ty + hTiles - 1,
      action
    };
    this.buildings.push(b);
    for (let y = ty; y < ty + hTiles; y++) {
      for (let x = tx; x < tx + wTiles; x++) {
        // Door tile itself triggers entry on step or interact; keep walls solid
        if (x === b.doorTx && y === b.doorTy) {
          this.doors.set(`${x},${y}`, action);
        } else {
          this.solidMask[this.idx(x, y)] = 1;
        }
      }
    }
    return b;
  }

  isSolid(x, y, canSwim = false) {
    if (!this.inBounds(x, y)) return true;
    if (this.solidMask[this.idx(x, y)]) return true;
    const t = this.getTile(x, y);
    if (t === TILES.WATER || t === TILES.WATER_SHALLOW) {
      return !canSwim;
    }
    return SOLID_TILES.has(t);
  }

  getSurfaceType(x, y) {
    const t = this.getTile(x, y);
    if (t === TILES.WATER || t === TILES.WATER_SHALLOW || t === TILES.UW_SAND || t === TILES.UW_SAND_ALT) {
      return "water";
    }
    if (t === TILES.DOCK || t === TILES.BRIDGE_WOOD || t === TILES.WOOD_FLOOR) return "wood";
    if (t === TILES.CARPET_RED || t === TILES.CARPET_BLUE || t === TILES.DOOR_EXIT_MAT) return "carpet";
    if (t === TILES.PATH_STONE || t === TILES.PLAZA_TECH || t === TILES.STONE_ARENA || t === TILES.STONE_RIDGE) {
      return "stone";
    }
    if (t === TILES.SAND) return "sand";
    if (t === TILES.PATH_DIRT) return "dirt";
    return "grass";
  }

  getZoneAt(tx, ty) {
    if (this.id === "house") {
      return { id: "house", name: "Anandhu's House", subtitle: "Wardrobe, Guide & Contact Desk", color: "#dc2626", music: "house", ambience: "house" };
    }
    if (this.id === "underwater") {
      return { id: "underwater", name: "Under Idukki Lake", subtitle: "Hidden Chest & Time Capsule", color: "#0284c7", music: "underwater", ambience: "underwater" };
    }
    for (const z of ZONES) {
      if (tx >= z.x1 && tx <= z.x2 && ty >= z.y1 && ty <= z.y2) return z;
    }
    return ZONES[6]; // Forest & Mountain Paths fallback
  }

  invalidateChunks() {
    this.chunks.clear();
  }

  getChunk(cx, cy, isNight) {
    if (this.chunkNight !== isNight) {
      this.chunks.clear();
      this.chunkNight = isNight;
    }
    const key = `${cx},${cy}`;
    if (this.chunks.has(key)) return this.chunks.get(key);

    const canvas = document.createElement("canvas");
    canvas.width = CHUNK_TILES * TILE_SIZE;
    canvas.height = CHUNK_TILES * TILE_SIZE;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    const startX = cx * CHUNK_TILES;
    const startY = cy * CHUNK_TILES;
    for (let ly = 0; ly < CHUNK_TILES; ly++) {
      const ty = startY + ly;
      if (ty >= this.h) break;
      for (let lx = 0; lx < CHUNK_TILES; lx++) {
        const tx = startX + lx;
        if (tx >= this.w) break;
        const t = this.getTile(tx, ty);
        if (!ANIMATED_TILES.has(t)) {
          this.assets.drawTileTo(ctx, t, lx * TILE_SIZE, ly * TILE_SIZE, 0, isNight);
        }
      }
    }

    this.chunks.set(key, canvas);
    return canvas;
  }

  renderGround(ctx, camX, camY, viewW, viewH, animFrame, isNight) {
    const startCx = Math.max(0, Math.floor(camX / (CHUNK_TILES * TILE_SIZE)));
    const endCx = Math.min(
      Math.ceil(this.w / CHUNK_TILES) - 1,
      Math.floor((camX + viewW) / (CHUNK_TILES * TILE_SIZE))
    );
    const startCy = Math.max(0, Math.floor(camY / (CHUNK_TILES * TILE_SIZE)));
    const endCy = Math.min(
      Math.ceil(this.h / CHUNK_TILES) - 1,
      Math.floor((camY + viewH) / (CHUNK_TILES * TILE_SIZE))
    );

    // Draw cached static chunks
    for (let cy = startCy; cy <= endCy; cy++) {
      for (let cx = startCx; cx <= endCx; cx++) {
        const chunk = this.getChunk(cx, cy, isNight);
        ctx.drawImage(
          chunk,
          Math.floor(cx * CHUNK_TILES * TILE_SIZE - camX),
          Math.floor(cy * CHUNK_TILES * TILE_SIZE - camY)
        );
      }
    }

    // Draw animated tiles inside visible viewport
    const minTx = Math.max(0, Math.floor(camX / TILE_SIZE));
    const maxTx = Math.min(this.w - 1, Math.floor((camX + viewW) / TILE_SIZE));
    const minTy = Math.max(0, Math.floor(camY / TILE_SIZE));
    const maxTy = Math.min(this.h - 1, Math.floor((camY + viewH) / TILE_SIZE));

    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const t = this.getTile(tx, ty);
        if (ANIMATED_TILES.has(t)) {
          this.assets.drawTileTo(
            ctx,
            t,
            Math.floor(tx * TILE_SIZE - camX),
            Math.floor(ty * TILE_SIZE - camY),
            animFrame + (tx + ty) * 0.15,
            isNight
          );
        }
      }
    }
  }
}

export function createOverworldMap(assets) {
  const m = new WorldMap("overworld", OVERWORLD_W, OVERWORLD_H, assets);
  const rand = mulberry32(724012);

  // 1. Base terrain: forest & mountain biome
  for (let y = 0; y < OVERWORLD_H; y++) {
    for (let x = 0; x < OVERWORLD_W; x++) {
      m.setTile(x, y, rand() < 0.72 ? TILES.GRASS_FOREST : TILES.GRASS_VILLAGE_ALT);
    }
  }

  // 2. Zone base palettes
  // Start Village
  for (let y = 40; y <= 67; y++) {
    for (let x = 8; x <= 39; x++) {
      m.setTile(x, y, rand() < 0.6 ? TILES.GRASS_VILLAGE : TILES.GRASS_VILLAGE_ALT);
    }
  }
  // Tech Lab District
  m.fillRect(8, 6, 46, 37, TILES.GRASS_LAB);
  m.fillRect(12, 13, 36, 26, TILES.PLAZA_TECH);
  // Leadership Arena
  m.fillRect(47, 6, 80, 36, TILES.GRASS_ARENA);
  m.fillRect(56, 11, 70, 24, TILES.STONE_ARENA);
  // Hackathon Ridge (night-themed highland)
  m.fillRect(81, 6, 114, 41, TILES.GRASS_RIDGE);
  m.fillRect(85, 11, 109, 31, TILES.STONE_RIDGE);
  // Ridge perimeter cliff
  for (let x = 81; x <= 114; x++) {
    if (x < 92 || x > 95) m.setTile(x, 41, TILES.CLIFF_WALL);
  }
  for (let y = 6; y <= 41; y++) {
    if (y < 18 || y > 21) m.setTile(81, y, TILES.CLIFF_WALL);
  }
  // Friends' Village
  m.fillRect(77, 43, 114, 81, TILES.GRASS_FRIENDS);
  // Lake basin + sandy beach
  m.fillRect(36, 59, 73, 83, TILES.SAND);
  m.fillRect(39, 62, 70, 80, TILES.WATER_SHALLOW);
  m.fillRect(41, 64, 68, 78, TILES.WATER);

  // 3. Seeded decorative flowers & bushes in grassy zones
  for (let y = 5; y < OVERWORLD_H - 5; y++) {
    for (let x = 5; x < OVERWORLD_W - 5; x++) {
      const t = m.getTile(x, y);
      if (t === TILES.GRASS_VILLAGE || t === TILES.GRASS_FRIENDS || t === TILES.GRASS_ARENA) {
        const r = rand();
        if (r < 0.035) m.setTile(x, y, TILES.FLOWER_RED);
        else if (r < 0.065) m.setTile(x, y, TILES.FLOWER_BLUE);
        else if (r < 0.09) m.setTile(x, y, TILES.FLOWER_GOLD);
      } else if (t === TILES.GRASS_FOREST && rand() < 0.14) {
        m.setTile(x, y, TILES.TREE_PINE);
      }
    }
  }

  // 4. Carve clean wide paths connecting all 7 zones (done AFTER random trees so paths are always clear!)
  // Start Village main street
  m.carvePath(12, 48, 36, 48, TILES.PATH_DIRT, 1);
  m.carvePath(22, 46, 22, 56, TILES.PATH_DIRT, 1);
  // Start Village -> Crossroads -> Lake
  m.carvePath(36, 48, 56, 48, TILES.PATH_DIRT, 1);
  m.carvePath(52, 48, 52, 59, TILES.PATH_DIRT, 1);
  // Start Village -> Tech Lab District (North)
  m.carvePath(22, 44, 22, 22, TILES.PATH_DIRT, 1);
  m.carvePath(16, 20, 32, 20, TILES.PATH_STONE, 1);
  // Tech Lab -> Leadership Arena (East)
  m.carvePath(35, 20, 63, 20, TILES.PATH_STONE, 1);
  // Crossroads -> Leadership Arena (North)
  m.carvePath(63, 48, 63, 20, TILES.PATH_DIRT, 1);
  // Arena -> Hackathon Ridge (East)
  m.carvePath(69, 20, 96, 20, TILES.PATH_STONE, 1);
  // Ridge -> Friends' Village (South)
  m.carvePath(94, 24, 94, 58, TILES.PATH_DIRT, 1);
  // Crossroads -> Friends' Village (East)
  m.carvePath(56, 48, 95, 48, TILES.PATH_DIRT, 1);
  // Friends' Village inner lanes
  m.carvePath(83, 55, 107, 55, TILES.PATH_DIRT, 1);
  m.carvePath(87, 69, 105, 69, TILES.PATH_DIRT, 1);
  m.carvePath(94, 55, 94, 69, TILES.PATH_DIRT, 1);

  // Re-lay plazas cleanly over paths
  m.fillRect(14, 17, 34, 23, TILES.PLAZA_TECH);
  m.fillRect(58, 16, 68, 22, TILES.STONE_ARENA);
  m.fillRect(88, 17, 105, 24, TILES.STONE_RIDGE);

  // Wooden Dock into Idukki Lake
  m.fillRect(51, 58, 53, 66, TILES.DOCK);

  // Palm trees along Lake beach
  for (const [px, py] of [[40, 60], [45, 60], [60, 60], [67, 61], [38, 70], [71, 70], [45, 81], [62, 81]]) {
    m.setTile(px, py, TILES.TREE_PALM);
  }

  // 5. Outer world border trees/cliffs
  for (let x = 0; x < OVERWORLD_W; x++) {
    for (let y = 0; y < 4; y++) m.setTile(x, y, TILES.TREE_PINE);
    for (let y = OVERWORLD_H - 4; y < OVERWORLD_H; y++) m.setTile(x, y, TILES.TREE_PINE);
  }
  for (let y = 0; y < OVERWORLD_H; y++) {
    for (let x = 0; x < 4; x++) m.setTile(x, y, TILES.TREE_PINE);
    for (let x = OVERWORLD_W - 4; x < OVERWORLD_W; x++) m.setTile(x, y, TILES.TREE_PINE);
  }

  // 6. Place Buildings & Doors
  // Start Village
  m.placeBuilding("house", 20, 44, 4, 3, 1, { type: "scene", target: "house" });
  m.placeBuilding("bikeshed", 12, 44, 3, 2, 1, { type: "bike_shed" });

  // Tech Lab District
  m.placeBuilding("techlab", 15, 14, 5, 3, 2, { type: "modal", modal: "projects" });
  m.placeBuilding("devcenter", 28, 14, 5, 3, 2, { type: "modal", modal: "github" });

  // Leadership Arena
  m.placeBuilding("arena", 60, 12, 6, 4, 2, { type: "modal", modal: "badges" });

  // Hackathon Ridge
  m.placeBuilding("stage", 94, 13, 6, 3, 2, { type: "modal", modal: "hackathon" });
  m.placeBuilding("tent_a", 87, 19, 3, 2, 1, { type: "dialogue_id", id: "tent_a" });
  m.placeBuilding("tent_b", 104, 19, 3, 2, 1, { type: "dialogue_id", id: "tent_b" });

  // Friends' Village (5 houses)
  const friendSpots = [
    [84, 50],
    [94, 50],
    [104, 50],
    [88, 64],
    [100, 64]
  ];
  friendSpots.forEach(([fx, fy], idx) => {
    m.placeBuilding(`friend_${idx}`, fx, fy, 3, 3, 1, { type: "friend_house", index: idx });
  });

  // 7. Interactive Props & Signposts
  const setProp = (x, y, tileId, interact) => {
    m.setTile(x, y, tileId);
    m.interactables.set(`${x},${y}`, interact);
  };

  // Start Village props
  setProp(24, 46, TILES.MAILBOX, { type: "modal", modal: "contact", label: "Mailbox & Contact Card" });
  setProp(18, 47, TILES.LETS_TALK_SIGN, { type: "modal", modal: "contact", label: "Let's Talk!" });
  setProp(27, 46, TILES.NOTICE_BOARD, { type: "modal", modal: "techstack", label: "Tech Stack Notice Board" });
  setProp(13, 47, TILES.BIKE_SHED_PICKUP, { type: "bike_pickup", label: "Bicycle" });
  setProp(34, 46, TILES.SIGNPOST, {
    type: "sign",
    lines: [
      "SIGNPOST — START VILLAGE:",
      "NORTH: Tech Lab District (Projects & Live GitHub) · EAST: Crossroads, Leadership Arena, Idukki Lake & Friends' Village."
    ]
  });

  // Crossroads & Zone Signposts
  setProp(54, 46, TILES.SIGNPOST, {
    type: "sign",
    lines: [
      "CROSSROADS SIGN:",
      "WEST: Start Village · NORTH: Leadership Arena · SOUTH: Idukki Lake Dock · EAST: Friends' Village."
    ]
  });
  setProp(25, 21, TILES.SIGNPOST, {
    type: "sign",
    lines: [
      "TECH LAB DISTRICT:",
      "Left building = TECH LAB (Projects Showcase) · Right building = DEV CENTER (Live GitHub Repos & Apps)."
    ]
  });
  setProp(66, 17, TILES.SIGNPOST, {
    type: "sign",
    lines: [
      "LEADERSHIP ARENA:",
      "Step inside the Hall of Fame to inspect Anandhu's Open-Source, Service, Innovation & Hackathon Badges!"
    ]
  });

  // Hackathon Ridge CTF Terminal
  setProp(97, 19, TILES.CTF_TERMINAL, { type: "modal", modal: "hackathon", label: "CTF & Hackathon Terminal" });
  setProp(92, 22, TILES.SIGNPOST, {
    type: "sign",
    lines: [
      "HACKATHON RIDGE [NIGHT ZONE]:",
      "Check the glowing CTF Terminal to view NASA Space Apps, Hack Till Dawn, DECENDA CTF, uQuest & INNOVISA logs!"
    ]
  });

  // Streetlamps
  for (const [lx, ly] of [[19, 49], [25, 49], [16, 18], [32, 18], [59, 17], [67, 17], [90, 17], [102, 17], [50, 57], [54, 57]]) {
    m.setTile(lx, ly, TILES.LAMP);
  }

  // Lake Dock Dive Spot
  m.interactables.set("52,66", { type: "dive_prompt", label: "Dive into Idukki Lake" });
  m.interactables.set("51,66", { type: "dive_prompt", label: "Dive into Idukki Lake" });
  m.interactables.set("53,66", { type: "dive_prompt", label: "Dive into Idukki Lake" });
  setProp(50, 56, TILES.SIGNPOST, {
    type: "sign",
    lines: [
      "IDUKKI LAKE DOCK:",
      "Walk to the tip of the wooden dock and press Interact (or step to the edge) to dive underwater!"
    ]
  });

  // Friends' Village Sign
  setProp(81, 53, TILES.SIGNPOST, {
    type: "sign",
    lines: [
      "FRIENDS' VILLAGE (THANK-YOU TOWN):",
      "Visit each cottage or speak with the villagers to meet the friends & mentors who helped Anandhu!"
    ]
  });
  setProp(77, 56, TILES.LETS_TALK_SIGN, { type: "modal", modal: "contact", label: "Let's Talk!" });

  // 8. Collectibles (10 Skill Orbs across the world)
  const orbCoords = [
    [16, 53], // Start Village
    [57, 61], // Lake Shore
    [22, 28], // Tech Lab District
    [44, 42], // Forest Path
    [72, 34], // Mountain Trail
    [86, 58], // Friends' Village
    [103, 15], // Hackathon Ridge
    [48, 39], // Forest Clearing
    [12, 57], // Start Village Woods
    [35, 17]  // Tech Lab Courtyard
  ];
  COLLECTIBLES.forEach((item, i) => {
    const [cx, cy] = orbCoords[i] || [20 + i, 50];
    // Ensure tile under collectible is walkable
    if (m.isSolid(cx, cy)) m.setTile(cx, cy, TILES.GRASS_VILLAGE);
    m.collectibles.push({ id: item.id, tx: cx, ty: cy, item, collected: false });
  });

  return m;
}

export function createHouseMap(assets) {
  const w = 18;
  const h = 14;
  const m = new WorldMap("house", w, h, assets);

  m.fillRect(0, 0, w - 1, h - 1, TILES.WOOD_FLOOR);
  // Walls
  m.fillRect(0, 0, w - 1, 1, TILES.WALL_INDOOR);
  m.fillRect(0, 0, 0, h - 1, TILES.WALL_INDOOR);
  m.fillRect(w - 1, 0, w - 1, h - 1, TILES.WALL_INDOOR);
  m.fillRect(0, h - 1, w - 1, h - 1, TILES.WALL_INDOOR);

  // Rug in center
  m.fillRect(6, 5, 11, 9, TILES.CARPET_RED);
  m.fillRect(2, 5, 4, 7, TILES.CARPET_BLUE);

  // Furniture & Interactive stations
  m.setTile(2, 2, TILES.BED);
  m.setTile(2, 3, TILES.BED);
  m.interactables.set("2,2", { type: "dialogue_id", id: "house_bed" });
  m.interactables.set("2,3", { type: "dialogue_id", id: "house_bed" });

  m.setTile(5, 2, TILES.WARDROBE);
  m.interactables.set("5,2", { type: "modal", modal: "wardrobe", label: "Wardrobe" });

  m.setTile(9, 1, TILES.MIRROR_FRAME);
  m.interactables.set("9,1", { type: "dialogue_id", id: "house_mirror" });

  m.setTile(14, 2, TILES.DESK_PC);
  m.setTile(15, 2, TILES.DESK_PC);
  m.interactables.set("14,2", { type: "modal", modal: "contact", label: "Trainer Card & Contact Desk" });
  m.interactables.set("15,2", { type: "modal", modal: "contact", label: "Trainer Card & Contact Desk" });

  m.setTile(1, 11, TILES.PLANT_POT);
  m.setTile(16, 11, TILES.PLANT_POT);

  // Exit mat at bottom center
  m.setTile(8, 12, TILES.DOOR_EXIT_MAT);
  m.setTile(9, 12, TILES.DOOR_EXIT_MAT);
  m.doors.set("8,12", { type: "scene", target: "overworld", spawn: { x: 21, y: 47 } });
  m.doors.set("9,12", { type: "scene", target: "overworld", spawn: { x: 21, y: 47 } });

  return m;
}

export function createUnderwaterMap(assets) {
  const w = 44;
  const h = 32;
  const m = new WorldMap("underwater", w, h, assets);
  const rand = mulberry32(99007);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      m.setTile(x, y, rand() < 0.55 ? TILES.UW_SAND : TILES.UW_SAND_ALT);
    }
  }

  // Border walls
  m.fillRect(0, 0, w - 1, 1, TILES.UW_WALL);
  m.fillRect(0, h - 2, w - 1, h - 1, TILES.UW_WALL);
  m.fillRect(0, 0, 1, h - 1, TILES.UW_WALL);
  m.fillRect(w - 2, 0, w - 1, h - 1, TILES.UW_WALL);

  // Decorative reefs, coral & swaying seaweed (leaving swim lanes open)
  for (let y = 4; y < h - 4; y++) {
    for (let x = 4; x < w - 4; x++) {
      if (Math.abs(x - 22) < 4 && y < 18) continue;
      if ((Math.abs(x - 10) < 3 && Math.abs(y - 22) < 3) || (Math.abs(x - 33) < 3 && Math.abs(y - 21) < 3)) {
        continue;
      }
      const r = rand();
      if (r < 0.04) m.setTile(x, y, TILES.UW_CORAL_PINK);
      else if (r < 0.08) m.setTile(x, y, TILES.UW_CORAL_CYAN);
      else if (r < 0.14) m.setTile(x, y, TILES.UW_SEAWEED);
      else if (r < 0.165) m.setTile(x, y, TILES.UW_ROCK);
    }
  }

  // Surface exit portal at top center
  m.setTile(21, 4, TILES.UW_SURFACE_EXIT);
  m.setTile(22, 4, TILES.UW_SURFACE_EXIT);
  m.doors.set("21,4", { type: "surface" });
  m.doors.set("22,4", { type: "surface" });
  m.interactables.set("21,4", { type: "surface" });
  m.interactables.set("22,4", { type: "surface" });

  // Treasure chest (Hidden Skills / Fun Facts)
  m.setTile(10, 22, TILES.UW_CHEST);
  m.interactables.set("10,22", { type: "modal", modal: "treasure", label: "Sunken Treasure Chest" });

  // Sunken Time Capsule (Anandhu's journey timeline)
  m.setTile(33, 21, TILES.UW_CAPSULE);
  m.interactables.set("33,21", { type: "modal", modal: "capsule", label: "Sunken Time Capsule" });

  return m;
}
