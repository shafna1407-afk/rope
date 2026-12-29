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
      ceilingY: 84,
      floorY: 646,
    }),
    loop: Object.freeze({
      fixedStep: 1 / 60,
      maxDelta: 0.05,
      maxSubSteps: 5,
    }),
    colors: Object.freeze({
      background: "#0a0f16",
      backgroundCenter: "#121d2b",
      vignette: "rgba(3, 6, 12, 0.48)",
      gridMinor: "rgba(148, 163, 184, 0.055)",
      gridMajor: "rgba(148, 163, 184, 0.12)",
      border: "rgba(56, 189, 248, 0.24)",
      beamFill: "#1b2636",
      beamHighlight: "#2c3d55",
      beamShadow: "#0f1722",
      bolt: "#475569",
      floorFill: "#16202e",
      floorTop: "#2b3b52",
      anchor: "#38bdf8",
      anchorRing: "rgba(56, 189, 248, 0.2)",
      ropeBase: "#d6b27c",
      ropeHighlight: "#efd3a2",
      ropeShadow: "#8a6838",
      payloadFill: "#1e2c3f",
      payloadStroke: "#38bdf8",
      payloadGlow: "rgba(56, 189, 248, 0.18)",
      goalCore: "#34d399",
      goalGlow: "rgba(52, 211, 153, 0.22)",
      reticle: "rgba(56, 189, 248, 0.72)",
      textPrimary: "#e6edf3",
      textSecondary: "#8b9bb0",
      pausedOverlay: "rgba(10, 15, 22, 0.6)",
      debugText: "#7dd3fc",
      debugBg: "rgba(13, 17, 23, 0.85)",
      warning: "#fbbf24",
    }),
  });
})(window);
