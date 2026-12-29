(function (global) {
  "use strict";

  const RopeGame = (global.RopeGame = global.RopeGame || {});

  class Game {
    constructor(canvas, input, config) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.input = input;
      this.config = config;

      this.worldWidth = config.world.width;
      this.worldHeight = config.world.height;

      this.paused = false;
      this.showDebug = true;
      this.elapsedTime = 0;
      this.tickCount = 0;
      this.frameCount = 0;
      this.accumulator = 0;
      this.fps = 60;
      this._fpsTimer = 0;
      this._fpsFrames = 0;

      // Placeholder scene state (rope physics simulation will be added in later phases)
      this.anchor = { x: this.worldWidth * 0.5, y: 150 };
      this.marker = { x: this.worldWidth * 0.5, y: 360 };
      this.dpr = 1;
    }

    reset() {
      this.elapsedTime = 0;
      this.tickCount = 0;
      this.accumulator = 0;
      this.marker.x = this.worldWidth * 0.5;
      this.marker.y = 360;
    }

    togglePause() {
      this.paused = !this.paused;
      return this.paused;
    }

    toggleDebug() {
      this.showDebug = !this.showDebug;
      return this.showDebug;
    }

    resize(cssWidth, cssHeight) {
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      this.dpr = dpr;

      const pixelWidth = Math.max(1, Math.round(cssWidth * dpr));
      const pixelHeight = Math.max(1, Math.round(cssHeight * dpr));

      if (this.canvas.width !== pixelWidth || this.canvas.height !== pixelHeight) {
        this.canvas.width = pixelWidth;
        this.canvas.height = pixelHeight;
      }
    }

    step(frameDelta) {
      const { fixedStep, maxDelta, maxSubSteps } = this.config.loop;
      const clampedDelta = Math.min(Math.max(frameDelta, 0), maxDelta);

      this.frameCount += 1;
      this._fpsFrames += 1;
      this._fpsTimer += clampedDelta;
      if (this._fpsTimer >= 0.25) {
        this.fps = Math.round(this._fpsFrames / this._fpsTimer);
        this._fpsFrames = 0;
        this._fpsTimer = 0;
      }

      if (!this.paused) {
        this.accumulator += clampedDelta;
        let steps = 0;
        while (this.accumulator >= fixedStep && steps < maxSubSteps) {
          this.update(fixedStep);
          this.accumulator -= fixedStep;
          steps += 1;
        }
        if (steps === maxSubSteps) {
          this.accumulator = 0;
        }
      }

      this.render();
    }

    update(dt) {
      this.elapsedTime += dt;
      this.tickCount += 1;

      // Subtle motion on the placeholder node to confirm the fixed-timestep loop is running
      const swingAngle = Math.sin(this.elapsedTime * 1.4) * 0.28;
      const guideLength = 210;
      this.marker.x = this.anchor.x + Math.sin(swingAngle) * guideLength;
      this.marker.y = this.anchor.y + Math.cos(swingAngle) * guideLength;
    }

    render() {
      const ctx = this.ctx;
      const w = this.worldWidth;
      const h = this.worldHeight;
      const colors = this.config.colors;

      ctx.save();
      ctx.setTransform(
        this.canvas.width / w,
        0,
        0,
        this.canvas.height / h,
        0,
        0
      );

      // Background
      const bgGrad = ctx.createRadialGradient(
        w * 0.5,
        h * 0.42,
        40,
        w * 0.5,
        h * 0.5,
        w * 0.65
      );
      bgGrad.addColorStop(0, colors.backgroundCenter);
      bgGrad.addColorStop(1, colors.background);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Grid (always subtle; stronger contrast when debug is enabled)
      this._renderGrid(ctx, w, h);

      // Playable area boundary frame
      const pad = this.config.world.padding;
      ctx.strokeStyle = colors.border;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
      ctx.setLineDash([]);

      // Stage placeholder: top anchor & gently swinging guide point
      this._renderStagePlaceholder(ctx);

      // Pointer reticle inside canvas
      if (this.input.pointer.inside) {
        this._renderPointerReticle(ctx, this.input.pointer);
      }

      // Debug overlay
      if (this.showDebug) {
        this._renderDebugOverlay(ctx);
      }

      // Pause overlay
      if (this.paused) {
        this._renderPausedOverlay(ctx, w, h);
      }

      ctx.restore();
    }

    _renderGrid(ctx, w, h) {
      const { gridMinor, gridMajor } = this.config.world;
      const colors = this.config.colors;

      ctx.beginPath();
      for (let x = 0; x <= w; x += gridMinor) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = 0; y <= h; y += gridMinor) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.strokeStyle = colors.gridMinor;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.beginPath();
      for (let x = 0; x <= w; x += gridMajor) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = 0; y <= h; y += gridMajor) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.strokeStyle = colors.gridMajor;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    _renderStagePlaceholder(ctx) {
      const { anchor, marker } = this;
      const colors = this.config.colors;

      // Dashed guide line between anchor and placeholder node
      ctx.beginPath();
      ctx.moveTo(anchor.x, anchor.y);
      ctx.lineTo(marker.x, marker.y);
      ctx.strokeStyle = colors.lineGuide;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Anchor point
      ctx.beginPath();
      ctx.arc(anchor.x, anchor.y, 18, 0, Math.PI * 2);
      ctx.fillStyle = colors.anchorRing;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(anchor.x, anchor.y, 7, 0, Math.PI * 2);
      ctx.fillStyle = colors.anchor;
      ctx.fill();

      // Placeholder swinging node
      ctx.beginPath();
      ctx.arc(marker.x, marker.y, 14, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(56, 189, 248, 0.16)";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = colors.anchor;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(marker.x, marker.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = colors.textPrimary;
      ctx.fill();

      // Center title watermark
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = colors.textPrimary;
      ctx.font = '600 28px "Inter", "Segoe UI", system-ui, sans-serif';
      ctx.fillText("G0404: Rope Physics", this.worldWidth * 0.5, 485);

      ctx.fillStyle = colors.textSecondary;
      ctx.font = '400 16px "Inter", "Segoe UI", system-ui, sans-serif';
      ctx.fillText(
        "Phase 01 Ready — Single-Screen Canvas & Game Loop Active",
        this.worldWidth * 0.5,
        520
      );

      ctx.font = '400 13px "JetBrains Mono", "Cascadia Code", Consolas, monospace';
      ctx.fillStyle = "rgba(139, 155, 176, 0.85)";
      ctx.fillText(
        `World Space: ${this.worldWidth} × ${this.worldHeight}  |  Fixed Step: 60 Hz`,
        this.worldWidth * 0.5,
        550
      );
    }

    _renderPointerReticle(ctx, pointer) {
      const r = pointer.down ? 12 : 9;
      ctx.save();
      ctx.strokeStyle = this.config.colors.reticle;
      ctx.lineWidth = pointer.down ? 2 : 1.25;

      ctx.beginPath();
      ctx.arc(pointer.x, pointer.y, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(pointer.x - r - 5, pointer.y);
      ctx.lineTo(pointer.x - r + 2, pointer.y);
      ctx.moveTo(pointer.x + r - 2, pointer.y);
      ctx.lineTo(pointer.x + r + 5, pointer.y);
      ctx.moveTo(pointer.x, pointer.y - r - 5);
      ctx.lineTo(pointer.x, pointer.y - r + 2);
      ctx.moveTo(pointer.x, pointer.y + r - 2);
      ctx.lineTo(pointer.x, pointer.y + r + 5);
      ctx.stroke();
      ctx.restore();
    }

    _renderDebugOverlay(ctx) {
      const x = 56;
      const y = 56;
      const boxW = 248;
      const boxH = 104;
      const colors = this.config.colors;

      ctx.save();
      ctx.fillStyle = colors.debugBg;
      ctx.strokeStyle = colors.border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x, y, boxW, boxH, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = colors.debugText;
      ctx.font = '600 11px "JetBrains Mono", "Cascadia Code", Consolas, monospace';
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText("LOOP DIAGNOSTICS", x + 14, y + 12);

      ctx.fillStyle = colors.textPrimary;
      ctx.font = '400 12px "JetBrains Mono", "Cascadia Code", Consolas, monospace';
      ctx.fillText(`FPS:     ${this.fps}`, x + 14, y + 34);
      ctx.fillText(`Ticks:   ${this.tickCount}`, x + 14, y + 52);
      ctx.fillText(`DPR:     ${this.dpr.toFixed(2)}x`, x + 14, y + 70);
      ctx.restore();
    }

    _renderPausedOverlay(ctx, w, h) {
      const colors = this.config.colors;
      ctx.save();
      ctx.fillStyle = colors.pausedOverlay;
      ctx.fillRect(0, 0, w, h);

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = colors.warning;
      ctx.font = '700 32px "JetBrains Mono", "Cascadia Code", Consolas, monospace';
      ctx.fillText("PAUSED", w * 0.5, h * 0.5 - 12);

      ctx.fillStyle = colors.textPrimary;
      ctx.font = '400 15px "Inter", "Segoe UI", system-ui, sans-serif';
      ctx.fillText("Press Space, P, or click Resume to continue", w * 0.5, h * 0.5 + 24);
      ctx.restore();
    }
  }

  RopeGame.Game = Game;
})(window);
