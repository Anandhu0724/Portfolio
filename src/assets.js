// Procedural 16-bit Pixel Art Engine (zero external assets; PNG sprite-sheet swap ready).
// Generates crisp offscreen canvases for terrain tiles, animated tiles, buildings,
// indoor furniture, underwater props, customizable character sheets, NPCs, and creatures.

import { FRIENDS } from "./data/portfolio.js";

export const TILE_SIZE = 16;

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  return { canvas: c, ctx };
}

function px(ctx, x, y, color, w = 1, h = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function shadeHex(hex, amt) {
  const clean = hex.replace("#", "");
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, "$1$1") : clean, 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amt));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (num & 255) + amt));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

// Tile IDs used by map.js and renderer
export const TILES = {
  GRASS_VILLAGE: 1,
  GRASS_VILLAGE_ALT: 2,
  PATH_DIRT: 3,
  PATH_STONE: 4,
  GRASS_LAB: 5,
  PLAZA_TECH: 6,
  GRASS_ARENA: 7,
  STONE_ARENA: 8,
  GRASS_RIDGE: 9,
  STONE_RIDGE: 10,
  GRASS_FRIENDS: 11,
  GRASS_FOREST: 12,
  SAND: 13,
  WATER: 14,
  WATER_SHALLOW: 15,
  DOCK: 16,
  FLOWER_RED: 17,
  FLOWER_BLUE: 18,
  FLOWER_GOLD: 19,
  TREE_PINE: 20,
  TREE_OAK: 21,
  TREE_PALM: 22,
  CLIFF_WALL: 23,
  FENCE: 24,
  LAMP: 25,
  SIGNPOST: 26,
  NOTICE_BOARD: 27,
  MAILBOX: 28,
  BIKE_SHED_PICKUP: 29,
  CTF_TERMINAL: 30,
  LETS_TALK_SIGN: 31,
  BRIDGE_WOOD: 32,
  BUSH: 33,
  // House interior
  WOOD_FLOOR: 40,
  CARPET_RED: 41,
  CARPET_BLUE: 42,
  WALL_INDOOR: 43,
  WARDROBE: 44,
  DESK_PC: 45,
  BED: 46,
  MIRROR_FRAME: 47,
  DOOR_EXIT_MAT: 48,
  PLANT_POT: 49,
  // Underwater
  UW_SAND: 60,
  UW_SAND_ALT: 61,
  UW_ROCK: 62,
  UW_CORAL_PINK: 63,
  UW_CORAL_CYAN: 64,
  UW_SEAWEED: 65,
  UW_CHEST: 66,
  UW_CAPSULE: 67,
  UW_SURFACE_EXIT: 68,
  UW_WALL: 69
};

export class AssetManager {
  constructor() {
    this.tiles = new Map();
    this.animTiles = new Map(); // tileId -> [canvas0, canvas1, ...]
    this.buildings = new Map();
    this.props = new Map();
    this.sheetOverrides = new Map();
    this.npcSheets = new Map();
    this.collectibleFrames = [];
    this.shadowCanvas = null;
    this.dustCanvas = null;
  }

  /**
   * Optional hook to swap in an external PNG sprite sheet later.
   */
  registerSpriteSheet(key, image) {
    this.sheetOverrides.set(key, image);
  }

  async init(onProgress = () => {}) {
    onProgress(10, "Mixing pixel palettes...");
    this.buildTerrainTiles();
    onProgress(35, "Sculpting 16-bit buildings...");
    this.buildBuildings();
    onProgress(60, "Rendering indoor & underwater props...");
    this.buildIndoorAndUnderwater();
    onProgress(80, "Drawing NPCs & collectibles...");
    this.buildEntitiesAndEffects();
    onProgress(100, "World assets ready!");
  }

  drawTileTo(ctx, tileId, dx, dy, frame = 0, isNight = false) {
    const anim = this.animTiles.get(tileId);
    if (anim) {
      const idx = Math.floor(frame) % anim.length;
      ctx.drawImage(anim[idx], dx, dy);
      return;
    }
    if (isNight && tileId === TILES.LAMP) {
      const lit = this.tiles.get("LAMP_NIGHT");
      if (lit) {
        ctx.drawImage(lit, dx, dy);
        return;
      }
    }
    const t = this.tiles.get(tileId);
    if (t) ctx.drawImage(t, dx, dy);
  }

  makeGrass(base, blade1, blade2, speck = null) {
    const { canvas, ctx } = makeCanvas(16, 16);
    px(ctx, 0, 0, base, 16, 16);
    const pts = [
      [2, 3], [10, 2], [6, 9], [13, 12], [3, 13]
    ];
    pts.forEach(([x, y], i) => {
      px(ctx, x, y, i % 2 === 0 ? blade1 : blade2, 1, 2);
      px(ctx, x + 1, y + 1, blade2, 1, 1);
    });
    if (speck) {
      px(ctx, 8, 5, speck);
      px(ctx, 1, 10, speck);
    }
    return canvas;
  }

