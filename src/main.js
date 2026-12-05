// Main entry point: fixed-timestep game loop, state & localStorage persistence,
// interaction dispatcher, achievement tracker, and responsive pixel canvas scaling.

import { AssetManager, TILE_SIZE, generateFaviconDataUrl } from "./assets.js";
import { AudioManager } from "./audio.js";
import { COLLECTIBLES, FRIENDS, PROFILE } from "./data/portfolio.js";
import { InputManager } from "./input.js";
import { ZONES } from "./map.js";
import { NPC, WorldLifeManager, createAllNpcs } from "./npc.js";
import { Player } from "./player.js";
import { SceneManager } from "./scenes.js";
import { UIManager } from "./ui.js";

const SAVE_KEY = "anandhu_world_save_v1";

class GameApp {
  constructor() {
    this.canvas = document.getElementById("game-canvas");
    this.ctx = this.canvas.getContext("2d");
    this.viewW = 400;
    this.viewH = 240;

    this.assets = new AssetManager();
    this.audio = new AudioManager();
    this.input = new InputManager();
    this.worldLife = new WorldLifeManager();
    this.scenes = null;
    this.player = null;
    this.npcs = [];
    this.ui = new UIManager(this.audio, this.assets);

    this.running = false;
    this.started = false;
    this.animTime = 0;
    this.lastFrame = 0;
    this.accumulator = 0;
    this.lastDoorKey = "";

    this.state = {
      visitedZones: ["village"],
      collectedIds: [],
      friendsMet: [],
      achievements: [],
      uwChestOpened: false,
      uwCapsuleOpened: false,
      guideGreeted: false,
      sceneId: "overworld"
    };

    this.settings = {
      showControls: this.input.isTouchDevice,
      showNameTag: true,
      isRaining: false,
      forceNight: false,
      highContrastDialogue: false,
      reducedMotion: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || false,
      textSpeed: "normal"
    };
  }

