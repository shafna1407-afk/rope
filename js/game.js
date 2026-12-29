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

      // HUD / session state
      this.level = 1;
      this.score = 0;
      this.timer = 0;

      // Loop & view state
      this.paused = false;
      this.showDebug = false;
      this.tickCount = 0;
      this.frameCount = 0;
      this.accumulator = 0;
      this.fps = 60;
      this._fpsTimer = 0;
      this._fpsFrames = 0;
      this.dpr = 1;

      // Main scene geometry (placeholder motion until rope physics phase)
      this.anchor = { x: this.worldWidth * 0.5, y: config.world.ceilingY + 22 };
      this.ropeLength = 250;
      this.payloadRadius = 24;
      this.payload = {
        x: this.anchor.x,
        y: this.anchor.y + this.ropeLength,
        angle: 0,
      };
      this.goal = {
        x: this.worldWidth * 0.5,
        y: config.world.floorY,
        width: 170,
      };
    }

    restart() {
      this.score = 0;
      this.timer = 0;
      this.tickCount = 0;
      this.accumulator = 0;
      this.paused = false;
      this.payload.angle = 0;
      this.payload.x = this.anchor.x;
      this.payload.y = this.anchor.y + this.ropeLength;
    }

    setLevel(level) {
      this.level = Math.max(1, Math.floor(level));
    }

    addScore(points) {
      this.score = Math.max(0, this.score + Math.round(points));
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
      this.timer += dt;
      this.tickCount += 1;

      // Gentle ambient pendulum motion for the main scene preview
      const angle = Math.sin(this.timer * 1.15) * 0.22;
      this.payload.angle = angle;
      this.payload.x = this.anchor.x + Math.sin(angle) * this.ropeLength;
      this.payload.y = this.anchor.y + Math.cos(angle) * this.ropeLength;
    }

    render() {
      const ctx = this.ctx;
      const w = this.worldWidth;
      const h = this.worldHeight;

      ctx.save();
      ctx.setTransform(
        this.canvas.width / w,
        0,
        0,
        this.canvas.height / h,
        0,
        0
      );

      this._renderBackground(ctx, w, h);
      this._renderGrid(ctx, w, h);
      this._renderArenaFrame(ctx, w, h);
      this._renderCeilingBeam(ctx, w);
      this._renderFloorAndGoal(ctx, w);
      this._renderRopePreview(ctx);
      this._renderAnchorMount(ctx);
      this._renderPayload(ctx);

      if (this.input.pointer.inside) {
        this._renderPointerReticle(ctx, this.input.pointer);
      }

      if (this.showDebug) {
        this._renderDebugOverlay(ctx);
      }

      if (this.paused) {
        this._renderPausedOverlay(ctx, w, h);
      }

      ctx.restore();
    }

    _renderBackground(ctx, w, h) {
      const colors = this.config.colors;

      const bgGrad = ctx.createRadialGradient(
        w * 0.5,
        h * 0.36,
        50,
        w * 0.5,
        h * 0.5,
        w * 0.68
      );
      bgGrad.addColorStop(0, colors.backgroundCenter);
      bgGrad.addColorStop(1, colors.background);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle vignette along edges for depth
      const vig = ctx.createRadialGradient(
        w * 0.5,
        h * 0.5,
        w * 0.3,
        w * 0.5,
        h * 0.5,
        w * 0.62
      );
      vig.addColorStop(0, "rgba(0, 0, 0, 0)");
      vig.addColorStop(1, colors.vignette);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }

    _renderGrid(ctx, w, h) {
      const { gridMinor, gridMajor, ceilingY, floorY, padding } = this.config.world;
      const colors = this.config.colors;

      ctx.save();
      ctx.beginPath();
      ctx.rect(padding, ceilingY, w - padding * 2, floorY - ceilingY);
      ctx.clip();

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
      ctx.restore();
    }

    _renderArenaFrame(ctx, w, h) {
      const { padding, ceilingY, floorY } = this.config.world;
      const colors = this.config.colors;

      // Vertical arena guide rails
      ctx.strokeStyle = colors.border;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padding, ceilingY);
      ctx.lineTo(padding, floorY);
      ctx.moveTo(w - padding, ceilingY);
      ctx.lineTo(w - padding, floorY);
      ctx.stroke();

      // Subtle center vertical datum line behind the rope
      ctx.save();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 10]);
      ctx.beginPath();
      ctx.moveTo(w * 0.5, ceilingY);
      ctx.lineTo(w * 0.5, floorY);
      ctx.stroke();
      ctx.restore();

      // Subtle stage label tucked cleanly in lower-right playfield corner
      ctx.save();
      ctx.textAlign = "right";
      ctx.textBaseline = "bottom";
      ctx.fillStyle = "rgba(139, 155, 176, 0.45)";
      ctx.font = '500 12px "JetBrains Mono", "Cascadia Code", Consolas, monospace';
      ctx.fillText(`STAGE ${String(this.level).padStart(2, "0")}`, w - padding - 14, floorY - 14);
      ctx.restore();
    }

    _renderCeilingBeam(ctx, w) {
      const { padding, ceilingY } = this.config.world;
      const colors = this.config.colors;
      const beamX = padding - 10;
      const beamW = w - (padding - 10) * 2;
      const beamH = 30;
      const beamY = ceilingY - beamH;

      // Beam body
      const grad = ctx.createLinearGradient(0, beamY, 0, ceilingY);
      grad.addColorStop(0, colors.beamHighlight);
      grad.addColorStop(0.5, colors.beamFill);
      grad.addColorStop(1, colors.beamShadow);
      ctx.fillStyle = grad;
      ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(beamX, beamY, beamW, beamH, 6);
      ctx.fill();
      ctx.stroke();

      // Mounting bolts spaced along the rail
      const boltSpacing = 120;
      ctx.fillStyle = colors.bolt;
      for (let x = padding + 40; x <= w - padding - 40; x += boltSpacing) {
        ctx.beginPath();
        ctx.arc(x, beamY + beamH * 0.5, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _renderFloorAndGoal(ctx, w) {
      const { padding, floorY } = this.config.world;
      const colors = this.config.colors;
      const floorX = padding - 10;
      const floorW = w - (padding - 10) * 2;
      const floorH = 32;

      // Floor slab
      ctx.fillStyle = colors.floorFill;
      ctx.strokeStyle = colors.floorTop;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(floorX, floorY, floorW, floorH, 6);
      ctx.fill();
      ctx.stroke();

      // Top highlight line
      ctx.strokeStyle = "rgba(148, 163, 184, 0.28)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(floorX + 6, floorY + 1);
      ctx.lineTo(floorX + floorW - 6, floorY + 1);
      ctx.stroke();

      // Goal target pad centered on the floor
      const padX = this.goal.x - this.goal.width * 0.5;
      const padW = this.goal.width;
      const pulse = 0.55 + Math.sin(this.timer * 2.4) * 0.2;

      const glowGrad = ctx.createRadialGradient(
        this.goal.x,
        floorY,
        12,
        this.goal.x,
        floorY,
        padW * 0.65
      );
      glowGrad.addColorStop(0, `rgba(52, 211, 153, ${0.24 * pulse})`);
      glowGrad.addColorStop(1, "rgba(52, 211, 153, 0)");
      ctx.fillStyle = glowGrad;
      ctx.fillRect(padX - 40, floorY - 70, padW + 80, 70);

      // Pad strip
      ctx.fillStyle = "rgba(16, 185, 129, 0.16)";
      ctx.strokeStyle = colors.goalCore;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(padX, floorY - 10, padW, 10, [6, 6, 0, 0]);
      ctx.fill();
      ctx.stroke();

      // Subtle goal label
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = colors.goalCore;
      ctx.font = '600 10px "JetBrains Mono", "Cascadia Code", Consolas, monospace';
      ctx.fillText("TARGET ZONE", this.goal.x, floorY + floorH * 0.5 + 1);
    }

    _renderRopePreview(ctx) {
      const { anchor, payload } = this;
      const colors = this.config.colors;

      ctx.save();
      ctx.lineCap = "round";

      // Soft drop shadow behind rope
      ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(anchor.x + 2, anchor.y + 3);
      ctx.lineTo(payload.x + 2, payload.y + 3);
      ctx.stroke();

      // Outer braided rope edge
      ctx.strokeStyle = colors.ropeShadow;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(anchor.x, anchor.y);
      ctx.lineTo(payload.x, payload.y);
      ctx.stroke();

      // Main rope core
      ctx.strokeStyle = colors.ropeBase;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(anchor.x, anchor.y);
      ctx.lineTo(payload.x, payload.y);
      ctx.stroke();

      // Subtle twist highlight dashes
      ctx.strokeStyle = colors.ropeHighlight;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 7]);
      ctx.beginPath();
      ctx.moveTo(anchor.x, anchor.y);
      ctx.lineTo(payload.x, payload.y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.restore();
    }

    _renderAnchorMount(ctx) {
      const { anchor } = this;
      const { ceilingY } = this.config.world;
      const colors = this.config.colors;

      // Bracket plate attached to ceiling beam
      ctx.fillStyle = "#263449";
      ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(anchor.x - 24, ceilingY - 6, 48, 22, [0, 0, 8, 8]);
      ctx.fill();
      ctx.stroke();

      // Outer glow ring
      ctx.beginPath();
      ctx.arc(anchor.x, anchor.y, 17, 0, Math.PI * 2);
      ctx.fillStyle = colors.anchorRing;
      ctx.fill();

      // Pivot ring
      ctx.beginPath();
      ctx.arc(anchor.x, anchor.y, 9, 0, Math.PI * 2);
      ctx.fillStyle = "#0f1722";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = colors.anchor;
      ctx.stroke();

      // Center pin
      ctx.beginPath();
      ctx.arc(anchor.x, anchor.y, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = colors.textPrimary;
      ctx.fill();
    }

    _renderPayload(ctx) {
      const { payload, payloadRadius: r } = this;
      const colors = this.config.colors;

      ctx.save();
      ctx.translate(payload.x, payload.y);

      // Soft ambient glow
      const glow = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 2.1);
      glow.addColorStop(0, colors.payloadGlow);
      glow.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2);
      ctx.fill();

      // Payload body
      const bodyGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 4, 0, 0, r);
      bodyGrad.addColorStop(0, "#334866");
      bodyGrad.addColorStop(1, colors.payloadFill);
      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = colors.payloadStroke;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner metallic ring
      ctx.strokeStyle = "rgba(148, 163, 184, 0.3)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
      ctx.stroke();

      // Center core dot
      ctx.fillStyle = colors.textPrimary;
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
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
      const y = 100;
      const boxW = 248;
      const boxH = 122;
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
      ctx.fillText("DEBUG DIAGNOSTICS", x + 14, y + 12);

      ctx.fillStyle = colors.textPrimary;
      ctx.font = '400 12px "JetBrains Mono", "Cascadia Code", Consolas, monospace';
      ctx.fillText(`FPS:     ${this.fps}`, x + 14, y + 34);
      ctx.fillText(`Ticks:   ${this.tickCount}`, x + 14, y + 52);
      ctx.fillText(`DPR:     ${this.dpr.toFixed(2)}x`, x + 14, y + 70);
      ctx.fillText(`Angle:   ${((this.payload.angle * 180) / Math.PI).toFixed(1)}°`, x + 14, y + 88);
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