  makePath(base, light, dark, cobblestone = false) {
    const { canvas, ctx } = makeCanvas(16, 16);
    px(ctx, 0, 0, base, 16, 16);
    if (cobblestone) {
      px(ctx, 1, 1, light, 6, 5);
      px(ctx, 8, 1, light, 7, 6);
      px(ctx, 1, 8, light, 8, 7);
      px(ctx, 10, 8, light, 5, 6);
      px(ctx, 0, 7, dark, 16, 1);
      px(ctx, 7, 0, dark, 1, 7);
      px(ctx, 9, 8, dark, 1, 8);
    } else {
      px(ctx, 2, 2, light, 2, 1);
      px(ctx, 10, 5, dark, 2, 1);
      px(ctx, 5, 11, light, 3, 1);
      px(ctx, 12, 13, dark, 2, 2);
      px(ctx, 1, 8, dark, 1, 1);
    }
    return canvas;
  }

  buildTerrainTiles() {
    // Zone grass palettes
    this.tiles.set(TILES.GRASS_VILLAGE, this.makeGrass("#58b947", "#439936", "#72cf5b"));
    this.tiles.set(TILES.GRASS_VILLAGE_ALT, this.makeGrass("#54b243", "#3e9231", "#6ec958", "#89dc6b"));
    this.tiles.set(TILES.GRASS_LAB, this.makeGrass("#4aa76b", "#398856", "#64c084"));
    this.tiles.set(TILES.GRASS_ARENA, this.makeGrass("#77b842", "#5d9731", "#92cf5a"));
    this.tiles.set(TILES.GRASS_RIDGE, this.makeGrass("#2d3958", "#202942", "#40517a", "#5a6ea0"));
    this.tiles.set(TILES.GRASS_FRIENDS, this.makeGrass("#62c45a", "#4aa643", "#83d979", "#b8e994"));
    this.tiles.set(TILES.GRASS_FOREST, this.makeGrass("#358042", "#266131", "#489955"));

    // Paths & plazas
    this.tiles.set(TILES.PATH_DIRT, this.makePath("#d5ae78", "#e5c493", "#b48a54"));
    this.tiles.set(TILES.PATH_STONE, this.makePath("#9fa8b4", "#bac3ce", "#7c8591", true));
    this.tiles.set(TILES.PLAZA_TECH, this.makePath("#cbd5e1", "#e2e8f0", "#94a3b8", true));
    this.tiles.set(TILES.STONE_ARENA, this.makePath("#e6c79c", "#f3dcb9", "#bfa075", true));
    this.tiles.set(TILES.STONE_RIDGE, this.makePath("#3c4663", "#4f5b7d", "#272e45", true));
    this.tiles.set(TILES.SAND, this.makePath("#ecd39b", "#f8e4b6", "#d2b475"));

    // Dock & Bridge
    {
      const { canvas, ctx } = makeCanvas(16, 16);
      px(ctx, 0, 0, "#8d5b34", 16, 16);
      for (let y = 0; y < 16; y += 4) {
        px(ctx, 0, y, "#6c4223", 16, 1);
        px(ctx, 0, y + 1, "#a46d42", 16, 2);
      }
      px(ctx, 2, 2, "#4a2c16", 1, 1);
      px(ctx, 13, 6, "#4a2c16", 1, 1);
      px(ctx, 2, 10, "#4a2c16", 1, 1);
      px(ctx, 13, 14, "#4a2c16", 1, 1);
      this.tiles.set(TILES.DOCK, canvas);
      this.tiles.set(TILES.BRIDGE_WOOD, canvas);
    }

    // Animated Water (4 frames) & Shallow Water
    const waterFrames = [];
    const shallowFrames = [];
    for (let f = 0; f < 4; f++) {
      const { canvas, ctx } = makeCanvas(16, 16);
      px(ctx, 0, 0, "#2374c9", 16, 16);
      const off = f * 4;
      px(ctx, (2 + off) % 14, 3, "#499ce6", 4, 1);
      px(ctx, (8 + off) % 13, 8, "#7cc4f8", 3, 1);
      px(ctx, (4 + off) % 13, 13, "#499ce6", 4, 1);
      px(ctx, (12 - off + 16) % 14, 6, "#1b5da4", 3, 1);
      waterFrames.push(canvas);

      const s = makeCanvas(16, 16);
      px(s.ctx, 0, 0, "#3d9be0", 16, 16);
      px(s.ctx, (3 + off) % 13, 4, "#8ed5fc", 4, 1);
      px(s.ctx, (9 + off) % 13, 11, "#6ec0f5", 3, 1);
      shallowFrames.push(s.canvas);
    }
    this.animTiles.set(TILES.WATER, waterFrames);
    this.animTiles.set(TILES.WATER_SHALLOW, shallowFrames);

    // Animated Swaying Flowers (2 frames each)
    const flowerSpec = [
      [TILES.FLOWER_RED, "#ef4444", "#fde047"],
      [TILES.FLOWER_BLUE, "#38bdf8", "#fef08a"],
      [TILES.FLOWER_GOLD, "#f59e0b", "#fef9c3"]
    ];
    for (const [id, petal, center] of flowerSpec) {
      const frames = [];
      for (let f = 0; f < 2; f++) {
        const { canvas, ctx } = makeCanvas(16, 16);
        ctx.drawImage(this.tiles.get(TILES.GRASS_VILLAGE), 0, 0);
        const shift = f === 1 ? 1 : 0;
        const spots = [[3, 4], [10, 9]];
        for (const [fx, fy] of spots) {
          px(ctx, fx + 1, fy + 2, "#2f7a28", 1, 3);
          px(ctx, fx + shift, fy, petal, 3, 3);
          px(ctx, fx + 1 + shift, fy + 1, center, 1, 1);
        }
        frames.push(canvas);
      }
      this.animTiles.set(id, frames);
    }

    // Trees (Oak, Pine, Palm) & Bush
    {
      const { canvas, ctx } = makeCanvas(16, 16);
      ctx.drawImage(this.tiles.get(TILES.GRASS_VILLAGE), 0, 0);
      px(ctx, 6, 10, "#6b4423", 4, 6);
      px(ctx, 7, 11, "#8c5b32", 1, 4);
      px(ctx, 2, 2, "#1f6127", 12, 10);
      px(ctx, 3, 1, "#2f8537", 10, 9);
      px(ctx, 4, 2, "#4aa84f", 7, 5);
      px(ctx, 5, 3, "#6cc868", 3, 2);
      this.tiles.set(TILES.TREE_OAK, canvas);
    }
    {
      const { canvas, ctx } = makeCanvas(16, 16);
      ctx.drawImage(this.tiles.get(TILES.GRASS_FOREST), 0, 0);
      px(ctx, 6, 11, "#5c3a1e", 4, 5);
      px(ctx, 7, 1, "#1b4d2b", 2, 2);
      px(ctx, 5, 3, "#25693b", 6, 3);
      px(ctx, 3, 6, "#1f5a32", 10, 3);
      px(ctx, 2, 9, "#184727", 12, 3);
      px(ctx, 6, 4, "#3b8a52", 3, 2);
      px(ctx, 5, 7, "#3b8a52", 4, 2);
      this.tiles.set(TILES.TREE_PINE, canvas);
    }
    {
      const { canvas, ctx } = makeCanvas(16, 16);
      ctx.drawImage(this.tiles.get(TILES.SAND), 0, 0);
      px(ctx, 7, 6, "#7c4e28", 2, 10);
      px(ctx, 8, 8, "#9c6638", 1, 6);
      px(ctx, 2, 3, "#2a8b3d", 5, 2);
      px(ctx, 9, 3, "#2a8b3d", 5, 2);
      px(ctx, 4, 1, "#44ad56", 8, 3);
      px(ctx, 3, 5, "#1f6c2e", 3, 2);
      px(ctx, 10, 5, "#1f6c2e", 3, 2);
      this.tiles.set(TILES.TREE_PALM, canvas);
    }
    {
      const { canvas, ctx } = makeCanvas(16, 16);
      ctx.drawImage(this.tiles.get(TILES.GRASS_VILLAGE), 0, 0);
      px(ctx, 3, 6, "#1f5f27", 10, 8);
      px(ctx, 4, 4, "#31853b", 8, 8);
      px(ctx, 5, 5, "#4da852", 5, 4);
      px(ctx, 6, 8, "#ef4444", 1, 1);
      px(ctx, 10, 7, "#ef4444", 1, 1);
      this.tiles.set(TILES.BUSH, canvas);
    }

    // Cliff Wall & Fence
    {
      const { canvas, ctx } = makeCanvas(16, 16);
      px(ctx, 0, 0, "#5a4b43", 16, 16);
      px(ctx, 0, 0, "#7c695e", 16, 4);
      px(ctx, 0, 4, "#40342e", 16, 2);
      px(ctx, 3, 8, "#705d53", 5, 4);
      px(ctx, 10, 10, "#705d53", 4, 4);
      this.tiles.set(TILES.CLIFF_WALL, canvas);
    }
    {
      const { canvas, ctx } = makeCanvas(16, 16);
      ctx.drawImage(this.tiles.get(TILES.GRASS_VILLAGE), 0, 0);
      px(ctx, 2, 4, "#7a4f2b", 3, 11);
      px(ctx, 11, 4, "#7a4f2b", 3, 11);
      px(ctx, 0, 6, "#a67042", 16, 2);
      px(ctx, 0, 11, "#a67042", 16, 2);
      this.tiles.set(TILES.FENCE, canvas);
    }

    // Streetlamp (day & night)
    for (const night of [false, true]) {
      const { canvas, ctx } = makeCanvas(16, 16);
      ctx.drawImage(this.tiles.get(TILES.PATH_STONE), 0, 0);
      px(ctx, 7, 5, "#334155", 2, 10);
      px(ctx, 5, 14, "#1e293b", 6, 2);
      px(ctx, 5, 2, "#475569", 6, 4);
      px(ctx, 6, 3, night ? "#fef08a" : "#cbd5e1", 4, 2);
      this.tiles.set(night ? "LAMP_NIGHT" : TILES.LAMP, canvas);
    }

    // Signpost, Notice Board, Mailbox, Bike Shed Pickup, CTF Terminal, Let's Talk Sign
    {
      const { canvas, ctx } = makeCanvas(16, 16);
      ctx.drawImage(this.tiles.get(TILES.GRASS_VILLAGE), 0, 0);
      px(ctx, 7, 9, "#69411f", 2, 6);
      px(ctx, 2, 3, "#9c6334", 12, 7);
      px(ctx, 3, 4, "#c88d55", 10, 5);
      px(ctx, 4, 5, "#5c3618", 8, 1);
      px(ctx, 4, 7, "#5c3618", 6, 1);
      this.tiles.set(TILES.SIGNPOST, canvas);
    }
    {
      const { canvas, ctx } = makeCanvas(16, 16);
      ctx.drawImage(this.tiles.get(TILES.GRASS_VILLAGE), 0, 0);
      px(ctx, 7, 9, "#14532d", 2, 6);
      px(ctx, 2, 2, "#16a34a", 12, 8);
      px(ctx, 3, 3, "#22c55e", 10, 6);
      px(ctx, 4, 5, "#ffffff", 8, 2);
      this.tiles.set(TILES.LETS_TALK_SIGN, canvas);
    }
    {
      const { canvas, ctx } = makeCanvas(16, 16);
      ctx.drawImage(this.tiles.get(TILES.PATH_DIRT), 0, 0);
      px(ctx, 2, 10, "#5c381c", 2, 5);
      px(ctx, 12, 10, "#5c381c", 2, 5);
      px(ctx, 1, 2, "#8b542a", 14, 9);
      px(ctx, 2, 3, "#e6d2a2", 12, 7);
      px(ctx, 3, 4, "#ef4444", 4, 3);
      px(ctx, 8, 4, "#3b82f6", 5, 2);
      px(ctx, 4, 8, "#334155", 8, 1);
      this.tiles.set(TILES.NOTICE_BOARD, canvas);
    }
    {
      const { canvas, ctx } = makeCanvas(16, 16);
      ctx.drawImage(this.tiles.get(TILES.GRASS_VILLAGE), 0, 0);
      px(ctx, 7, 9, "#475569", 2, 6);
      px(ctx, 4, 4, "#dc2626", 8, 6);
      px(ctx, 5, 3, "#ef4444", 6, 2);
      px(ctx, 5, 6, "#fef2f2", 5, 1);
      px(ctx, 12, 4, "#facc15", 1, 3);
      this.tiles.set(TILES.MAILBOX, canvas);
    }
    {
      const { canvas, ctx } = makeCanvas(16, 16);
      ctx.drawImage(this.tiles.get(TILES.PATH_DIRT), 0, 0);
      // Little parked pixel bicycle
      px(ctx, 2, 10, "#1e293b", 4, 4);
      px(ctx, 10, 10, "#1e293b", 4, 4);
      px(ctx, 3, 11, "#cbd5e1", 2, 2);
      px(ctx, 11, 11, "#cbd5e1", 2, 2);
      px(ctx, 4, 8, "#ef4444", 7, 2);
      px(ctx, 5, 6, "#1e293b", 3, 2);
      px(ctx, 10, 5, "#94a3b8", 2, 5);
      this.tiles.set(TILES.BIKE_SHED_PICKUP, canvas);
    }
    {
      const { canvas, ctx } = makeCanvas(16, 16);
      ctx.drawImage(this.tiles.get(TILES.STONE_RIDGE), 0, 0);
      px(ctx, 3, 2, "#1e293b", 10, 13);
      px(ctx, 4, 3, "#0f172a", 8, 6);
      px(ctx, 5, 4, "#22d3ee", 5, 1);
      px(ctx, 5, 6, "#34d399", 6, 1);
      px(ctx, 5, 10, "#64748b", 6, 2);
      this.tiles.set(TILES.CTF_TERMINAL, canvas);
    }
  }