  async boot() {
    this.setPixelFavicon();
    const bar = document.getElementById("loading-bar-fill");
    const msg = document.getElementById("loading-status");

    await this.assets.init((pct, label) => {
      if (bar) bar.style.width = `${pct}%`;
      if (msg) msg.textContent = label;
    });

    this.scenes = new SceneManager(this.assets, this.worldLife);
    this.player = new Player(this.assets);
    this.npcs = createAllNpcs(this.assets);

    this.ui.init({
      onStartNewGame: (name, appearance) => this.startNewGame(name, appearance),
      onContinueGame: () => this.continueGame(),
      onToggleMute: () => {
        this.audio.setMuted(!this.audio.muted);
        this.saveGame();
      },
      onToggleControls: () => {
        this.settings.showControls = !this.settings.showControls;
        this.applySettingsUI();
        this.saveGame();
      },
      onToggleBike: () => this.toggleBike(),
      onUpdateAppearance: (patch) => {
        this.player.setAppearance(patch);
        this.saveGame();
      },
      onFastTravel: (zoneId) => this.fastTravel(zoneId),
      onSetSetting: (k, v) => {
        this.settings[k] = v;
        this.applySettingsUI();
        this.saveGame();
      },
      onSave: () => this.saveGame(),
      onResetProgress: () => this.resetProgress(),
      getState: () => ({ ...this.state, sceneId: this.scenes.currentId }),
      getPlayer: () => this.player,
      getSettings: () => this.settings,
      getExplorerPercent: () => this.computeExplorerPercent()
    });

    this.input.init({
      onFirstUserGesture: () => this.audio.unlock(),
      onKonami: () => this.triggerKonamiEgg()
    });

    window.addEventListener("resize", () => this.resizeCanvas());
    window.addEventListener("orientationchange", () => this.checkOrientation());
    this.resizeCanvas();
    this.checkOrientation();

    const saved = this.loadSaveRaw();
    this.ui.showTitleScreen(Boolean(saved));

    setTimeout(() => {
      document.getElementById("loading-screen")?.classList.add("hidden");
    }, 250);

    this.running = true;
    this.lastFrame = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  setPixelFavicon() {
    const link = document.getElementById("pixel-favicon");
    if (link) link.href = generateFaviconDataUrl();
  }

  resizeCanvas() {
    const w = window.innerWidth || 800;
    const h = window.innerHeight || 600;
    const scale = w >= 900 ? 3 : 2;
    this.viewW = Math.max(240, Math.ceil(w / scale));
    this.viewH = Math.max(160, Math.ceil(h / scale));
    this.canvas.width = this.viewW;
    this.canvas.height = this.viewH;
    this.ctx.imageSmoothingEnabled = false;
    this.checkOrientation();
  }

  checkOrientation() {
    const overlay = document.getElementById("portrait-overlay");
    if (!overlay) return;
    const isPortrait = window.innerHeight > window.innerWidth;
    const smallTouch = this.input.isTouchDevice && window.innerWidth < 700;
    overlay.classList.toggle("hidden", !(isPortrait && smallTouch));
  }

  applySettingsUI() {
    const touchEl = document.getElementById("touch-controls");
    const showTouch = Boolean(this.settings.showControls && this.started);
    if (touchEl) {
      touchEl.classList.toggle("hidden", !showTouch);
    }
    document.body.classList.toggle("has-touch-controls", showTouch);
    const dlgEl = document.getElementById("dialogue-box");
    if (dlgEl) {
      dlgEl.classList.toggle("is-high-contrast", Boolean(this.settings.highContrastDialogue));
    }
    this.scenes.isRaining = Boolean(this.settings.isRaining);
    if (this.settings.forceNight) {
      this.scenes.timeOfDay = 0.85;
      this.scenes.dayNightPaused = true;
    } else {
      this.scenes.dayNightPaused = false;
    }
    this.ui.textSpeed = this.settings.textSpeed || "normal";
  }

  startNewGame(name, appearance) {
    this.started = true;
    this.player.name = name;
    this.player.setAppearance(appearance);
    this.player.hasRunningShoes = false;
    this.player.hasBike = false;
    this.player.onBike = false;
    this.player.swimming = false;
    this.player.teleport(21, 47, "down");

    this.state = {
      visitedZones: ["village"],
      collectedIds: [],
      friendsMet: [],
      achievements: [],
      uwChestOpened: false,
      uwCapsuleOpened: false,
      guideGreeted: false,
      sceneId: "overworld"
    };
    this.scenes.currentId = "overworld";
    this.scenes.maps.overworld.collectibles.forEach((c) => (c.collected = false));
    this.scenes.camX = 0;
    this.scenes.camY = 0;

    document.getElementById("hud")?.classList.remove("hidden");
    this.applySettingsUI();
    this.ui.updateHUD(this.player, this.scenes.map.getZoneAt(this.player.tx, this.player.ty), {
      ...this.state,
      sceneId: this.scenes.currentId
    });
    this.saveGame();

    this.ui.startDialogue({
      speaker: "Narrator",
      playerName: this.player.name,
      lines: [
        `Welcome, ${this.player.name}! This world was created by Anandhu Krishnan. Explore it to learn about him.`,
        "Tip: Step inside Anandhu's House right behind you to meet Anandhu, grab your Running Shoes, and customize your outfit—or use the DevNav bar on the top right anytime!"
      ],
      voice: { blipPitch: 480, ttsPitch: 1.0, ttsRate: 1.05 }
    });
  }

  continueGame() {
    const data = this.loadSaveRaw();
    if (!data) return;
    this.started = true;
    this.player.name = data.name || "Traveler";
    if (data.appearance) this.player.setAppearance(data.appearance);
    this.player.hasRunningShoes = Boolean(data.hasRunningShoes);
    this.player.hasBike = Boolean(data.hasBike);
    this.player.onBike = Boolean(data.onBike);

    if (data.state) {
      this.state = { ...this.state, ...data.state };
    }
    const sceneId = this.state.sceneId || "overworld";
    this.scenes.currentId = this.scenes.maps[sceneId] ? sceneId : "overworld";
    this.audio.setUnderwaterMode(this.scenes.currentId === "underwater");

    const pos = data.position || { tx: 21, ty: 47, dir: "down" };
    this.player.teleport(pos.tx, pos.ty, pos.dir || "down");

    // Sync collectibles
    const gotSet = new Set(this.state.collectedIds || []);
    this.scenes.maps.overworld.collectibles.forEach((c) => {
      c.collected = gotSet.has(c.id);
    });

    if (data.settings) {
      this.settings = { ...this.settings, ...data.settings };
    }
    if (data.audio) {
      if (typeof data.audio.muted === "boolean") this.audio.setMuted(data.audio.muted);
      if (data.audio.volumes) {
        Object.entries(data.audio.volumes).forEach(([k, v]) => this.audio.setVolume(k, v));
      }
      this.audio.voiceSpeechEnabled = Boolean(data.audio.voiceSpeechEnabled);
    }

    document.getElementById("hud")?.classList.remove("hidden");
    this.applySettingsUI();
    this.ui.showToast(`Welcome back, ${this.player.name}!`);
  }

  loadSaveRaw() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  saveGame() {
    if (!this.started) return;
    try {
      const payload = {
        name: this.player.name,
        appearance: this.player.appearance,
        hasRunningShoes: this.player.hasRunningShoes,
        hasBike: this.player.hasBike,
        onBike: this.player.onBike,
        position: { tx: this.player.tx, ty: this.player.ty, dir: this.player.dir },
        state: { ...this.state, sceneId: this.scenes.currentId },
        settings: this.settings,
        audio: {
          muted: this.audio.muted,
          volumes: this.audio.volumes,
          voiceSpeechEnabled: this.audio.voiceSpeechEnabled
        }
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    } catch {
      // Storage unavailable or quota exceeded
    }
  }

  resetProgress() {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {}
    this.started = false;
    document.getElementById("hud")?.classList.add("hidden");
    document.getElementById("touch-controls")?.classList.add("hidden");
    this.ui.closeDialogue();
    this.ui.showTitleScreen(false);
    this.ui.showToast("Progress reset.");
  }

  computeExplorerPercent() {
    const total = ZONES.length + COLLECTIBLES.length + FRIENDS.length + 2;
    const got =
      this.state.visitedZones.length +
      this.state.collectedIds.length +
      this.state.friendsMet.length +
      (this.state.uwChestOpened ? 1 : 0) +
      (this.state.uwCapsuleOpened ? 1 : 0);
    return Math.min(100, Math.round((got / total) * 100));
  }

  grantAchievement(id, label) {
    if (this.state.achievements.includes(id)) return;
    this.state.achievements.push(id);
    this.ui.showToast(`🏆 Achievement: ${label}`);
    this.saveGame();
  }

  checkExplorerComplete() {
    if (this.computeExplorerPercent() >= 100) {
      this.grantAchievement("explorer_100", "100% World Explorer!");
    }
  }

  toggleBike() {
    if (!this.started || this.ui.activeModal || this.ui.dialogue.active) return;
    if (!this.player.hasBike) {
      this.ui.showToast("Find the Bike Shed west of Start Village first!");
      return;
    }
    if (this.scenes.currentId !== "overworld" || this.player.swimming) {
      this.ui.showToast("Cannot ride the bicycle indoors or in water!");
      return;
    }
    this.player.onBike = !this.player.onBike;
    this.audio.playMenuSelect();
    if (this.player.onBike) {
      this.grantAchievement("first_bike", "First Bike Ride!");
      this.ui.showToast("🚲 Bicycle equipped! (Press B for Bell)");
    } else {
      this.ui.showToast("Dismounted bicycle.");
    }
    this.saveGame();
  }

  fastTravel(zoneId) {
    const z = ZONES.find((item) => item.id === zoneId);
    if (!z) return;
    this.audio.playZoneDiscover();
    this.scenes.switchScene("overworld", () => {
      this.audio.setUnderwaterMode(false);
      this.player.swimming = false;
      this.player.teleport(z.spawn.x, z.spawn.y, "down");
      this.scenes.camX = 0;
      this.scenes.camY = 0;
      if (!this.state.visitedZones.includes(z.id)) {
        this.state.visitedZones.push(z.id);
      }
      this.saveGame();
    });
  }

  triggerKonamiEgg() {
    if (!this.started) return;
    this.audio.unlock();
    this.audio.playChest();
    this.player.hasRunningShoes = true;
    this.player.hasBike = true;
    this.grantAchievement("konami", "Secret Konami Master!");
    this.ui.startDialogue({
      speaker: "Secret Terminal [@the_frenziedsage]",
      playerName: this.player.name,
      lines: [
        "KONAMI CODE ACCEPTED, {player}!",
        "You unlocked Anandhu's developer stash: Running Shoes & Bicycle are now equipped in your bag, plus a hidden salute from Idukki!"
      ],
      voice: { blipPitch: 620, ttsPitch: 1.15, ttsRate: 1.1 }
    });
    this.saveGame();
  }

  getNearbyTarget() {
    const map = this.scenes.map;
    const front = this.player.getFrontTile();

    // Adjacent NPC in front or next to player
    const npcFront = this.npcs.find(
      (n) => n.mapId === map.id && n.tx === front.x && n.ty === front.y
    );
    if (npcFront) return { kind: "npc", tx: npcFront.tx, ty: npcFront.ty, npc: npcFront };

    // Standing on or facing an interactable tile
    const standKey = `${this.player.tx},${this.player.ty}`;
    if (map.interactables.has(standKey)) {
      return { kind: "tile", tx: this.player.tx, ty: this.player.ty, data: map.interactables.get(standKey) };
    }
    const frontKey = `${front.x},${front.y}`;
    if (map.interactables.has(frontKey)) {
      return { kind: "tile", tx: front.x, ty: front.y, data: map.interactables.get(frontKey) };
    }
    if (map.doors.has(frontKey)) {
      return { kind: "door", tx: front.x, ty: front.y, data: map.doors.get(frontKey) };
    }
    return null;
  }

  handleInteract(target) {
    if (!target) return;
    if (target.kind === "npc") {
      this.talkToNpc(target.npc);
    } else if (target.kind === "door") {
      this.triggerDoor(target.data, target.tx, target.ty);
    } else if (target.kind === "tile") {
      this.triggerInteractable(target.data, target.tx, target.ty);
    }
  }

  talkToNpc(npc) {
    npc.paused = true;
    npc.faceToward(this.player.tx, this.player.ty);

    if (npc.kind === "guide") {
      this.openAnandhuGuideDialogue(npc);
      return;
    }

    if (npc.kind === "friend" && npc.friendIndex !== null) {
      const f = FRIENDS[npc.friendIndex];
      if (!this.state.friendsMet.includes(f.id)) {
        this.state.friendsMet.push(f.id);
        this.grantAchievement("first_friend", "First Friend Met!");
        this.checkExplorerComplete();
      }
      this.ui.startDialogue({
        speaker: `${f.name} (${f.role})`,
        playerName: this.player.name,
        lines: [...f.dialogue, `How they helped: ${f.howTheyHelped}`],
        voice: npc.voice,
        onComplete: () => {
          npc.paused = false;
          this.saveGame();
        }
      });
      return;
    }

    this.ui.startDialogue({
      speaker: npc.name,
      playerName: this.player.name,
      lines: npc.lines,
      voice: npc.voice,
      onComplete: () => {
        npc.paused = false;
      }
    });
  }

  openAnandhuGuideDialogue(npc) {
    const firstTimeShoes = !this.player.hasRunningShoes;
    if (firstTimeShoes) {
      this.player.hasRunningShoes = true;
      this.audio.playCollectible();
      this.grantAchievement("running_shoes", "Got Running Shoes!");
      this.saveGame();
    }

    const introLines = [
      firstTimeShoes
        ? "Hey {player}! Welcome inside my home! First, take these RUNNING SHOES—hold Shift (or B on mobile) to sprint at 2x speed!"
        : "Welcome back inside, {player}! Ready to explore more of my world?",
      "I'm Anandhu Krishnan—a third-year B.Tech CSE student at MBCCET, Peermade, Kerala, building full-stack web apps, UI/UX designs, and bare-metal IoT prototypes.",
      "Outside coursework, I lead FOSS Club MBCCET, serve as Volunteer Secretary of NSS Unit 180, convene IIC & EDC innovation programs, and tinker with Linux (nearly 50 OS installs!).",
      "Explore Tech Lab District north for my projects, Leadership Arena for badges, Hackathon Ridge for CTFs, Idukki Lake to dive underwater, or Friends' Village to meet my crew!"
    ];

    const showChoiceMenu = () => {
      this.ui.startDialogue({
        speaker: "Anandhu Krishnan",
        playerName: this.player.name,
        lines: ["What would you like to check next, {player}?"],
        voice: npc.voice,
        choices: [
          { id: "who", label: "Who are you?" },
          { id: "projects", label: "Show me your projects" },
          { id: "friends", label: "Where are your friends?" },
          { id: "bye", label: "Bye" }
        ],
        onChoice: (picked) => {
          if (!picked || picked.id === "bye") {
            npc.paused = false;
            return;
          }
          if (picked.id === "who") {
            this.ui.openModal("about");
            npc.paused = false;
          } else if (picked.id === "projects") {
            this.ui.openModal("projects");
            npc.paused = false;
          } else if (picked.id === "friends") {
            this.ui.startDialogue({
              speaker: "Anandhu Krishnan",
              playerName: this.player.name,
              lines: [
                "Head east past the Crossroads and Idukki Lake to reach Friends' Village (Thank-You Town)!",
                "Each cottage belongs to a friend or mentor who helped along the journey. You can also click 'Friends' in DevNav anytime."
              ],
              voice: npc.voice,
              onComplete: () => {
                npc.paused = false;
              }
            });
          }
        }
      });
    };

    if (!this.state.guideGreeted) {
      this.state.guideGreeted = true;
      this.ui.startDialogue({
        speaker: "Anandhu Krishnan",
        playerName: this.player.name,
        lines: introLines,
        voice: npc.voice,
        onComplete: showChoiceMenu
      });
    } else {
      showChoiceMenu();
    }
  }

  triggerDoor(action, tx, ty) {
    if (!action) return;
    if (action.type === "scene") {
      this.scenes.triggerDoorAnim(tx, ty);
      this.audio.playDoor();
      this.scenes.switchScene(action.target, () => {
        this.audio.setUnderwaterMode(action.target === "underwater");
        if (action.target === "house") {
          this.player.teleport(8, 11, "up");
        } else {
          const sp = action.spawn || { x: 21, y: 47 };
          this.player.teleport(sp.x, sp.y, "down");
        }
        this.scenes.camX = 0;
        this.scenes.camY = 0;
        this.saveGame();
      });
    } else if (action.type === "surface") {
      this.surfaceFromUnderwater();
    } else if (action.type === "modal") {
      this.scenes.triggerDoorAnim(tx, ty);
      this.audio.playDoor();
      this.ui.openModal(action.modal);
    } else if (action.type === "bike_shed") {
      this.grantBicycle();
    } else if (action.type === "friend_house") {
      const f = FRIENDS[action.index];
      if (f) {
        if (!this.state.friendsMet.includes(f.id)) {
          this.state.friendsMet.push(f.id);
          this.grantAchievement("first_friend", "First Friend Met!");
          this.checkExplorerComplete();
        }
        this.audio.playDoor();
        this.ui.startDialogue({
          speaker: `${f.name} · ${f.houseLabel}`,
          playerName: this.player.name,
          lines: [...f.dialogue, `Contribution: ${f.howTheyHelped}`],
          onComplete: () => this.saveGame()
        });
      }
    } else if (action.type === "dialogue_id") {
      this.triggerDialogueId(action.id);
    }
  }

  grantBicycle() {
    if (!this.player.hasBike) {
      this.player.hasBike = true;
      this.player.onBike = true;
      this.audio.playCollectible();
      this.grantAchievement("first_bike", "Acquired Bicycle!");
      this.ui.startDialogue({
        speaker: "Bike Shed",
        playerName: this.player.name,
        lines: [
          "{player} received the Mountain Bicycle!",
          "Press Tab or C (or tap the Bike button) anytime outdoors to toggle 3x cycling speed. Press B to ring the bell!"
        ]
      });
      this.saveGame();
    } else {
      this.toggleBike();
    }
  }

  triggerInteractable(data, tx, ty) {
    if (!data) return;
    if (data.type === "modal") {
      if (data.modal === "treasure") {
        this.audio.playChest();
        this.state.uwChestOpened = true;
        this.checkExplorerComplete();
        this.saveGame();
      } else if (data.modal === "capsule") {
        this.audio.playChest();
        this.state.uwCapsuleOpened = true;
        this.checkExplorerComplete();
        this.saveGame();
      }
      this.ui.openModal(data.modal);
    } else if (data.type === "sign") {
      this.audio.playMenuSelect();
      this.ui.startDialogue({
        speaker: "Signpost",
        playerName: this.player.name,
        lines: data.lines
      });
    } else if (data.type === "bike_pickup") {
      this.grantBicycle();
    } else if (data.type === "dive_prompt") {
      this.promptDive();
    } else if (data.type === "surface") {
      this.surfaceFromUnderwater();
    } else if (data.type === "dialogue_id") {
      this.triggerDialogueId(data.id);
    }
  }

  triggerDialogueId(id) {
    if (id === "house_mirror") {
      this.audio.playMenuSelect();
      const fact = PROFILE.funFacts[Math.floor(Math.random() * PROFILE.funFacts.length)];
      this.ui.startDialogue({
        speaker: "Photo Frame & Mirror",
        playerName: this.player.name,
        lines: [
          "You look sharp today, {player}! A framed sticky note on the mirror reads:",
          fact
        ]
      });
    } else if (id === "house_bed") {
      this.audio.playMenuSelect();
      this.ui.startDialogue({
        speaker: "Cozy Bed",
        playerName: this.player.name,
        lines: ["A neatly made bed—and a Ventoy USB stick sitting on the nightstand!"]
      });
    } else if (id === "tent_a") {
      this.ui.startDialogue({
        speaker: "Hackathon Tent · Team VajraM",
        playerName: this.player.name,
        lines: ["Sticky notes, coffee mugs, and orbital math equations from NASA Space Apps Challenge cover the table!"]
      });
    } else if (id === "tent_b") {
      this.ui.startDialogue({
        speaker: "Hackathon Tent · DECENDA CTF",
        playerName: this.player.name,
        lines: ["Flags, Linux terminal cheatsheets, and Hack Till Dawn badges line the tent wall."]
      });
    }
  }

  promptDive() {
    if (this.ui.dialogue.active) return;
    this.ui.startDialogue({
      speaker: "Idukki Lake Dock",
      playerName: this.player.name,
      lines: ["Crystal-clear lake depths shimmer below the dock. Dive in?"],
      choices: [
        { id: "yes", label: "YES — Dive Underwater" },
        { id: "no", label: "NO — Stay on Dock" }
      ],
      onChoice: (picked) => {
        if (picked && picked.id === "yes") {
          this.audio.playSplash();
          this.grantAchievement("first_dive", "Deep Lake Diver!");
          this.scenes.switchScene("underwater", () => {
            this.player.onBike = false;
            this.player.swimming = true;
            this.audio.setUnderwaterMode(true);
            this.player.teleport(21, 6, "down");
            this.scenes.camX = 0;
            this.scenes.camY = 0;
            this.saveGame();
          });
        }
      }
    });
  }

  surfaceFromUnderwater() {
    if (this.scenes.currentId !== "underwater" || this.scenes.transition.active) return;
    this.audio.playSplash();
    this.scenes.switchScene("overworld", () => {
      this.audio.setUnderwaterMode(false);
      this.player.swimming = false;
      this.player.teleport(52, 65, "up");
      this.scenes.camX = 0;
      this.scenes.camY = 0;
      this.saveGame();
    });
  }

  onStepTile(tx, ty) {
    const map = this.scenes.map;
    const key = `${tx},${ty}`;

    // Door step trigger
    if (map.doors.has(key) && this.lastDoorKey !== key) {
      this.lastDoorKey = key;
      this.triggerDoor(map.doors.get(key), tx, ty);
      return;
    }
    this.lastDoorKey = "";

    // Dock edge auto-prompt
    if (map.id === "overworld" && key === "52,66") {
      this.promptDive();
      return;
    }

    // Collectibles pickup
    for (const c of map.collectibles) {
      if (!c.collected && c.tx === tx && c.ty === ty) {
        c.collected = true;
        if (!this.state.collectedIds.includes(c.id)) {
          this.state.collectedIds.push(c.id);
        }
        this.audio.playCollectible();
        this.grantAchievement("first_orb", "First Skill Orb Found!");
        this.checkExplorerComplete();
        this.saveGame();
        this.ui.startDialogue({
          speaker: `Skill Orb · ${c.item.skill}`,
          playerName: this.player.name,
          lines: [
            `Collected "${c.item.name}" (${this.state.collectedIds.length}/${COLLECTIBLES.length})!`,
            c.item.fact
          ]
        });
      }
    }

    // Track visited zones
    if (map.id === "overworld") {
      const z = map.getZoneAt(tx, ty);
      if (z && !this.state.visitedZones.includes(z.id)) {
        this.state.visitedZones.push(z.id);
        this.audio.playZoneDiscover();
        this.grantAchievement(`zone_${z.id}`, `Discovered ${z.name}!`);
        this.checkExplorerComplete();
        this.saveGame();
      }
    }
  }

  updateAudioEnvironment() {
    const map = this.scenes.map;
    const zone = map.getZoneAt(this.player.tx, this.player.ty);
    const isNight = this.scenes.isNight() || zone.id === "ridge";
    // Lake ambient distance & stereo pan based on proximity to Idukki Lake center (55, 70)
    let distFactor = 1;
    let pan = 0;
    if (map.id === "overworld") {
      const dx = 55 - this.player.tx;
      const dy = 70 - this.player.ty;
      const d = Math.hypot(dx, dy);
      if (zone.id === "lake") {
        distFactor = Math.max(0.4, 1 - d / 40);
        pan = Math.max(-0.7, Math.min(0.7, dx / 25));
      }
    }
    this.audio.setZoneAudio(zone.music, zone.ambience, isNight, distFactor, pan);
  }

  fixedUpdate(dt) {
    this.animTime += dt;
    this.input.pollGamepad();

    // Update character creation rotating preview if open
    this.ui.renderCharPreview(dt);

    if (!this.started) {
      this.input.endFrame();
      return;
    }

    // If modal is open, game world pauses (allow touch/gamepad B or Menu to close)
    if (this.ui.activeModal) {
      if (this.input.consume("back") || this.input.consume("menu")) {
        this.ui.closeModal();
      }
      this.input.endFrame();
      return;
    }

    // Clear any stray Escape/menu key that closed a modal before fixedUpdate ran
    if (!this.ui.activeModal && this.ui.justClosedModal) {
      this.ui.justClosedModal = false;
      this.input.consume("menu");
      this.input.consume("back");
    }

    // If classic view is open, pause world
    if (!document.getElementById("classic-view")?.classList.contains("hidden")) {
      this.input.endFrame();
      return;
    }

    // If dialogue is active, route input to dialogue
    if (this.ui.dialogue.active) {
      this.ui.updateDialogue(dt, this.input);
      this.input.endFrame();
      return;
    }

    // Start menu toggle
    if (this.input.consume("menu")) {
      this.audio.playMenuSelect();
      this.ui.openModal("menu");
      this.input.endFrame();
      return;
    }

    // Bike toggle
    if (this.input.consume("bike")) {
      this.toggleBike();
    }

    // B button: Surface if underwater, or Bell if on bicycle!
    if (this.input.consume("back")) {
      if (this.scenes.currentId === "underwater") {
        this.surfaceFromUnderwater();
      } else if (this.player.onBike) {
        this.audio.playBikeBell();
      }
    }

    const map = this.scenes.map;
    const activeNpcs = this.npcs.filter((n) => n.mapId === map.id);

    // Player movement
    this.player.update(dt, map, activeNpcs, this.input, this.audio, {
      onStepTile: (tx, ty) => this.onStepTile(tx, ty),
      onFirstSwim: () => this.grantAchievement("first_swim", "First Lake Swim!"),
      onAutoDismount: (msg) => msg && this.ui.showToast(msg),
      onBump: (_nx, _ny, tile) => {
        if (!this.settings.reducedMotion) {
          this.scenes.triggerShake(tile === 20 || tile === 21 ? 2.6 : 1.5, 0.14);
        }
      }
    });

    // NPCs & World Life
    for (const n of activeNpcs) {
      n.update(dt, map, this.player, activeNpcs);
    }
    this.worldLife.update(
      dt,
      this.player,
      this.scenes.isNight(),
      this.settings.isRaining,
      this.settings.reducedMotion
    );

    // Scene & Camera update
    this.scenes.update(dt, this.player, this.viewW, this.viewH, this.settings.reducedMotion);

    // Interact check
    const nearby = this.getNearbyTarget();
    if (this.input.consume("interact") && nearby) {
      this.handleInteract(nearby);
    }

    // Update HUD & Zone Audio
    const zone = map.getZoneAt(this.player.tx, this.player.ty);
    this.ui.updateHUD(this.player, zone, {
      ...this.state,
      sceneId: this.scenes.currentId
    });
    this.updateAudioEnvironment();

    this.input.endFrame();
  }

  loop(now) {
    const frameDt = Math.min(0.05, Math.max(0, (now - this.lastFrame) / 1000));
    this.lastFrame = now;

    const FIXED_DT = 1 / 60;
    this.accumulator += frameDt;
    while (this.accumulator >= FIXED_DT) {
      this.fixedUpdate(FIXED_DT);
      this.accumulator -= FIXED_DT;
    }

    if (this.started) {
      const nearby = !this.ui.dialogue.active && !this.ui.activeModal ? this.getNearbyTarget() : null;
      this.scenes.render(this.ctx, this.viewW, this.viewH, this.player, this.npcs, nearby, {
        showNameTag: this.settings.showNameTag,
        reducedMotion: this.settings.reducedMotion,
        animTime: this.animTime
      });
    }

    if (this.running) {
      requestAnimationFrame((t) => this.loop(t));
    }
  }
}

const app = new GameApp();
app.boot();
