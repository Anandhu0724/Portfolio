// UI Manager: Title Screen, Character Creation, GBA Dialogue Box (typewriter + choices),
// HUD + DevNav + Minimap + Toasts, All Modals (focus-trapped, Esc/B closeable), and Classic View.

import {
  BADGES,
  COLLECTIBLES,
  CONTACT,
  FALLBACK_GITHUB_REPOS,
  FRIENDS,
  HACKATHON_LOGS,
  HIDDEN_TREASURES,
  PROFILE,
  PROJECTS,
  TECH_STACK,
  TIMELINE_CAPSULE,
  getWhatsAppUrl
} from "./data/portfolio.js";
import { ZONES } from "./map.js";

function escHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export class UIManager {
  constructor(audio, assets) {
    this.audio = audio;
    this.assets = assets;
    this.activeModal = null;
    this.lastFocus = null;
    this.cachedGithubRepos = null;

    // Dialogue state
    this.dialogue = {
      active: false,
      speaker: "",
      lines: [],
      lineIdx: 0,
      charIdx: 0,
      timer: 0,
      finishedLine: false,
      choices: null,
      choiceIdx: 0,
      voice: { blipPitch: 460, ttsPitch: 1.0, ttsRate: 1.05 },
      onComplete: null,
      onChoice: null,
      blipCounter: 0
    };

    this.textSpeed = "normal"; // slow | normal | fast
    this.previewDirIdx = 0;
    this.previewTimer = 0;
    this.previewAppearance = null;
    this.lastZoneId = null;
    this.bannerTimer = 0;
  }

  init(callbacks) {
    this.cb = callbacks;
    this.bindGlobalModalKeys();
    this.bindDevNav();
    this.bindCharacterCreator();
    this.bindClassicView();
  }

  bindGlobalModalKeys() {
    window.addEventListener("keydown", (e) => {
      if (!this.activeModal) return;
      if (e.key === "Escape" || e.code === "KeyB") {
        // Don't hijack typing B inside an input field
        const tag = (e.target && e.target.tagName) || "";
        if (e.code === "KeyB" && (tag === "INPUT" || tag === "TEXTAREA")) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        this.closeModal();
      } else if (e.key === "Tab") {
        this.trapFocus(e);
      }
    });
  }

  trapFocus(e) {
    const box = document.getElementById("modal-card");
    if (!box) return;
    const focusables = [...box.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter(
      (el) => !el.disabled && el.offsetParent !== null
    );
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  bindDevNav() {
    document.querySelectorAll("[data-nav-modal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.audio.unlock();
        this.audio.playMenuSelect();
        this.openModal(btn.dataset.navModal);
      });
    });

    document.getElementById("btn-classic-view")?.addEventListener("click", () => {
      this.audio.unlock();
      this.audio.playMenuSelect();
      this.openClassicView();
    });

    document.getElementById("btn-mute")?.addEventListener("click", () => {
      this.audio.unlock();
      this.cb.onToggleMute?.();
    });

    document.getElementById("btn-controls-toggle")?.addEventListener("click", () => {
      this.audio.unlock();
      this.audio.playMenuSelect();
      this.cb.onToggleControls?.();
    });

    document.getElementById("btn-bike-hud")?.addEventListener("click", () => {
      this.audio.unlock();
      this.cb.onToggleBike?.();
    });

    document.getElementById("btn-menu-hud")?.addEventListener("click", () => {
      this.audio.unlock();
      this.audio.playMenuSelect();
      this.openModal("menu");
    });

    document.getElementById("modal-close")?.addEventListener("click", () => {
      this.closeModal();
    });
    document.getElementById("modal-backdrop")?.addEventListener("click", (e) => {
      if (e.target.id === "modal-backdrop") this.closeModal();
    });
    document.getElementById("dialogue-box")?.addEventListener("click", (e) => {
      if (e.target.closest(".dialogue-choice-btn")) return;
      if (this.dialogue.active) this.advanceDialogue();
    });
  }

  // ---- Title & Character Creation ----
  showTitleScreen(hasSave) {
    document.getElementById("title-screen")?.classList.remove("hidden");
    document.getElementById("char-create-screen")?.classList.add("hidden");
    const contBtn = document.getElementById("btn-continue-game");
    if (contBtn) contBtn.hidden = !hasSave;
  }

  bindCharacterCreator() {
    const newBtn = document.getElementById("btn-new-game");
    const contBtn = document.getElementById("btn-continue-game");
    const titleClassic = document.getElementById("btn-title-classic");
    const startBtn = document.getElementById("btn-start-adventure");
    const backBtn = document.getElementById("btn-back-title");
    const nameInput = document.getElementById("cc-name");

    this.previewAppearance = {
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

    newBtn?.addEventListener("click", () => {
      this.audio.unlock();
      this.audio.playMenuSelect();
      document.getElementById("title-screen")?.classList.add("hidden");
      document.getElementById("char-create-screen")?.classList.remove("hidden");
      this.renderCharPreview();
    });

    contBtn?.addEventListener("click", () => {
      this.audio.unlock();
      this.audio.playMenuSelect();
      document.getElementById("title-screen")?.classList.add("hidden");
      this.cb.onContinueGame?.();
    });

    titleClassic?.addEventListener("click", () => {
      this.audio.unlock();
      this.audio.playMenuSelect();
      this.openClassicView();
    });

    backBtn?.addEventListener("click", () => {
      this.audio.playMenuBack();
      document.getElementById("char-create-screen")?.classList.add("hidden");
      document.getElementById("title-screen")?.classList.remove("hidden");
    });

    document.querySelectorAll("[data-cc-gender]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.audio.playMenuMove();
        const g = btn.dataset.ccGender;
        this.previewAppearance.gender = g;
        this.previewAppearance.topColor = g === "girl" ? "#ec4899" : "#2563eb";
        this.previewAppearance.capColor = g === "girl" ? "#f59e0b" : "#e11d48";
        document.querySelectorAll("[data-cc-gender]").forEach((b) =>
          b.classList.toggle("is-selected", b === btn)
        );
        this.renderCharPreview();
      });
    });

    document.querySelectorAll("[data-cc-hair]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.audio.playMenuMove();
        this.previewAppearance.hairColor = btn.dataset.ccHair;
        document.querySelectorAll("[data-cc-hair]").forEach((b) =>
          b.classList.toggle("is-selected", b === btn)
        );
        this.renderCharPreview();
      });
    });

    document.querySelectorAll("[data-cc-outfit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.audio.playMenuMove();
        this.previewAppearance.topColor = btn.dataset.ccOutfit;
        document.querySelectorAll("[data-cc-outfit]").forEach((b) =>
          b.classList.toggle("is-selected", b === btn)
        );
        this.renderCharPreview();
      });
    });

    startBtn?.addEventListener("click", () => {
      this.audio.unlock();
      this.audio.playMenuSelect();
      const rawName = (nameInput?.value || "").trim().slice(0, 12);
      const finalName = rawName || "Traveler";
      document.getElementById("char-create-screen")?.classList.add("hidden");
      this.cb.onStartNewGame?.(finalName, { ...this.previewAppearance });
    });
  }

  renderCharPreview(dt = 0) {
    const canvas = document.getElementById("cc-preview-canvas");
    if (!canvas || canvas.closest(".hidden")) return;
    this.previewTimer += dt;
    if (this.previewTimer >= 0.7) {
      this.previewTimer = 0;
      this.previewDirIdx = (this.previewDirIdx + 1) % 4;
    }
    const dirs = ["down", "left", "up", "right"];
    const dir = dirs[this.previewDirIdx];
    const sheet = this.assets.buildCharacterSheet(this.previewAppearance);
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(sheet.idle[dir], 12, 8, 40, 48);
  }

  // ---- HUD & Minimap ----
  updateHUD(player, zone, state) {
    const nameEl = document.getElementById("hud-player-name");
    const zoneEl = document.getElementById("hud-zone-name");
    const portraitCanvas = document.getElementById("hud-portrait");
    const muteBtn = document.getElementById("btn-mute");
    const bikeBtn = document.getElementById("btn-bike-hud");

    if (nameEl) nameEl.textContent = player.name;
    if (zoneEl && zone) zoneEl.textContent = zone.name;
    if (portraitCanvas && player.sheet?.portrait) {
      const ctx = portraitCanvas.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, 32, 32);
      ctx.drawImage(player.sheet.portrait, 0, 0);
    }
    if (muteBtn) {
      muteBtn.textContent = this.audio.muted ? "🔇 Muted" : "🔊 Audio";
      muteBtn.setAttribute("aria-pressed", String(this.audio.muted));
    }
    if (bikeBtn) {
      bikeBtn.hidden = !player.hasBike;
      bikeBtn.classList.toggle("is-active", player.onBike);
      bikeBtn.textContent = player.onBike ? "🚲 On Bike" : "🚲 Bike";
    }

    // Zone Entry Banner + tab title update
    if (zone && zone.id !== this.lastZoneId) {
      this.lastZoneId = zone.id;
      document.title = `${zone.name} · Anandhu's World`;
      this.showZoneBanner(zone.name, zone.subtitle);
    }

    this.renderMinimap(player, state);
  }

  showZoneBanner(title, subtitle) {
    const banner = document.getElementById("zone-banner");
    if (!banner) return;
    banner.innerHTML = `<strong>${escHtml(title)}</strong><span>${escHtml(subtitle || "")}</span>`;
    banner.classList.add("is-visible");
    clearTimeout(this.bannerTimer);
    this.bannerTimer = setTimeout(() => banner.classList.remove("is-visible"), 2800);
  }

  showToast(text) {
    const host = document.getElementById("toast-stack");
    if (!host) return;
    const el = document.createElement("div");
    el.className = "rpg-toast";
    el.textContent = text;
    host.appendChild(el);
    setTimeout(() => el.classList.add("is-fading"), 2700);
    setTimeout(() => el.remove(), 3200);
  }

  renderMinimap(player, state) {
    const canvas = document.getElementById("minimap-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, w, h);

    if (state.sceneId === "house") {
      ctx.fillStyle = "#b45309";
      ctx.fillRect(10, 10, w - 20, h - 20);
      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 9px monospace";
      ctx.textAlign = "center";
      ctx.fillText("HOUSE", w / 2, h / 2 + 3);
      return;
    }
    if (state.sceneId === "underwater") {
      ctx.fillStyle = "#0284c7";
      ctx.fillRect(4, 4, w - 8, h - 8);
      const px = Math.floor((player.tx / 44) * w);
      const py = Math.floor((player.ty / 32) * h);
      ctx.fillStyle = "#fde047";
      ctx.fillRect(px - 2, py - 2, 4, 4);
      return;
    }

    const sx = w / 120;
    const sy = h / 90;
    for (const z of ZONES) {
      const visited = state.visitedZones.includes(z.id);
      ctx.fillStyle = visited ? z.color : "#334155";
      ctx.globalAlpha = visited ? 0.8 : 0.45;
      ctx.fillRect(z.x1 * sx, z.y1 * sy, (z.x2 - z.x1) * sx, (z.y2 - z.y1) * sy);
    }
    ctx.globalAlpha = 1;

    // Player pulsing dot
    const px = Math.floor(player.tx * sx);
    const py = Math.floor(player.ty * sy);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(px - 2, py - 2, 5, 5);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(px - 1, py - 1, 3, 3);
  }

  // ---- Dialogue Box ----
  startDialogue({ speaker, lines, choices = null, voice = null, playerName = "Traveler", onComplete = null, onChoice = null }) {
    const formatted = lines.map((l) =>
      l.replace(/\{player\}|\[name\]/gi, playerName)
    );
    this.dialogue = {
      active: true,
      speaker: speaker || "",
      lines: formatted,
      lineIdx: 0,
      charIdx: 0,
      timer: 0,
      finishedLine: false,
      choices,
      choiceIdx: 0,
      voice: voice || { blipPitch: 460, ttsPitch: 1.0, ttsRate: 1.05 },
      onComplete,
      onChoice,
      blipCounter: 0
    };

    const box = document.getElementById("dialogue-box");
    const spk = document.getElementById("dialogue-speaker");
    const txt = document.getElementById("dialogue-text");
    const choiceEl = document.getElementById("dialogue-choices");
    const arrow = document.getElementById("dialogue-arrow");

    if (spk) spk.textContent = speaker || "System";
    if (txt) txt.textContent = "";
    if (choiceEl) {
      choiceEl.innerHTML = "";
      choiceEl.hidden = true;
    }
    if (arrow) arrow.hidden = true;
    box?.classList.remove("hidden");

    this.audio.speakLine(formatted[0], this.dialogue.voice);
  }

  updateDialogue(dt, input) {
    if (!this.dialogue.active) return false;
    const d = this.dialogue;
    const curLine = d.lines[d.lineIdx] || "";
    const cps = this.textSpeed === "fast" ? 95 : this.textSpeed === "slow" ? 28 : 52;

    if (!d.finishedLine) {
      d.timer += dt * cps;
      while (d.timer >= 1 && d.charIdx < curLine.length) {
        d.timer -= 1;
        d.charIdx++;
        d.blipCounter++;
        if (d.blipCounter % 3 === 0) {
          this.audio.playVoiceBlip(d.voice.blipPitch || 460);
        }
      }
      const txtEl = document.getElementById("dialogue-text");
      if (txtEl) txtEl.textContent = curLine.slice(0, d.charIdx);

      if (d.charIdx >= curLine.length) {
        d.finishedLine = true;
        this.onLineFinished();
      }
    }

    // Handle choice navigation if choices visible on last line
    const showingChoices =
      d.finishedLine && d.lineIdx === d.lines.length - 1 && Array.isArray(d.choices) && d.choices.length > 0;

    if (showingChoices) {
      if (input.consume("up") || input.consume("left")) {
        d.choiceIdx = (d.choiceIdx - 1 + d.choices.length) % d.choices.length;
        this.audio.playMenuMove();
        this.highlightChoice();
      } else if (input.consume("down") || input.consume("right")) {
        d.choiceIdx = (d.choiceIdx + 1) % d.choices.length;
        this.audio.playMenuMove();
        this.highlightChoice();
      }
    }

    if (input.consume("interact")) {
      this.advanceDialogue();
    } else if (input.consume("back") || input.consume("menu")) {
      if (!d.finishedLine) {
        d.charIdx = curLine.length;
        d.finishedLine = true;
        const txtEl = document.getElementById("dialogue-text");
        if (txtEl) txtEl.textContent = curLine;
        this.onLineFinished();
      } else {
        this.closeDialogue();
      }
    }

    return true;
  }

  onLineFinished() {
    const d = this.dialogue;
    const isLast = d.lineIdx === d.lines.length - 1;
    const choiceEl = document.getElementById("dialogue-choices");
    const arrow = document.getElementById("dialogue-arrow");

    if (isLast && Array.isArray(d.choices) && d.choices.length > 0 && choiceEl) {
      choiceEl.hidden = false;
      choiceEl.innerHTML = d.choices
        .map(
          (c, i) =>
            `<button type="button" class="dialogue-choice-btn ${i === d.choiceIdx ? "is-selected" : ""}" data-choice-idx="${i}">${escHtml(c.label)}</button>`
        )
        .join("");
      choiceEl.querySelectorAll("[data-choice-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          d.choiceIdx = Number(btn.dataset.choiceIdx);
          this.selectDialogueChoice();
        });
      });
      if (arrow) arrow.hidden = true;
    } else if (arrow) {
      arrow.hidden = false;
    }
  }

  highlightChoice() {
    document.querySelectorAll("#dialogue-choices .dialogue-choice-btn").forEach((btn, i) => {
      btn.classList.toggle("is-selected", i === this.dialogue.choiceIdx);
    });
  }

  advanceDialogue() {
    const d = this.dialogue;
    if (!d.active) return;
    const curLine = d.lines[d.lineIdx] || "";
    if (!d.finishedLine) {
      d.charIdx = curLine.length;
      d.finishedLine = true;
      const txtEl = document.getElementById("dialogue-text");
      if (txtEl) txtEl.textContent = curLine;
      this.onLineFinished();
      return;
    }

    if (d.lineIdx === d.lines.length - 1 && Array.isArray(d.choices) && d.choices.length > 0) {
      this.selectDialogueChoice();
      return;
    }

    if (d.lineIdx < d.lines.length - 1) {
      d.lineIdx++;
      d.charIdx = 0;
      d.timer = 0;
      d.finishedLine = false;
      this.audio.playMenuSelect();
      document.getElementById("dialogue-arrow")?.setAttribute("hidden", "");
      const arrow = document.getElementById("dialogue-arrow");
      if (arrow) arrow.hidden = true;
      this.audio.speakLine(d.lines[d.lineIdx], d.voice);
    } else {
      const cb = d.onComplete;
      this.closeDialogue();
      cb?.();
    }
  }

  selectDialogueChoice() {
    const d = this.dialogue;
    const picked = d.choices[d.choiceIdx];
    const onChoice = d.onChoice;
    this.audio.playMenuSelect();
    this.closeDialogue();
    onChoice?.(picked);
  }

  closeDialogue() {
    this.dialogue.active = false;
    this.audio.cancelSpeech();
    document.getElementById("dialogue-box")?.classList.add("hidden");
  }

  // ---- Modals ----
  openModal(type, extra = null) {
    this.lastFocus = document.activeElement;
    this.activeModal = type;
    this.audio.playPageTurn();

    const backdrop = document.getElementById("modal-backdrop");
    const title = document.getElementById("modal-title");
    const body = document.getElementById("modal-body");
    if (!backdrop || !title || !body) return;

    backdrop.classList.remove("hidden");

    switch (type) {
      case "about":
        title.textContent = "About Anandhu Krishnan";
        body.innerHTML = this.renderAboutModal();
        break;
      case "techstack":
        title.textContent = "Tech Stack Inventory";
        body.innerHTML = this.renderTechStackModal();
        break;
      case "projects":
        title.textContent = "Tech Lab · Projects Showcase";
        body.innerHTML = this.renderProjectsModal();
        break;
      case "github":
        title.textContent = "Dev Center · Live GitHub & Web Apps";
        body.innerHTML = `<p class="modal-lede">Connecting to GitHub API for <strong>@${escHtml(CONTACT.githubHandle)}</strong>...</p>`;
        this.loadAndRenderGitHub(body);
        break;
      case "badges":
        title.textContent = "Leadership Arena · Hall of Fame";
        body.innerHTML = this.renderBadgesModal();
        break;
      case "hackathon":
        title.textContent = "Hackathon Ridge · CTF Terminal";
        body.innerHTML = this.renderHackathonModal();
        break;
      case "friends":
        title.textContent = "Friends' Village · Thank-You Town";
        body.innerHTML = this.renderFriendsModal();
        break;
      case "contact":
        title.textContent = "Trainer Card & Contact";
        body.innerHTML = this.renderContactModal();
        this.bindContactModalEvents(body);
        break;
      case "wardrobe":
        title.textContent = "House Wardrobe · Customize Trainer";
        body.innerHTML = this.renderWardrobeModal();
        this.bindWardrobeModalEvents(body);
        break;
      case "map":
        title.textContent = "World Map & Fast Travel";
        body.innerHTML = this.renderFastTravelModal();
        body.querySelectorAll("[data-teleport-zone]").forEach((btn) => {
          btn.addEventListener("click", () => {
            this.audio.playMenuSelect();
            const zid = btn.dataset.teleportZone;
            this.closeModal();
            this.cb.onFastTravel?.(zid);
          });
        });
        break;
      case "stats":
        title.textContent = "Explorer Progress Tracker";
        body.innerHTML = this.renderStatsModal();
        break;
      case "treasure":
        title.textContent = "Sunken Treasure Chest · Hidden Facts";
        body.innerHTML = this.renderTreasureModal();
        break;
      case "capsule":
        title.textContent = "Sunken Time Capsule · Journey Timeline";
        body.innerHTML = this.renderCapsuleModal();
        break;
      case "settings":
        title.textContent = "Game, Audio & Accessibility Settings";
        body.innerHTML = this.renderSettingsModal();
        this.bindSettingsModalEvents(body);
        break;
      case "credits":
        title.textContent = "Credits";
        body.innerHTML = this.renderCreditsModal();
        break;
      case "menu":
      default:
        title.textContent = "Trainer Menu";
        body.innerHTML = this.renderStartMenuModal();
        this.bindStartMenuEvents(body);
        break;
    }

    document.getElementById("modal-close")?.focus();
  }

  closeModal() {
    if (!this.activeModal) return;
    this.activeModal = null;
    this.audio.playMenuBack();
    document.getElementById("modal-backdrop")?.classList.add("hidden");
    if (this.lastFocus && typeof this.lastFocus.focus === "function") {
      this.lastFocus.focus();
    }
  }

  renderAboutModal() {
    return `
      <div class="modal-section">
        <p class="pill-tag">${escHtml(PROFILE.headline)}</p>
        <p class="modal-lede">${escHtml(PROFILE.bio)}</p>
        <p class="meta-line"><strong>College:</strong> ${escHtml(PROFILE.college)}</p>
        <p class="meta-line"><strong>University:</strong> ${escHtml(PROFILE.university)}</p>
        <p class="meta-line"><strong>Location:</strong> ${escHtml(PROFILE.location)} (${escHtml(PROFILE.coordinates)})</p>
        <p class="meta-line"><strong>Status:</strong> ${escHtml(PROFILE.availability)}</p>
      </div>
      <div class="modal-section">
        <h3>Story & Journey</h3>
        ${PROFILE.story.map((p) => `<p>${escHtml(p)}</p>`).join("")}
      </div>
      <div class="modal-section">
        <h3>Interests & Side Quests</h3>
        <div class="chip-grid">${PROFILE.hobbies.map((h) => `<span class="chip">${escHtml(h)}</span>`).join("")}</div>
      </div>
    `;
  }

  renderTechStackModal() {
    return `
      <p class="modal-lede">Anandhu's equipped tools and engineering inventory items:</p>
      <div class="card-grid">
        ${TECH_STACK.map(
          (item) => `
          <div class="rpg-card">
            <div class="card-top">
              <span class="pill-tag">${escHtml(item.category)}</span>
              <span class="badge-mini">${escHtml(item.level)}</span>
            </div>
            <h4>${escHtml(item.name)}</h4>
            <p>${escHtml(item.fact)}</p>
          </div>
        `
        ).join("")}
      </div>
    `;
  }

  renderProjectsModal() {
    return `
      <p class="modal-lede">Featured builds from Tech Lab, NSS Unit 180, YIP, and NASA Space Apps:</p>
      <div class="card-grid">
        ${PROJECTS.map(
          (p) => `
          <article class="rpg-card">
            <div class="card-top">
              <span class="pill-tag">${escHtml(p.category)}</span>
              <span class="badge-mini">${escHtml(p.year)}</span>
            </div>
            <h4>${escHtml(p.name)}</h4>
            <p class="card-sub">${escHtml(p.tagline)}</p>
            <p>${escHtml(p.description)}</p>
            <div class="chip-grid">${p.stack.map((s) => `<span class="chip">${escHtml(s)}</span>`).join("")}</div>
            <div class="card-actions">
              <a class="rpg-btn rpg-btn-sm" href="${escHtml(p.liveUrl)}" target="_blank" rel="noopener noreferrer">${p.isPlaceholderLinks ? "Live (Placeholder)" : "Live App ↗"}</a>
              <a class="rpg-btn rpg-btn-sm rpg-btn-alt" href="${escHtml(p.repoUrl)}" target="_blank" rel="noopener noreferrer">${p.isPlaceholderLinks ? "Repo (Placeholder)" : "Source ↗"}</a>
            </div>
          </article>
        `
        ).join("")}
      </div>
    `;
  }

  async loadAndRenderGitHub(container) {
    let repos = this.cachedGithubRepos;
    let sourceLabel = "Live from GitHub API";

    if (!repos) {
      try {
        const res = await fetch(
          `https://api.github.com/users/${CONTACT.githubHandle}/repos?sort=updated&per_page=18`
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        repos = data.filter((r) => !r.fork).slice(0, 12);
        this.cachedGithubRepos = repos;
      } catch {
        repos = FALLBACK_GITHUB_REPOS;
        sourceLabel = "Offline / Fallback Snapshot";
      }
    }

    if (this.activeModal !== "github") return;
    container.innerHTML = `
      <div class="modal-bar">
        <span class="pill-tag">${escHtml(sourceLabel)}</span>
        <a class="rpg-btn rpg-btn-sm" href="${escHtml(CONTACT.github)}" target="_blank" rel="noopener noreferrer">View GitHub Profile ↗</a>
      </div>
      <div class="card-grid">
        ${repos
          .map(
            (r) => `
          <article class="rpg-card">
            <div class="card-top">
              <span class="pill-tag">${escHtml(r.language || "Web")}</span>
              <span class="badge-mini">★ ${r.stargazers_count ?? 0}</span>
            </div>
            <h4>${escHtml(r.name)}</h4>
            <p>${escHtml(r.description || "Repository by Anandhu Krishnan.")}</p>
            <div class="card-actions">
              ${r.homepage ? `<a class="rpg-btn rpg-btn-sm" href="${escHtml(r.homepage)}" target="_blank" rel="noopener noreferrer">Web App ↗</a>` : ""}
              <a class="rpg-btn rpg-btn-sm rpg-btn-alt" href="${escHtml(r.html_url)}" target="_blank" rel="noopener noreferrer">Code ↗</a>
            </div>
          </article>
        `
          )
          .join("")}
      </div>
    `;
  }

  renderBadgesModal() {
    return `
      <p class="modal-lede">Gym-style leadership badges earned across open-source, community service, innovation, and hackathons:</p>
      <div class="card-grid">
        ${BADGES.map(
          (b) => `
          <div class="rpg-card badge-card" style="border-color:${escHtml(b.color)}">
            <div class="badge-emblem" style="background:${escHtml(b.color)}">${b.icon === "penguin" ? "🐧" : b.icon === "heart" ? "♥" : b.icon === "bulb" ? "★" : "⚡"}</div>
            <h4>${escHtml(b.name)}</h4>
            <p class="card-sub">${escHtml(b.subtitle)}</p>
            <p><strong>${escHtml(b.role)}</strong></p>
            <ul class="rpg-list">${b.details.map((d) => `<li>${escHtml(d)}</li>`).join("")}</ul>
          </div>
        `
        ).join("")}
      </div>
    `;
  }

  renderHackathonModal() {
    return `
      <div class="ctf-terminal">
        <p class="ctf-prompt">root@hackathon-ridge:~# cat achievements.log</p>
        ${HACKATHON_LOGS.map(
          (h) => `
          <div class="ctf-entry">
            <div class="ctf-head"><span>[${escHtml(h.code)}]</span> <strong>${escHtml(h.title)}</strong></div>
            <div class="ctf-role">${escHtml(h.role)}</div>
            <p>${escHtml(h.summary)}</p>
          </div>
        `
        ).join("")}
      </div>
    `;
  }

  renderFriendsModal() {
    return `
      <p class="modal-lede">Friends' Village honors the friends, teammates, and mentors who helped along the journey (edit placeholders in <code>src/data/portfolio.js</code>):</p>
      <div class="card-grid">
        ${FRIENDS.map(
          (f, i) => `
          <div class="rpg-card">
            <div class="card-top">
              <span class="pill-tag">${escHtml(f.houseLabel || `House #${i + 1}`)}</span>
              <span class="badge-mini">${escHtml(f.role)}</span>
            </div>
            <h4>${escHtml(f.name)}</h4>
            <p>${escHtml(f.howTheyHelped)}</p>
          </div>
        `
        ).join("")}
      </div>
    `;
  }

  renderContactModal() {
    const state = this.cb.getState?.() || {};
    const player = this.cb.getPlayer?.();
    const pct = this.cb.getExplorerPercent?.() || 0;
    const waHref = getWhatsAppUrl();
    return `
      <div class="trainer-card">
        <div class="trainer-card-head">
          <canvas id="tc-portrait" width="64" height="64"></canvas>
          <div>
            <h4>Trainer: ${escHtml(player?.name || "Traveler")}</h4>
            <p>World Creator: <strong>${escHtml(PROFILE.name)}</strong> (${escHtml(PROFILE.alias)})</p>
            <p>Explorer Progress: <strong>${pct}%</strong> · Zones: ${state.visitedZones?.length || 0}/${ZONES.length} · Orbs: ${state.collectedIds?.length || 0}/${COLLECTIBLES.length}</p>
          </div>
        </div>
        <div class="contact-cta-row">
          <a class="rpg-btn btn-whatsapp" href="${escHtml(waHref)}" target="_blank" rel="noopener noreferrer">💬 Let's Talk (WhatsApp) ↗</a>
          <a class="rpg-btn" href="mailto:${escHtml(CONTACT.email)}?subject=${encodeURIComponent("Hello Anandhu — From Your RPG Portfolio")}">✉ Send Email</a>
          <button type="button" class="rpg-btn rpg-btn-alt" id="btn-copy-email">📋 Copy Email</button>
          <a class="rpg-btn rpg-btn-alt" href="${escHtml(CONTACT.resumeUrl)}" id="btn-resume-dl">📄 Resume PDF</a>
        </div>
        <p class="meta-line" id="copy-email-status" aria-live="polite">Email: <code>${escHtml(CONTACT.email)}</code></p>
        <div class="card-actions">
          <a class="rpg-btn rpg-btn-sm" href="${escHtml(CONTACT.github)}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
          <a class="rpg-btn rpg-btn-sm" href="${escHtml(CONTACT.linkedin)}" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
          <a class="rpg-btn rpg-btn-sm" href="${escHtml(CONTACT.medium)}" target="_blank" rel="noopener noreferrer">Medium ↗</a>
          <a class="rpg-btn rpg-btn-sm" href="${escHtml(CONTACT.behance)}" target="_blank" rel="noopener noreferrer">Behance ↗</a>
        </div>
      </div>
    `;
  }

  bindContactModalEvents(body) {
    const tcCanvas = body.querySelector("#tc-portrait");
    const player = this.cb.getPlayer?.();
    if (tcCanvas && player?.sheet?.portrait) {
      const ctx = tcCanvas.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(player.sheet.portrait, 0, 0, 64, 64);
    }

    body.querySelector("#btn-copy-email")?.addEventListener("click", async () => {
      const status = body.querySelector("#copy-email-status");
      try {
        await navigator.clipboard.writeText(CONTACT.email);
        if (status) status.innerHTML = `<strong>Copied!</strong> (${escHtml(CONTACT.email)})`;
      } catch {
        if (status) status.innerHTML = `Copy manually: <code>${escHtml(CONTACT.email)}</code>`;
      }
      this.audio.playMenuSelect();
    });

    body.querySelector("#btn-resume-dl")?.addEventListener("click", (e) => {
      if (CONTACT.resumeUrl.startsWith("#")) {
        e.preventDefault();
        this.showToast("Resume PDF is a placeholder — attach file in portfolio.js!");
      }
    });
  }

  renderWardrobeModal() {
    const app = this.cb.getPlayer?.()?.appearance || {};
    const hairSwatches = ["#1f2937", "#7c2d12", "#d97706", "#312e81", "#be123c", "#0f766e"];
    const outfitSwatches = ["#2563eb", "#ec4899", "#dc2626", "#16a34a", "#7c3aed", "#d97706", "#0f172a"];
    const shoeSwatches = ["#dc2626", "#f8fafc", "#0f172a", "#facc15", "#38bdf8"];
    const styles = ["hoodie", "jersey", "kurta", "jacket"];

    return `
      <div class="wardrobe-layout">
        <div class="wardrobe-preview">
          <canvas id="wardrobe-preview-canvas" width="80" height="96"></canvas>
          <button type="button" class="rpg-btn rpg-btn-sm" id="btn-wardrobe-turn">↻ Rotate</button>
        </div>
        <div class="wardrobe-controls">
          <div class="w-group">
            <label>Outfit Style</label>
            <div class="chip-grid">
              ${styles.map((s) => `<button type="button" class="rpg-btn rpg-btn-sm ${app.topStyle === s ? "is-selected" : ""}" data-w-style="${s}">${s.toUpperCase()}</button>`).join("")}
            </div>
          </div>
          <div class="w-group">
            <label>Hair Color</label>
            <div class="swatch-row">
              ${hairSwatches.map((c) => `<button type="button" class="swatch-btn ${app.hairColor === c ? "is-selected" : ""}" data-w-hair="${c}" style="background:${c}" aria-label="Hair ${c}"></button>`).join("")}
            </div>
          </div>
          <div class="w-group">
            <label>Outfit Color</label>
            <div class="swatch-row">
              ${outfitSwatches.map((c) => `<button type="button" class="swatch-btn ${app.topColor === c ? "is-selected" : ""}" data-w-top="${c}" style="background:${c}" aria-label="Outfit ${c}"></button>`).join("")}
            </div>
          </div>
          <div class="w-group">
            <label>Shoes Color</label>
            <div class="swatch-row">
              ${shoeSwatches.map((c) => `<button type="button" class="swatch-btn ${app.shoesColor === c ? "is-selected" : ""}" data-w-shoes="${c}" style="background:${c}" aria-label="Shoes ${c}"></button>`).join("")}
            </div>
          </div>
          <div class="w-group">
            <label>Cap</label>
            <button type="button" class="rpg-btn rpg-btn-sm" id="btn-w-cap">${app.hasCap ? "Cap: ON" : "Cap: OFF"}</button>
          </div>
        </div>
      </div>
    `;
  }

  bindWardrobeModalEvents(body) {
    let dirIdx = 0;
    const dirs = ["down", "left", "up", "right"];
    const draw = () => {
      const p = this.cb.getPlayer?.();
      const canvas = body.querySelector("#wardrobe-preview-canvas");
      if (!p || !canvas) return;
      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(p.sheet.idle[dirs[dirIdx]], 10, 10, 60, 72);
    };
    draw();

    const updateApp = (patch) => {
      this.audio.playWardrobe();
      this.cb.onUpdateAppearance?.(patch);
      draw();
    };

    body.querySelector("#btn-wardrobe-turn")?.addEventListener("click", () => {
      dirIdx = (dirIdx + 1) % 4;
      this.audio.playMenuMove();
      draw();
    });

    body.querySelectorAll("[data-w-style]").forEach((btn) => {
      btn.addEventListener("click", () => {
        body.querySelectorAll("[data-w-style]").forEach((b) => b.classList.remove("is-selected"));
        btn.classList.add("is-selected");
        updateApp({ topStyle: btn.dataset.wStyle });
      });
    });

    body.querySelectorAll("[data-w-hair]").forEach((btn) => {
      btn.addEventListener("click", () => {
        body.querySelectorAll("[data-w-hair]").forEach((b) => b.classList.remove("is-selected"));
        btn.classList.add("is-selected");
        updateApp({ hairColor: btn.dataset.wHair });
      });
    });

    body.querySelectorAll("[data-w-top]").forEach((btn) => {
      btn.addEventListener("click", () => {
        body.querySelectorAll("[data-w-top]").forEach((b) => b.classList.remove("is-selected"));
        btn.classList.add("is-selected");
        updateApp({ topColor: btn.dataset.wTop });
      });
    });

    body.querySelectorAll("[data-w-shoes]").forEach((btn) => {
      btn.addEventListener("click", () => {
        body.querySelectorAll("[data-w-shoes]").forEach((b) => b.classList.remove("is-selected"));
        btn.classList.add("is-selected");
        updateApp({ shoesColor: btn.dataset.wShoes });
      });
    });

    body.querySelector("#btn-w-cap")?.addEventListener("click", (e) => {
      const cur = this.cb.getPlayer?.()?.appearance?.hasCap;
      e.target.textContent = !cur ? "Cap: ON" : "Cap: OFF";
      updateApp({ hasCap: !cur });
    });
  }

  renderFastTravelModal() {
    const state = this.cb.getState?.() || {};
    return `
      <p class="modal-lede">Select any zone to fast-travel immediately:</p>
      <div class="card-grid">
        ${ZONES.map((z) => {
          const visited = state.visitedZones?.includes(z.id);
          return `
            <button type="button" class="rpg-card fast-travel-card" data-teleport-zone="${escHtml(z.id)}">
              <div class="card-top">
                <span class="pill-tag" style="background:${escHtml(z.color)};color:#fff">${visited ? "Visited" : "Unvisited"}</span>
              </div>
              <h4>${escHtml(z.name)}</h4>
              <p>${escHtml(z.subtitle)}</p>
            </button>
          `;
        }).join("")}
      </div>
    `;
  }

  renderStatsModal() {
    const state = this.cb.getState?.() || {};
    const pct = this.cb.getExplorerPercent?.() || 0;
    return `
      <div class="modal-section">
        <h3>World Completion: ${pct}%</h3>
        <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
        <p class="meta-line">Zones Visited: <strong>${state.visitedZones?.length || 0} / ${ZONES.length}</strong></p>
        <p class="meta-line">Skill Orbs Collected: <strong>${state.collectedIds?.length || 0} / ${COLLECTIBLES.length}</strong></p>
        <p class="meta-line">Friends Met: <strong>${state.friendsMet?.length || 0} / ${FRIENDS.length}</strong></p>
        <p class="meta-line">Underwater Chest & Time Capsule: <strong>${(state.uwChestOpened ? 1 : 0) + (state.uwCapsuleOpened ? 1 : 0)} / 2</strong></p>
      </div>
      ${
        pct >= 100
          ? `<div class="rpg-card" style="border-color:#facc15"><h4>🏆 100% Master Explorer!</h4><p>You explored every corner of Anandhu's World! Thank you for visiting—reach out via the Contact Card!</p></div>`
          : `<p class="modal-lede">Explore all 7 zones, gather all 10 skill orbs, meet all 5 villagers in Friends' Village, and dive under Idukki Lake to unlock 100% Explorer status!</p>`
      }
    `;
  }

  renderTreasureModal() {
    return `
      <p class="modal-lede">You unlocked the sunken treasure chest beneath Idukki Lake! Hidden skills & fun facts discovered:</p>
      <ul class="rpg-list">
        ${HIDDEN_TREASURES.map((t) => `<li>${escHtml(t)}</li>`).join("")}
      </ul>
    `;
  }

  renderCapsuleModal() {
    return `
      <p class="modal-lede">Anandhu Krishnan's Sunken Time Capsule — Journey Timeline:</p>
      <div class="card-grid">
        ${TIMELINE_CAPSULE.map(
          (item) => `
          <div class="rpg-card">
            <span class="pill-tag">${escHtml(item.period)}</span>
            <h4>${escHtml(item.title)}</h4>
            <p>${escHtml(item.detail)}</p>
          </div>
        `
        ).join("")}
      </div>
    `;
  }

  renderSettingsModal() {
    const s = this.cb.getSettings?.() || {};
    const v = this.audio.volumes;
    return `
      <div class="settings-grid">
        <div class="rpg-card">
          <h4>Audio Mixer</h4>
          ${["master", "music", "sfx", "voice", "ambience"]
            .map(
              (ch) => `
            <label class="slider-row">
              <span>${ch.toUpperCase()}</span>
              <input type="range" min="0" max="100" value="${Math.round(v[ch] * 100)}" data-vol="${ch}">
            </label>
          `
            )
            .join("")}
          <label class="toggle-row">
            <input type="checkbox" id="set-tts" ${this.audio.voiceSpeechEnabled ? "checked" : ""}>
            <span>Spoken NPC Voice (Web Speech API)</span>
          </label>
        </div>
        <div class="rpg-card">
          <h4>Gameplay & Accessibility</h4>
          <label class="toggle-row">
            <input type="checkbox" id="set-touch" ${s.showControls ? "checked" : ""}>
            <span>Show On-Screen Touch Controls</span>
          </label>
          <label class="toggle-row">
            <input type="checkbox" id="set-nametag" ${s.showNameTag !== false ? "checked" : ""}>
            <span>Show Player Name Tag</span>
          </label>
          <label class="toggle-row">
            <input type="checkbox" id="set-rain" ${s.isRaining ? "checked" : ""}>
            <span>Weather: Light Mountain Rain</span>
          </label>
          <label class="toggle-row">
            <input type="checkbox" id="set-night" ${s.forceNight ? "checked" : ""}>
            <span>Force Night Mode (Fireflies & Lit Windows)</span>
          </label>
          <label class="toggle-row">
            <input type="checkbox" id="set-hc" ${s.highContrastDialogue ? "checked" : ""}>
            <span>High-Contrast Dialogue Box</span>
          </label>
          <label class="toggle-row">
            <input type="checkbox" id="set-reduced" ${s.reducedMotion ? "checked" : ""}>
            <span>Reduced Motion (No Shake / Weather)</span>
          </label>
          <label class="slider-row">
            <span>Text Speed</span>
            <select id="set-text-speed">
              <option value="slow" ${this.textSpeed === "slow" ? "selected" : ""}>Slow</option>
              <option value="normal" ${this.textSpeed === "normal" ? "selected" : ""}>Normal</option>
              <option value="fast" ${this.textSpeed === "fast" ? "selected" : ""}>Fast</option>
            </select>
          </label>
        </div>
      </div>
    `;
  }

  bindSettingsModalEvents(body) {
    body.querySelectorAll("[data-vol]").forEach((inp) => {
      inp.addEventListener("input", () => {
        this.audio.setVolume(inp.dataset.vol, Number(inp.value) / 100);
        this.cb.onSave?.();
      });
    });
    body.querySelector("#set-tts")?.addEventListener("change", (e) => {
      this.audio.voiceSpeechEnabled = e.target.checked;
      this.cb.onSave?.();
    });
    body.querySelector("#set-touch")?.addEventListener("change", (e) => {
      this.cb.onSetSetting?.("showControls", e.target.checked);
    });
    body.querySelector("#set-nametag")?.addEventListener("change", (e) => {
      this.cb.onSetSetting?.("showNameTag", e.target.checked);
    });
    body.querySelector("#set-rain")?.addEventListener("change", (e) => {
      this.cb.onSetSetting?.("isRaining", e.target.checked);
    });
    body.querySelector("#set-night")?.addEventListener("change", (e) => {
      this.cb.onSetSetting?.("forceNight", e.target.checked);
    });
    body.querySelector("#set-hc")?.addEventListener("change", (e) => {
      this.cb.onSetSetting?.("highContrastDialogue", e.target.checked);
    });
    body.querySelector("#set-reduced")?.addEventListener("change", (e) => {
      this.cb.onSetSetting?.("reducedMotion", e.target.checked);
    });
    body.querySelector("#set-text-speed")?.addEventListener("change", (e) => {
      this.textSpeed = e.target.value;
      this.cb.onSetSetting?.("textSpeed", e.target.value);
    });
  }

  renderCreditsModal() {
    return `
      <div class="modal-section">
        <h3>World created by Anandhu Krishnan</h3>
        <p>${escHtml(PROFILE.college)} · ${escHtml(PROFILE.location)}</p>
        <p>Built from scratch with pure HTML5 Canvas, CSS3, Vanilla ES6 Modules, procedural 16-bit pixel art, and Web Audio synthesis.</p>
      </div>
      <div class="modal-section">
        <h4>Special Thanks — Friends & Mentors</h4>
        <ul class="rpg-list">
          <li><strong>Ashvel Ipe</strong> — First OS installation mentor & Useless Project 3.0 teammate</li>
          ${FRIENDS.map((f) => `<li><strong>${escHtml(f.name)}</strong> — ${escHtml(f.role)}</li>`).join("")}
        </ul>
      </div>
    `;
  }

  renderStartMenuModal() {
    return `
      <div class="menu-grid">
        <button type="button" class="rpg-btn" data-menu-act="resume">▶ Resume Exploring</button>
        <button type="button" class="rpg-btn" data-menu-act="wardrobe">👕 Wardrobe Shortcut</button>
        <button type="button" class="rpg-btn" data-menu-act="map">🗺 Fast Travel Map</button>
        <button type="button" class="rpg-btn" data-menu-act="stats">🧭 Explorer Tracker</button>
        <button type="button" class="rpg-btn" data-menu-act="settings">⚙ Audio & Settings</button>
        <button type="button" class="rpg-btn" data-menu-act="controls">🎮 Controls Help</button>
        <button type="button" class="rpg-btn" data-menu-act="credits">★ Credits</button>
        <button type="button" class="rpg-btn" data-menu-act="classic">📄 Classic Portfolio View</button>
        <button type="button" class="rpg-btn rpg-btn-danger" data-menu-act="reset">🗑 Reset Progress</button>
      </div>
      <div id="menu-controls-help" class="modal-section hidden">
        <h4>Controls</h4>
        <p><strong>Move:</strong> WASD or Arrow Keys · <strong>Run (2x):</strong> Hold Shift / B</p>
        <p><strong>Interact / Advance:</strong> E, Enter, or Space (A on mobile)</p>
        <p><strong>Bicycle (3x):</strong> Tab or C · <strong>Bike Bell:</strong> B</p>
        <p><strong>Menu / Close:</strong> Esc (or B in modals/underwater)</p>
      </div>
    `;
  }

  bindStartMenuEvents(body) {
    body.querySelectorAll("[data-menu-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const act = btn.dataset.menuAct;
        this.audio.playMenuSelect();
        if (act === "resume") this.closeModal();
        else if (act === "wardrobe") this.openModal("wardrobe");
        else if (act === "map") this.openModal("map");
        else if (act === "stats") this.openModal("stats");
        else if (act === "settings") this.openModal("settings");
        else if (act === "credits") this.openModal("credits");
        else if (act === "classic") {
          this.closeModal();
          this.openClassicView();
        } else if (act === "controls") {
          body.querySelector("#menu-controls-help")?.classList.toggle("hidden");
        } else if (act === "reset") {
          this.closeModal();
          this.cb.onResetProgress?.();
        }
      });
    });
  }

  // ---- Classic Recruiter View ----
  bindClassicView() {
    document.getElementById("btn-exit-classic")?.addEventListener("click", () => {
      this.audio.playMenuBack();
      document.getElementById("classic-view")?.classList.add("hidden");
    });
  }

  openClassicView() {
    const view = document.getElementById("classic-view");
    const content = document.getElementById("classic-content");
    if (!view || !content) return;

    const waHref = getWhatsAppUrl();
    content.innerHTML = `
      <header class="cv-hero">
        <p class="cv-kicker">${escHtml(PROFILE.headline)}</p>
        <h1>${escHtml(PROFILE.name)}</h1>
        <p class="cv-bio">${escHtml(PROFILE.bio)}</p>
        <p class="cv-meta">${escHtml(PROFILE.college)} · ${escHtml(PROFILE.location)}</p>
        <div class="cv-actions">
          <a class="rpg-btn btn-whatsapp" href="${escHtml(waHref)}" target="_blank" rel="noopener noreferrer">💬 Let's Talk (WhatsApp) ↗</a>
          <a class="rpg-btn" href="mailto:${escHtml(CONTACT.email)}">✉ Email</a>
          <button type="button" class="rpg-btn rpg-btn-alt" id="cv-copy-email">📋 Copy Email</button>
          <a class="rpg-btn rpg-btn-alt" href="${escHtml(CONTACT.github)}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
          <a class="rpg-btn rpg-btn-alt" href="${escHtml(CONTACT.linkedin)}" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
          <a class="rpg-btn rpg-btn-alt" href="${escHtml(CONTACT.medium)}" target="_blank" rel="noopener noreferrer">Medium ↗</a>
        </div>
      </header>
      <section class="cv-sec">
        <h2>Tech Stack</h2>
        <div class="card-grid">${TECH_STACK.map((t) => `<div class="rpg-card"><strong>${escHtml(t.name)}</strong><p>${escHtml(t.fact)}</p></div>`).join("")}</div>
      </section>
      <section class="cv-sec">
        <h2>Featured Projects</h2>
        <div class="card-grid">${PROJECTS.map(
          (p) => `<article class="rpg-card"><h3>${escHtml(p.name)}</h3><p class="card-sub">${escHtml(p.tagline)}</p><p>${escHtml(p.description)}</p><div class="card-actions"><a class="rpg-btn rpg-btn-sm" href="${escHtml(p.liveUrl)}" target="_blank" rel="noopener noreferrer">${p.isPlaceholderLinks ? "Live (Placeholder)" : "Live ↗"}</a><a class="rpg-btn rpg-btn-sm rpg-btn-alt" href="${escHtml(p.repoUrl)}" target="_blank" rel="noopener noreferrer">${p.isPlaceholderLinks ? "Repo (Placeholder)" : "Code ↗"}</a></div></article>`
        ).join("")}</div>
      </section>
      <section class="cv-sec">
        <h2>Leadership & Badges</h2>
        <div class="card-grid">${BADGES.map((b) => `<div class="rpg-card"><h3>${escHtml(b.name)}</h3><p class="card-sub">${escHtml(b.subtitle)}</p><ul class="rpg-list">${b.details.map((d) => `<li>${escHtml(d)}</li>`).join("")}</ul></div>`).join("")}</div>
      </section>
      <section class="cv-sec">
        <h2>Hackathons & Programs</h2>
        <div class="card-grid">${HACKATHON_LOGS.map((h) => `<div class="rpg-card"><h3>${escHtml(h.title)}</h3><p class="card-sub">${escHtml(h.role)}</p><p>${escHtml(h.summary)}</p></div>`).join("")}</div>
      </section>
      <section class="cv-sec">
        <h2>Friends & Mentors</h2>
        <div class="card-grid">${FRIENDS.map((f) => `<div class="rpg-card"><h3>${escHtml(f.name)}</h3><p class="card-sub">${escHtml(f.role)}</p><p>${escHtml(f.howTheyHelped)}</p></div>`).join("")}</div>
      </section>
    `;

    content.querySelector("#cv-copy-email")?.addEventListener("click", async (e) => {
      try {
        await navigator.clipboard.writeText(CONTACT.email);
        e.target.textContent = "Copied!";
      } catch {
        e.target.textContent = CONTACT.email;
      }
    });

    view.classList.remove("hidden");
  }
}