  makeBuilding(wTiles, hTiles, opts) {
    const w = wTiles * 16;
    const h = hTiles * 16;
    const { canvas, ctx } = makeCanvas(w, h);
    const {
      roofColor,
      wallColor,
      trimColor = "#f8fafc",
      doorTileX = Math.floor(wTiles / 2),
      label = "",
      nightGlow = false,
      techStyle = false,
      arenaStyle = false
    } = opts;

    const roofH = Math.floor(h * 0.48);
    // Roof
    px(ctx, 2, 2, shadeHex(roofColor, -35), w - 4, roofH);
    px(ctx, 4, 0, roofColor, w - 8, roofH - 2);
    // Roof shingles/stripes
    for (let y = 4; y < roofH - 2; y += 4) {
      px(ctx, 4, y, shadeHex(roofColor, 20), w - 8, 1);
    }
    if (techStyle) {
      // Solar / satellite antenna
      px(ctx, w - 14, 2, "#38bdf8", 8, 6);
      px(ctx, 6, 2, "#0ea5e9", 10, 5);
    }
    if (arenaStyle) {
      // Golden emblem on roof
      px(ctx, Math.floor(w / 2) - 5, 6, "#fbbf24", 10, 8);
      px(ctx, Math.floor(w / 2) - 3, 8, "#fef08a", 6, 4);
    }

    // Walls
    px(ctx, 3, roofH, wallColor, w - 6, h - roofH - 2);
    px(ctx, 3, h - 5, shadeHex(wallColor, -35), w - 6, 3);
    px(ctx, 3, roofH, trimColor, w - 6, 2);

    // Windows
    const winColor = nightGlow ? "#fde047" : "#7dd3fc";
    const winFrame = "#334155";
    for (let tx = 0; tx < wTiles; tx++) {
      if (tx === doorTileX) continue;
      const wx = tx * 16 + 4;
      const wy = roofH + 6;
      px(ctx, wx, wy, winFrame, 8, 9);
      px(ctx, wx + 1, wy + 1, winColor, 6, 7);
      px(ctx, wx + 3, wy + 1, winFrame, 2, 7);
    }

    // Door
    const dx = doorTileX * 16 + 2;
    const dy = h - 16;
    px(ctx, dx, dy, "#1e293b", 12, 16);
    px(ctx, dx + 2, dy + 2, techStyle ? "#38bdf8" : "#78350f", 8, 14);
    px(ctx, dx + 8, dy + 8, "#fbbf24", 2, 2);

    // Sign plaque
    if (label) {
      const pw = Math.min(w - 10, label.length * 5 + 8);
      const pxx = Math.floor((w - pw) / 2);
      const pyy = roofH - 6;
      px(ctx, pxx, pyy, "#0f172a", pw, 9);
      px(ctx, pxx + 1, pyy + 1, "#f8fafc", pw - 2, 7);
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 6px monospace";
      ctx.textAlign = "center";
      ctx.fillText(label, w / 2, pyy + 6.5);
    }

    return canvas;
  }

