// Unified Input Manager: Keyboard, Multi-Touch Virtual Controls, and Gamepad API.
// Also tracks the Konami code and handles mobile landscape / fullscreen requests.

const KONAMI_SEQ = [
  "ArrowUp",
  "ArrowUp",
  "ArrowDown",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowLeft",
  "ArrowRight",
  "KeyB",
  "KeyA"
];

export class InputManager {
  constructor() {
    this.keys = new Set();
    this.justPressed = new Set();
    this.touchDir = null;
    this.touchHold = new Set();
    this.touchJust = new Set();
    this.dirOrder = []; // maintains most recently pressed direction
    this.konamiIndex = 0;
    this.onKonami = null;
    this.onFirstUserGesture = null;
    this._gestureDone = false;
    this._prevGamepadBtns = [];
    this.isTouchDevice =
      "ontouchstart" in window ||
      (navigator.maxTouchPoints && navigator.maxTouchPoints > 0);
  }

  init({ onKonami, onFirstUserGesture } = {}) {
    this.onKonami = onKonami || null;
    this.onFirstUserGesture = onFirstUserGesture || null;

    window.addEventListener("keydown", (e) => this.handleKeyDown(e), { passive: false });
    window.addEventListener("keyup", (e) => this.handleKeyUp(e));
    window.addEventListener("blur", () => {
      this.keys.clear();
      this.dirOrder.length = 0;
      this.touchDir = null;
      this.touchHold.clear();
    });

    const gestureTrigger = () => {
      if (!this._gestureDone) {
        this._gestureDone = true;
        this.onFirstUserGesture?.();
        if (this.isTouchDevice) {
          this.tryMobileFullscreenAndLandscape();
        }
      }
    };
    window.addEventListener("pointerdown", gestureTrigger, { passive: true });
    window.addEventListener("keydown", gestureTrigger, { passive: true });

    this.bindTouchControls();
  }

  async tryMobileFullscreenAndLandscape() {
    try {
      const el = document.documentElement;
      if (!document.fullscreenElement && el.requestFullscreen) {
        await el.requestFullscreen().catch(() => {});
      }
      if (screen.orientation && screen.orientation.lock) {
        await screen.orientation.lock("landscape").catch(() => {});
      }
    } catch {
      // Orientation lock unsupported (e.g. iOS Safari) — handled by CSS/JS portrait overlay
    }
  }

  mapKeyToAction(e) {
    switch (e.code) {
      case "KeyW":
      case "ArrowUp":
        return "up";
      case "KeyS":
      case "ArrowDown":
        return "down";
      case "KeyA":
      case "ArrowLeft":
        return "left";
      case "KeyD":
      case "ArrowRight":
        return "right";
      case "ShiftLeft":
      case "ShiftRight":
        return "run";
      case "KeyE":
      case "Enter":
      case "Space":
        return "interact";
      case "Tab":
      case "KeyC":
        return "bike";
      case "Escape":
        return "menu";
      case "KeyB":
        return "back";
      default:
        return null;
    }
  }

  handleKeyDown(e) {
    // Allow normal typing inside inputs/textareas
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
      if (e.code === "Escape") this.justPressed.add("menu");
      return;
    }

    // Konami code detector
    if (e.code === KONAMI_SEQ[this.konamiIndex]) {
      this.konamiIndex++;
      if (this.konamiIndex === KONAMI_SEQ.length) {
        this.konamiIndex = 0;
        this.onKonami?.();
      }
    } else {
      this.konamiIndex = e.code === KONAMI_SEQ[0] ? 1 : 0;
    }

    const act = this.mapKeyToAction(e);
    if (!act) return;

