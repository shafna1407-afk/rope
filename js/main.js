(function (global) {
  "use strict";

  const { CONFIG, InputManager, Game } = global.RopeGame;

  function formatTimer(seconds) {
    const total = Math.max(0, Math.floor(seconds));
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function init() {
    const stage = document.getElementById("stage");
    const canvasFrame = document.getElementById("canvas-frame");
    const canvas = document.getElementById("game-canvas");

    const levelEl = document.getElementById("level-value");
    const scoreEl = document.getElementById("score-value");
    const timerEl = document.getElementById("timer-value");
    const statusEl = document.getElementById("status-value");
    const pointerEl = document.getElementById("pointer-readout");

    const btnRestart = document.getElementById("btn-restart");
    const btnPause = document.getElementById("btn-pause");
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
      levelEl.textContent = String(game.level);
      scoreEl.textContent = String(game.score);
      timerEl.textContent = formatTimer(game.timer);

      statusEl.textContent = game.paused ? "Paused" : "Running";
      statusEl.classList.toggle("is-paused", game.paused);
      statusEl.classList.toggle("is-running", !game.paused);

      btnPause.textContent = game.paused ? "Resume" : "Pause";
      btnDebug.classList.toggle("is-active", game.showDebug);

      if (input.pointer.inside) {
        const px = Math.round(input.pointer.x);
        const py = Math.round(input.pointer.y);
        pointerEl.textContent = `Pointer: (${px}, ${py})`;
      } else {
        pointerEl.textContent = "Pointer: —";
      }
    }

    btnRestart.addEventListener("click", () => {
      game.restart();
      syncHud();
    });

    btnPause.addEventListener("click", () => {
      game.togglePause();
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
        game.restart();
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