  buildBuildings() {
    const specs = [
      ["house", 4, 3, { roofColor: "#dc2626", wallColor: "#fef3c7", doorTileX: 1, label: "ANANDHU" }],
      ["techlab", 5, 3, { roofColor: "#0284c7", wallColor: "#e2e8f0", doorTileX: 2, label: "TECH LAB", techStyle: true }],
      ["devcenter", 5, 3, { roofColor: "#4f46e5", wallColor: "#cbd5e1", doorTileX: 2, label: "DEV CENTER", techStyle: true }],
      ["arena", 6, 4, { roofColor: "#b45309", wallColor: "#fefce8", doorTileX: 2, label: "HALL OF FAME", arenaStyle: true }],
      ["stage", 6, 3, { roofColor: "#7c3aed", wallColor: "#1e293b", doorTileX: 2, label: "HACK STAGE", techStyle: true }],
      ["tent_a", 3, 2, { roofColor: "#059669", wallColor: "#34d399", doorTileX: 1, label: "TENT" }],
      ["tent_b", 3, 2, { roofColor: "#db2777", wallColor: "#f472b6", doorTileX: 1, label: "TENT" }],
      ["bikeshed", 3, 2, { roofColor: "#475569", wallColor: "#94a3b8", doorTileX: 1, label: "BIKE" }]
    ];
    FRIENDS.forEach((f, idx) => {
      specs.push([
        `friend_${idx}`,
        3,
        3,
        { roofColor: f.roofColor || "#0284c7", wallColor: "#fef9c3", doorTileX: 1, label: `F#${idx + 1}` }
      ]);
    });
    for (const [key, wt, ht, opt] of specs) {
      this.buildings.set(key, this.makeBuilding(wt, ht, opt));
      this.buildings.set(`${key}_night`, this.makeBuilding(wt, ht, { ...opt, nightGlow: true }));
    }
  }