    // Prevent browser scrolling or tab-switching away from game canvas
    if (
      ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "Tab"].includes(e.code)
    ) {
      e.preventDefault();
    }

    if (!this.keys.has(act)) {
      this.justPressed.add(act);
    }
    this.keys.add(act);

    if (["up", "down", "left", "right"].includes(act)) {
      const idx = this.dirOrder.indexOf(act);
      if (idx !== -1) this.dirOrder.splice(idx, 1);
      this.dirOrder.push(act);
    }
  }

  handleKeyUp(e) {
    const act = this.mapKeyToAction(e);
    if (!act) return;
    this.keys.delete(act);
    const idx = this.dirOrder.indexOf(act);
    if (idx !== -1) this.dirOrder.splice(idx, 1);
  }

  bindTouchControls() {
    const dpad = document.getElementById("touch-dpad");
    if (dpad) {
      const resolveDpadDir = (clientX, clientY) => {
        const rect = dpad.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = clientX - cx;
        const dy = clientY - cy;
        if (Math.hypot(dx, dy) < 10) return null;
        if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? "right" : "left";
        return dy > 0 ? "down" : "up";
      };

      let dpadTouchId = null;
      const updateDpadUI = (dir) => {
        dpad.querySelectorAll("[data-dir]").forEach((btn) => {
          btn.classList.toggle("is-active", btn.dataset.dir === dir);
        });
      };

      dpad.addEventListener(
        "touchstart",
        (e) => {
          e.preventDefault();
          const t = e.changedTouches[0];
          dpadTouchId = t.identifier;
          this.touchDir = resolveDpadDir(t.clientX, t.clientY);
          updateDpadUI(this.touchDir);
        },
        { passive: false }
      );
      dpad.addEventListener(
        "touchmove",
        (e) => {
          e.preventDefault();
          for (const t of e.changedTouches) {
            if (t.identifier === dpadTouchId) {
              this.touchDir = resolveDpadDir(t.clientX, t.clientY);
              updateDpadUI(this.touchDir);
            }
          }
        },
        { passive: false }
      );
      const endDpad = (e) => {
        for (const t of e.changedTouches) {
          if (t.identifier === dpadTouchId) {
            dpadTouchId = null;
            this.touchDir = null;
            updateDpadUI(null);
          }
        }
      };
      dpad.addEventListener("touchend", endDpad, { passive: false });
      dpad.addEventListener("touchcancel", endDpad, { passive: false });

      // Mouse fallback so clicking on-screen D-pad works when previewing controls on desktop
      let mouseDown = false;
      dpad.addEventListener("mousedown", (e) => {
        mouseDown = true;
        this.touchDir = resolveDpadDir(e.clientX, e.clientY);
        updateDpadUI(this.touchDir);
      });
      window.addEventListener("mousemove", (e) => {
        if (!mouseDown) return;
        this.touchDir = resolveDpadDir(e.clientX, e.clientY);
        updateDpadUI(this.touchDir);
      });
      window.addEventListener("mouseup", () => {
        if (!mouseDown) return;
        mouseDown = false;
        this.touchDir = null;
        updateDpadUI(null);
      });
    }

    document.querySelectorAll("[data-touch-btn]").forEach((btn) => {
      const act = btn.dataset.touchBtn;
      const press = (e) => {
        e.preventDefault();
        btn.classList.add("is-active");
        if (!this.touchHold.has(act)) {
          this.touchJust.add(act);
        }
        this.touchHold.add(act);
        if (act === "back") {
          this.touchHold.add("run");
        }
      };
      const release = (e) => {
        e.preventDefault();
        btn.classList.remove("is-active");
        this.touchHold.delete(act);
        if (act === "back") {
          this.touchHold.delete("run");
        }
      };
      btn.addEventListener("touchstart", press, { passive: false });
      btn.addEventListener("touchend", release, { passive: false });
      btn.addEventListener("touchcancel", release, { passive: false });
      btn.addEventListener("mousedown", press);
      btn.addEventListener("mouseup", release);
      btn.addEventListener("mouseleave", release);
    });
  }

  pollGamepad() {
    if (!navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    const pad = pads && pads[0];
    if (!pad) return;

    const btnPress = (idx, act) => {
      const pressed = Boolean(pad.buttons[idx]?.pressed);
      const prev = Boolean(this._prevGamepadBtns[idx]);
      if (pressed && !prev) this.justPressed.add(act);
      if (pressed) this.keys.add(act);
      else if (prev) this.keys.delete(act);
      this._prevGamepadBtns[idx] = pressed;
    };

    btnPress(0, "interact"); // A
    btnPress(1, "back");     // B
    btnPress(2, "bike");     // X
    btnPress(9, "menu");     // Start

    const axX = pad.axes[0] || 0;
    const axY = pad.axes[1] || 0;
    this.gamepadDir = null;
    if (Math.abs(axX) > 0.45 || Math.abs(axY) > 0.45) {
      if (Math.abs(axX) > Math.abs(axY)) this.gamepadDir = axX > 0 ? "right" : "left";
      else this.gamepadDir = axY > 0 ? "down" : "up";
    } else if (pad.buttons[12]?.pressed) this.gamepadDir = "up";
    else if (pad.buttons[13]?.pressed) this.gamepadDir = "down";
    else if (pad.buttons[14]?.pressed) this.gamepadDir = "left";
    else if (pad.buttons[15]?.pressed) this.gamepadDir = "right";
  }

  getDirection() {
    if (this.touchDir) return this.touchDir;
    if (this.gamepadDir) return this.gamepadDir;
    if (this.dirOrder.length > 0) return this.dirOrder[this.dirOrder.length - 1];
    return null;
  }

  isRunning() {
    return this.keys.has("run") || this.touchHold.has("run") || this.touchHold.has("back");
  }

  consume(act) {
    const hit = this.justPressed.has(act) || this.touchJust.has(act);
    this.justPressed.delete(act);
    this.touchJust.delete(act);
    return hit;
  }

  endFrame() {
    this.justPressed.clear();
    this.touchJust.clear();
  }
}
