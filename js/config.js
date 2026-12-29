(function (global) {
  "use strict";

  const RopeGame = (global.RopeGame = global.RopeGame || {});

  RopeGame.CONFIG = Object.freeze({
    title: "G0404: Rope Physics",
    world: Object.freeze({
      width: 1280,
      height: 720,
      padding: 40,
      gridMinor: 40,
      gridMajor: 160,
    }),
    loop: Object.freeze({
      fixedStep: 1 / 60,
      maxDelta: 0.05,
      maxSubSteps: 5,
    }),
    colors: Object.freeze({
      background: "#0b1016",
      backgroundCenter: "#111a26",
      gridMinor: "rgba(148, 163, 184, 0.06)",
      gridMajor: "rgba(148, 163, 184, 0.13)",
      border: "rgba(56, 189, 248, 0.28)",
      anchor: "#38bdf8",
      anchorRing: "rgba(56, 189, 248, 0.22)",
      lineGuide: "rgba(148, 163, 184, 0.32)",
      reticle: "rgba(56, 189, 248, 0.75)",
      textPrimary: "#e6edf3",
      textSecondary: "#8b9bb0",
      pausedOverlay: "rgba(11, 16, 22, 0.58)",
      debugText: "#7dd3fc",
      debugBg: "rgba(13, 17, 23, 0.82)",
      warning: "#fbbf24",
    }),
  });
})(window);