  buildIndoorAndUnderwater() {
    // Indoor wood floor & carpets
    {
      const { canvas, ctx } = makeCanvas(16, 16);
      px(ctx, 0, 0, "#b87f4b", 16, 16);
      px(ctx, 0, 7, "#9c6738", 16, 1);
      px(ctx, 0, 15, "#9c6738", 16, 1);
      px(ctx, 7, 0, "#9c6738", 1, 7);
      px(ctx, 13, 8, "#9c6738", 1, 7);
      this.tiles.set(TILES.WOOD_FLOOR, canvas);
    }
    {
      const { canvas, ctx } = makeCanvas(16, 16);
      px(ctx, 0, 0, "#b91c1c", 16, 16);
      px(ctx, 1, 1, "#ef4444", 14, 14);
      px(ctx, 3, 3, "#fca5a5", 10, 10);
      px(ctx, 4, 4, "#dc2626", 8, 8);
      this.tiles.set(TILES.CARPET_RED, canvas);
    }
    {
      const { canvas, ctx } = makeCanvas(16, 16);
      px(ctx, 0, 0, "#1d4ed8", 16, 16);
      px(ctx, 2, 2, "#3b82f6", 12, 12);
      this.tiles.set(TILES.CARPET_BLUE, canvas);
    }
    {
      const { canvas, ctx } = makeCanvas(16, 16);
      px(ctx, 0, 0, "#334155", 16, 16);
      px(ctx, 0, 0, "#475569", 16, 10);
      px(ctx, 0, 10, "#94a3b8", 16, 2);
      px(ctx, 0, 12, "#1e293b", 16, 4);
      this.tiles.set(TILES.WALL_INDOOR, canvas);
    }
    {
      const { canvas, ctx } = makeCanvas(16, 16);
      ctx.drawImage(this.tiles.get(TILES.WOOD_FLOOR), 0, 0);
      px(ctx, 2, 1, "#78350f", 12, 14);
      px(ctx, 3, 2, "#a16207", 4, 12);
      px(ctx, 9, 2, "#a16207", 4, 12);
      px(ctx, 6, 7, "#fde047", 1, 2);
      px(ctx, 9, 7, "#fde047", 1, 2);
      this.tiles.set(TILES.WARDROBE, canvas);
    }
    {
      const { canvas, ctx } = makeCanvas(16, 16);
      ctx.drawImage(this.tiles.get(TILES.WOOD_FLOOR), 0, 0);
      px(ctx, 1, 4, "#92400e", 14, 10);
      px(ctx, 4, 1, "#1e293b", 8, 6);
      px(ctx, 5, 2, "#38bdf8", 6, 4);
      px(ctx, 2, 8, "#fef3c7", 4, 3);
      this.tiles.set(TILES.DESK_PC, canvas);
    }
    {
      const { canvas, ctx } = makeCanvas(16, 16);
      ctx.drawImage(this.tiles.get(TILES.WOOD_FLOOR), 0, 0);
      px(ctx, 2, 1, "#78350f", 12, 14);
      px(ctx, 3, 2, "#f8fafc", 10, 4);
      px(ctx, 3, 6, "#2563eb", 10, 8);
      this.tiles.set(TILES.BED, canvas);
    }
    {
      const { canvas, ctx } = makeCanvas(16, 16);
      ctx.drawImage(this.tiles.get(TILES.WALL_INDOOR), 0, 0);
      px(ctx, 3, 2, "#d97706", 10, 11);
      px(ctx, 4, 3, "#bae6fd", 8, 9);
      px(ctx, 5, 4, "#ffffff", 2, 4);
      this.tiles.set(TILES.MIRROR_FRAME, canvas);
    }
    {
      const { canvas, ctx } = makeCanvas(16, 16);
      ctx.drawImage(this.tiles.get(TILES.WOOD_FLOOR), 0, 0);
      px(ctx, 2, 4, "#dc2626", 12, 10);
      px(ctx, 4, 6, "#fca5a5", 8, 6);
      px(ctx, 6, 8, "#f8fafc", 4, 2);
      this.tiles.set(TILES.DOOR_EXIT_MAT, canvas);
    }
    {
      const { canvas, ctx } = makeCanvas(16, 16);
      ctx.drawImage(this.tiles.get(TILES.WOOD_FLOOR), 0, 0);
      px(ctx, 5, 9, "#b45309", 6, 6);
      px(ctx, 4, 3, "#16a34a", 8, 7);
      px(ctx, 6, 2, "#4ade80", 4, 4);
      this.tiles.set(TILES.PLANT_POT, canvas);
    }

    // Underwater tiles
    this.tiles.set(TILES.UW_SAND, this.makePath("#1e5b88", "#286ea1", "#164970"));
    this.tiles.set(TILES.UW_SAND_ALT, this.makePath("#1b547f", "#246897", "#144266"));
    {
      const { canvas, ctx } = makeCanvas(16, 16);
      ctx.drawImage(this.tiles.get(TILES.UW_SAND), 0, 0);
      px(ctx, 2, 4, "#0f2e4a", 12, 10);
      px(ctx, 4, 2, "#194366", 8, 8);
      this.tiles.set(TILES.UW_ROCK, canvas);
      this.tiles.set(TILES.UW_WALL, canvas);
    }
    {
      const { canvas, ctx } = makeCanvas(16, 16);
      ctx.drawImage(this.tiles.get(TILES.UW_SAND), 0, 0);
      px(ctx, 4, 4, "#ec4899", 3, 9);
      px(ctx, 9, 3, "#f472b6", 3, 10);
      px(ctx, 3, 6, "#fbcfe8", 10, 2);
      this.tiles.set(TILES.UW_CORAL_PINK, canvas);
    }
    {
      const { canvas, ctx } = makeCanvas(16, 16);
      ctx.drawImage(this.tiles.get(TILES.UW_SAND), 0, 0);
      px(ctx, 3, 5, "#06b6d4", 4, 8);
      px(ctx, 8, 3, "#22d3ee", 4, 10);
      px(ctx, 5, 2, "#a5f3fc", 6, 2);
      this.tiles.set(TILES.UW_CORAL_CYAN, canvas);
    }
    // Swaying seaweed (2 frames)
    const swFrames = [];
    for (let f = 0; f < 2; f++) {
      const { canvas, ctx } = makeCanvas(16, 16);
      ctx.drawImage(this.tiles.get(TILES.UW_SAND), 0, 0);
      const o = f === 1 ? 1 : -1;
      px(ctx, 5 + o, 2, "#10b981", 2, 5);
      px(ctx, 5, 7, "#059669", 2, 7);
      px(ctx, 10 - o, 3, "#34d399", 2, 5);
      px(ctx, 10, 8, "#059669", 2, 6);
      swFrames.push(canvas);
    }
    this.animTiles.set(TILES.UW_SEAWEED, swFrames);

    // Underwater Treasure Chest, Time Capsule, Surface Exit
    {
      const { canvas, ctx } = makeCanvas(16, 16);
      ctx.drawImage(this.tiles.get(TILES.UW_SAND), 0, 0);
      px(ctx, 2, 4, "#92400e", 12, 10);
      px(ctx, 3, 5, "#d97706", 10, 8);
      px(ctx, 2, 8, "#fbbf24", 12, 2);
      px(ctx, 7, 7, "#fef08a", 2, 3);
      this.tiles.set(TILES.UW_CHEST, canvas);
    }
    {
      const { canvas, ctx } = makeCanvas(16, 16);
      ctx.drawImage(this.tiles.get(TILES.UW_SAND), 0, 0);
      px(ctx, 4, 2, "#94a3b8", 8, 12);
      px(ctx, 5, 3, "#38bdf8", 6, 10);
      px(ctx, 6, 5, "#e0f2fe", 4, 5);
      this.tiles.set(TILES.UW_CAPSULE, canvas);
    }
    {
      const frames = [];
      for (let f = 0; f < 2; f++) {
        const { canvas, ctx } = makeCanvas(16, 16);
        ctx.drawImage(this.tiles.get(TILES.UW_SAND), 0, 0);
        px(ctx, 2, 2, "#38bdf8", 12, 12);
        px(ctx, 4, 4, f ? "#bae6fd" : "#7dd3fc", 8, 8);
        px(ctx, 7, 3, "#ffffff", 2, 5);
        frames.push(canvas);
      }
      this.animTiles.set(TILES.UW_SURFACE_EXIT, frames);
    }
  }

