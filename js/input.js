(function (global) {
  "use strict";

  const RopeGame = (global.RopeGame = global.RopeGame || {});

  class InputManager {
    constructor(canvas, worldWidth, worldHeight) {
      this.canvas = canvas;
      this.worldWidth = worldWidth;
      this.worldHeight = worldHeight;

      this.pointer = {
        x: worldWidth * 0.5,
        y: worldHeight * 0.5,
        inside: false,
        down: false,
      };

      this.keys = new Set();
      this._listeners = [];

      this._bindEvents();
    }

    _listen(target, type, handler, options) {
      target.addEventListener(type, handler, options);
      this._listeners.push({ target, type, handler, options });
    }

    _toWorldCoords(event) {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        return { x: this.pointer.x, y: this.pointer.y };
      }

      const scaleX = this.worldWidth / rect.width;
      const scaleY = this.worldHeight / rect.height;

      return {
        x: (event.clientX - rect.left) * scaleX,
        y: (event.clientY - rect.top) * scaleY,
      };
    }

    _bindEvents() {
      this._listen(this.canvas, "pointermove", (e) => {
        const pos = this._toWorldCoords(e);
        this.pointer.x = pos.x;
        this.pointer.y = pos.y;
        this.pointer.inside = true;
      });

      this._listen(this.canvas, "pointerdown", (e) => {
        const pos = this._toWorldCoords(e);
        this.pointer.x = pos.x;
        this.pointer.y = pos.y;
        this.pointer.inside = true;
        this.pointer.down = true;
        if (this.canvas.setPointerCapture) {
          try {
            this.canvas.setPointerCapture(e.pointerId);
          } catch (_) {
            // Ignore capture errors on synthetic events
          }
        }
      });

      this._listen(this.canvas, "pointerup", (e) => {
        this.pointer.down = false;
        if (this.canvas.releasePointerCapture) {
          try {
            this.canvas.releasePointerCapture(e.pointerId);
          } catch (_) {
            // Ignore release errors when pointer wasn't captured
          }
        }
      });

      this._listen(this.canvas, "pointerleave", () => {
        this.pointer.inside = false;
      });

      this._listen(this.canvas, "pointercancel", () => {
        this.pointer.down = false;
        this.pointer.inside = false;
      });

      this._listen(global, "keydown", (e) => {
        this.keys.add(e.code);
      });

      this._listen(global, "keyup", (e) => {
        this.keys.delete(e.code);
      });

      this._listen(global, "blur", () => {
        this.keys.clear();
        this.pointer.down = false;
      });
    }

    destroy() {
      for (const { target, type, handler, options } of this._listeners) {
        target.removeEventListener(type, handler, options);
      }
      this._listeners.length = 0;
    }
  }

  RopeGame.InputManager = InputManager;
})(window);
