(function (global) {
  "use strict";

  const { CONFIG, InputManager, Game } = global.RopeGame;

  function init() {
    const stage = document.getElementById("stage");
    const canvasFrame = document.getElementById("canvas-frame");
    const canvas = document.getElementById("game-canvas");

    const statusEl = document.getElementById("status-value");
    const fpsEl = document.getElementById("fps-value");
    const timeEl = document.getElementById("time-value");
    const pointerEl = document.getElementById("pointer-readout");

    const btnPause = document.getElementById("btn-pause");
    const btnReset = document.getElementById("btn-reset");
    const btnDebug = document.getElementById("btn-debug");

    const input = new InputManager(canvas, CONFIG.world.width, CONFIG.world.height);
    const game = new Game(canvas, input, CONFIG);

    const aspectRatio = CONFIG.world.width / CONFIG.world.height;

    function fitCanvasToStage() {
      const style = global.getComputedStyle(stage);
      const padX = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
      const padY = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
      const availW = Math.max(100, stage.clientWidth - padX);
      const availH = Math.max(100, stage.clientHeight - padY);

      let targetW = availW;
      let targetH = targetW / aspectRatio;

      if (targetH > availH) {
        targetH = availH;
        targetW = targetH * aspectRatio;
      }

      targetW = Math.floor(targetW);
      targetH = Math.floor(targetH);

      canvasFrame.style.width = `${targetW}px`;
      canvasFrame.style.height = `${targetH}px`;
      game.resize(targetW, targetH);
    }

    function syncHud() {
      statusEl.textContent = game.paused ? "Paused" : "Running";
      statusEl.classList.toggle("is-paused", game.paused);
      statusEl.classList.toggle("is-running", !game.paused);

      btnPause.textContent = game.paused ? "Resume" : "Pause";
      btnDebug.classList.toggle("is-active", game.showDebug);

      fpsEl.textContent = String(game.fps);
      timeEl.textContent = `${game.elapsedTime.toFixed(1)}s`;

      if (input.pointer.inside) {
        const px = Math.round(input.pointer.x);
        const py = Math.round(input.pointer.y);
        pointerEl.textContent = `Pointer: (${px}, ${py})`;
      } else {
        pointerEl.textContent = "Pointer: —";
      }
    }

    btnPause.addEventListener("click", () => {
      game.togglePause();
      syncHud();
    });

    btnReset.addEventListener("click", () => {
      game.reset();
      syncHud();
    });

    btnDebug.addEventListener("click", () => {
      game.toggleDebug();
      syncHud();
    });

    global.addEventListener("keydown", (e) => {
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) {
        return;
      }

      if (e.code === "Space" || e.code === "KeyP") {
        e.preventDefault();
        game.togglePause();
        syncHud();
      } else if (e.code === "KeyR") {
        game.reset();
        syncHud();
      } else if (e.code === "KeyD") {
        game.toggleDebug();
        syncHud();
      }
    });

    if (typeof ResizeObserver === "function") {
      const resizeObserver = new ResizeObserver(fitCanvasToStage);
      resizeObserver.observe(stage);
    }
    global.addEventListener("resize", fitCanvasToStage);

    fitCanvasToStage();
    syncHud();

    let lastTimestamp = performance.now();
    let hudUpdateTimer = 0;

    function loop(timestamp) {
      const delta = (timestamp - lastTimestamp) / 1000;
      lastTimestamp = timestamp;

      game.step(delta);

      hudUpdateTimer += delta;
      if (hudUpdateTimer >= 0.08) {
        syncHud();
        hudUpdateTimer = 0;
      }

      global.requestAnimationFrame(loop);
    }

    global.requestAnimationFrame(loop);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