  buildEntitiesAndEffects() {
    // Shadow
    {
      const { canvas, ctx } = makeCanvas(16, 8);
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.fillRect(3, 2, 10, 4);
      ctx.fillRect(5, 1, 6, 6);
      this.shadowCanvas = canvas;
    }
    // Collectible glowing orb (4 frames)
    for (let f = 0; f < 4; f++) {
      const { canvas, ctx } = makeCanvas(16, 16);
      const bob = f === 1 ? -1 : f === 3 ? 1 : 0;
      px(ctx, 4, 4 + bob, "#f59e0b", 8, 8);
      px(ctx, 5, 3 + bob, "#fde047", 6, 8);
      px(ctx, 6, 5 + bob, "#ffffff", 2, 2);
      this.collectibleFrames.push(canvas);
    }
  }

  /**
   * Builds a 4-direction sprite sheet for a customizable trainer or NPC.
   * Returned structure: { idle: {down,up,left,right}, walk1: {...}, walk2: {...}, swim: [{...},{...}], bike: [{...},{...}], portrait }
   */
  buildCharacterSheet(appearance) {
    const {
      gender = "boy",
      hairColor = "#1f2937",
      skinColor = "#eab691",
      topStyle = "hoodie",
      topColor = "#2563eb",
      bottomColor = "#1e293b",
      shoesColor = "#dc2626",
      hasCap = true,
      capColor = "#e11d48"
    } = appearance;

    const dirs = ["down", "up", "left", "right"];
    const sheet = {
      idle: {},
      walk1: {},
      walk2: {},
      swim: [{}, {}],
      bike: [{}, {}],
      portrait: null
    };

    const drawCharFrame = (dir, stepMode, frameIdx, onBike = false, inWater = false) => {
      const { canvas, ctx } = makeCanvas(20, 24);
      const ox = 2; // center 16px char in 20px canvas
      const bob = stepMode !== 0 ? -1 : 0;
      const bikeLift = onBike ? -3 : 0;
      const y0 = 2 + bob + bikeLift;

      // Bike frame behind character if onBike
      if (onBike) {
        const wheelColor = "#0f172a";
        const rim = frameIdx % 2 === 0 ? "#cbd5e1" : "#94a3b8";
        if (dir === "left" || dir === "right") {
          px(ctx, 1, 17, wheelColor, 5, 5);
          px(ctx, 14, 17, wheelColor, 5, 5);
          px(ctx, 2, 18, rim, 3, 3);
          px(ctx, 15, 18, rim, 3, 3);
          px(ctx, 4, 15, "#ef4444", 11, 2);
        } else {
          px(ctx, 8, 17, wheelColor, 4, 6);
          px(ctx, 9, 18, rim, 2, 4);
          px(ctx, 6, 12, "#ef4444", 8, 2);
        }
      }

      // Swimming water ring
      if (inWater) {
        const rip = frameIdx % 2;
        px(ctx, 2 - rip, 15, "#bae6fd", 16 + rip * 2, 2);
        px(ctx, 4, 17, "#38bdf8", 12, 2);
      }

      const hairDark = shadeHex(hairColor, -28);
      const topDark = shadeHex(topColor, -30);
      const topLight = shadeHex(topColor, 24);
      const skinDark = shadeHex(skinColor, -24);

      // Head
      px(ctx, ox + 4, y0, hairDark, 8, 3);
      px(ctx, ox + 3, y0 + 2, hairColor, 10, 6);

      if (dir === "down") {
        px(ctx, ox + 4, y0 + 3, skinColor, 8, 5);
        px(ctx, ox + 5, y0 + 5, "#111827", 1, 2); // left eye
        px(ctx, ox + 10, y0 + 5, "#111827", 1, 2); // right eye
        if (gender === "girl") {
          px(ctx, ox + 3, y0 + 4, hairColor, 1, 6);
          px(ctx, ox + 12, y0 + 4, hairColor, 1, 6);
        }
      } else if (dir === "up") {
        px(ctx, ox + 3, y0 + 1, hairColor, 10, 7);
        if (gender === "girl") {
          px(ctx, ox + 4, y0 + 7, hairColor, 8, 3);
        }
      } else if (dir === "left") {
        px(ctx, ox + 3, y0 + 3, skinColor, 5, 5);
        px(ctx, ox + 4, y0 + 5, "#111827", 1, 2);
        if (gender === "girl") px(ctx, ox + 8, y0 + 4, hairColor, 4, 5);
      } else {
        px(ctx, ox + 8, y0 + 3, skinColor, 5, 5);
        px(ctx, ox + 11, y0 + 5, "#111827", 1, 2);
        if (gender === "girl") px(ctx, ox + 4, y0 + 4, hairColor, 4, 5);
      }

      // Cap
      if (hasCap) {
        const capDark = shadeHex(capColor, -30);
        px(ctx, ox + 3, y0 - 1, capColor, 10, 3);
        px(ctx, ox + 5, y0, "#f8fafc", 3, 1);
        if (dir === "down") px(ctx, ox + 4, y0 + 2, capDark, 8, 1);
        else if (dir === "left") px(ctx, ox + 1, y0 + 1, capDark, 4, 1);
        else if (dir === "right") px(ctx, ox + 11, y0 + 1, capDark, 4, 1);
      }

      // Torso (varies by topStyle)
      const torsoY = y0 + 8;
      if (dir === "down" || dir === "up") {
        px(ctx, ox + 3, torsoY, topColor, 10, 6);
        px(ctx, ox + 3, torsoY + 4, topDark, 10, 2);
        if (topStyle === "hoodie" && dir === "down") {
          px(ctx, ox + 6, torsoY + 1, topLight, 4, 2);
          px(ctx, ox + 5, torsoY + 3, "#f8fafc", 1, 2);
          px(ctx, ox + 10, torsoY + 3, "#f8fafc", 1, 2);
        } else if (topStyle === "jersey" && dir === "down") {
          px(ctx, ox + 7, torsoY + 1, "#fde047", 2, 4);
        } else if (topStyle === "kurta") {
          px(ctx, ox + 3, torsoY + 4, topColor, 10, 4);
          px(ctx, ox + 7, torsoY, "#fef3c7", 2, 4);
        } else if (topStyle === "jacket" && dir === "down") {
          px(ctx, ox + 6, torsoY, "#f8fafc", 4, 6);
          px(ctx, ox + 4, torsoY, topDark, 2, 6);
          px(ctx, ox + 10, torsoY, topDark, 2, 6);
        }
        // Arms
        const armSwing = stepMode === 1 ? 1 : stepMode === 2 ? -1 : 0;
        px(ctx, ox + 1, torsoY + (armSwing > 0 ? 1 : 0), topDark, 2, 5);
        px(ctx, ox + 13, torsoY + (armSwing < 0 ? 1 : 0), topDark, 2, 5);
        px(ctx, ox + 1, torsoY + 4 + (armSwing > 0 ? 1 : 0), skinDark, 2, 2);
        px(ctx, ox + 13, torsoY + 4 + (armSwing < 0 ? 1 : 0), skinDark, 2, 2);
      } else {
        px(ctx, ox + 5, torsoY, topColor, 6, 6);
        if (topStyle === "kurta") px(ctx, ox + 5, torsoY + 4, topColor, 6, 4);
        const armOff = stepMode === 1 ? -1 : stepMode === 2 ? 1 : 0;
        px(ctx, ox + 6 + armOff, torsoY + 1, topLight, 4, 4);
        px(ctx, ox + 7 + armOff, torsoY + 4, skinColor, 2, 2);
      }

      // Legs & Shoes (hidden if swimming)
      if (!inWater) {
        const legY = torsoY + 6;
        if (dir === "down" || dir === "up") {
          const lOff = stepMode === 1 ? -1 : 0;
          const rOff = stepMode === 2 ? -1 : 0;
          px(ctx, ox + 4, legY + lOff, bottomColor, 3, 4);
          px(ctx, ox + 9, legY + rOff, bottomColor, 3, 4);
          px(ctx, ox + 4, legY + 3 + lOff, shoesColor, 3, 2);
          px(ctx, ox + 9, legY + 3 + rOff, shoesColor, 3, 2);
        } else {
          const stride = stepMode === 1 ? -2 : stepMode === 2 ? 2 : 0;
          px(ctx, ox + 6 + stride, legY, bottomColor, 3, 4);
          px(ctx, ox + 7 - stride, legY, shadeHex(bottomColor, -20), 3, 4);
          px(ctx, ox + 6 + stride, legY + 3, shoesColor, 3, 2);
          px(ctx, ox + 7 - stride, legY + 3, shoesColor, 3, 2);
        }
      }

      return canvas;
    };

    for (const d of dirs) {
      sheet.idle[d] = drawCharFrame(d, 0, 0);
      sheet.walk1[d] = drawCharFrame(d, 1, 1);
      sheet.walk2[d] = drawCharFrame(d, 2, 2);
      sheet.swim[0][d] = drawCharFrame(d, 1, 0, false, true);
      sheet.swim[1][d] = drawCharFrame(d, 2, 1, false, true);
      sheet.bike[0][d] = drawCharFrame(d, 1, 0, true, false);
      sheet.bike[1][d] = drawCharFrame(d, 2, 1, true, false);
    }

    // 32x32 portrait for HUD & Trainer Card
    const p = makeCanvas(32, 32);
    p.ctx.fillStyle = "#1e293b";
    p.ctx.fillRect(0, 0, 32, 32);
    p.ctx.drawImage(sheet.idle.down, 2, 2, 28, 28);
    sheet.portrait = p.canvas;

    return sheet;
  }

  getNpcSheet(id, appearance) {
    if (!this.npcSheets.has(id)) {
      this.npcSheets.set(id, this.buildCharacterSheet(appearance));
    }
    return this.npcSheets.get(id);
  }
}

export function generateFaviconDataUrl() {
  const { canvas, ctx } = makeCanvas(16, 16);
  px(ctx, 0, 0, "#0f172a", 16, 16);
  px(ctx, 1, 1, "#22c55e", 14, 14);
  px(ctx, 2, 2, "#14532d", 12, 12);
  // Pixel 'A' + RPG Poké-badge gleam
  px(ctx, 6, 3, "#fde047", 4, 2);
  px(ctx, 5, 5, "#fde047", 2, 7);
  px(ctx, 9, 5, "#fde047", 2, 7);
  px(ctx, 6, 7, "#fde047", 4, 2);
  return canvas.toDataURL("image/png");
}
