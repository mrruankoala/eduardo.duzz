const prefersReducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
);

const stage = document.querySelector(".bg-stage");
const dvdStage = document.querySelector(".dvd-stage");
const dvdBounce = dvdStage?.querySelector(".dvd-bounce");

const ORBIT_CONFIG = {
  maxScrollOffset: 72,
  maxShift: 10,
  smooth: 0.4,
  speed: 0.018,
  centerX: 0.5,
  centerY: 0.42,
  radiusX: 0.32,
  radiusY: 0.22,
  freqRatio: 1.4,
};

let rafId = null;
let orbitPhase = 0;
let lastHue = Math.floor(Math.random() * 360);

const orbitCurrent = {
  x: ORBIT_CONFIG.centerX,
  y: ORBIT_CONFIG.centerY,
};

const SPEED_RANGE = { min: 1.15, max: 2.35 };

const randSignedSpeed = () => {
  const mag =
    SPEED_RANGE.min + Math.random() * (SPEED_RANGE.max - SPEED_RANGE.min);
  return mag * (Math.random() < 0.5 ? -1 : 1);
};

const clampSpeed = (v, sign) =>
  sign * Math.min(SPEED_RANGE.max, Math.max(SPEED_RANGE.min, Math.abs(v)));

const dvdState = {
  x: Math.max(0, (window.innerWidth - (dvdStage?.offsetWidth || 112)) / 2),
  y: Math.max(0, (window.innerHeight - (dvdStage?.offsetHeight || 112)) / 2),
  vx: randSignedSpeed(),
  vy: randSignedSpeed(),
};

const randomColor = () => {
  lastHue = (lastHue + 95 + Math.floor(Math.random() * 140)) % 360;
  const sat = 78 + Math.floor(Math.random() * 20);
  const light = 58 + Math.floor(Math.random() * 18);
  return {
    color: `hsl(${lastHue} ${sat}% ${light}%)`,
    glow: `hsla(${lastHue} ${sat}% ${light}% / 0.42)`,
  };
};

const applyDvdColor = () => {
  if (!dvdStage || !dvdBounce) return;
  const { color, glow } = randomColor();
  dvdBounce.style.setProperty("--dvd-color", color);
  dvdStage.style.setProperty("--dvd-glow", glow);
};

const buildLumaMask = (el) => {
  const src = el?.dataset.dvdSrc;
  if (!src) return;
  const img = new Image();
  img.decoding = "async";
  img.onload = () => {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth || 256;
      canvas.height = img.naturalHeight || 256;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;

      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const { data } = imageData;

      for (let i = 0; i < data.length; i += 4) {
        const luma =
          0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        const alpha = Math.max(0, Math.min(255, (255 - luma) * 2));
        data[i] = 255;
        data[i + 1] = 255;
        data[i + 2] = 255;
        data[i + 3] = alpha;
      }

      ctx.putImageData(imageData, 0, 0);
      const maskUrl = `url("${canvas.toDataURL("image/png")}")`;
      el.style.setProperty("-webkit-mask-image", maskUrl);
      el.style.setProperty("mask-image", maskUrl);
    } catch {
      // Mantém --dvd-mask do CSS/HTML em caso de restrição de origem
    }
  };
  img.src = src;
};

const applyReducedState = () => {
  if (stage) {
    stage.style.setProperty("--bg-parallax", "0px");
    stage.style.setProperty("--orbit-tx", "0px");
    stage.style.setProperty("--orbit-ty", "0px");
    stage.style.setProperty("--orbit-strength", "0");
  }
  if (dvdStage) {
    dvdStage.style.transform = "translate3d(0, 0, 0)";
  }
};

const stopLoop = () => {
  if (rafId !== null) {
    window.cancelAnimationFrame(rafId);
    rafId = null;
  }
};

const updateStage = () => {
  if (!stage) return;
  orbitPhase += ORBIT_CONFIG.speed;

  const targetX =
    ORBIT_CONFIG.centerX + Math.cos(orbitPhase) * ORBIT_CONFIG.radiusX;
  const targetY =
    ORBIT_CONFIG.centerY +
    Math.sin(orbitPhase * ORBIT_CONFIG.freqRatio) * ORBIT_CONFIG.radiusY;

  orbitCurrent.x += (targetX - orbitCurrent.x) * ORBIT_CONFIG.smooth;
  orbitCurrent.y += (targetY - orbitCurrent.y) * ORBIT_CONFIG.smooth;

  const scrollOffset = Math.max(
    -ORBIT_CONFIG.maxScrollOffset,
    Math.min(0, window.scrollY * -0.14),
  );

  const tx = (0.5 - orbitCurrent.x) * ORBIT_CONFIG.maxShift * 2;
  const ty = (0.5 - orbitCurrent.y) * ORBIT_CONFIG.maxShift * 1.4;

  stage.style.setProperty("--bg-parallax", `${scrollOffset.toFixed(1)}px`);
  stage.style.setProperty("--orbit-x", `${(orbitCurrent.x * 100).toFixed(2)}%`);
  stage.style.setProperty("--orbit-y", `${(orbitCurrent.y * 100).toFixed(2)}%`);
  stage.style.setProperty("--orbit-tx", `${tx.toFixed(1)}px`);
  stage.style.setProperty("--orbit-ty", `${ty.toFixed(1)}px`);
  stage.style.setProperty("--orbit-strength", "1");
};

const clampDvdBounds = () => {
  if (!dvdStage) return;
  const maxX = Math.max(0, window.innerWidth - dvdStage.offsetWidth);
  const maxY = Math.max(0, window.innerHeight - dvdStage.offsetHeight);
  dvdState.x = Math.min(maxX, Math.max(0, dvdState.x));
  dvdState.y = Math.min(maxY, Math.max(0, dvdState.y));
};

const updateDvd = () => {
  if (!dvdStage || !dvdBounce) return;
  const maxX = Math.max(0, window.innerWidth - dvdStage.offsetWidth);
  const maxY = Math.max(0, window.innerHeight - dvdStage.offsetHeight);

  dvdState.x += dvdState.vx;
  dvdState.y += dvdState.vy;

  let hit = false;

  if (dvdState.x <= 0) {
    dvdState.x = 0;
    dvdState.vx = clampSpeed(dvdState.vx * (0.85 + Math.random() * 0.35), 1);
    hit = true;
  } else if (maxX > 0 && dvdState.x >= maxX) {
    dvdState.x = maxX;
    dvdState.vx = clampSpeed(dvdState.vx * (0.85 + Math.random() * 0.35), -1);
    hit = true;
  }

  if (dvdState.y <= 0) {
    dvdState.y = 0;
    dvdState.vy = clampSpeed(dvdState.vy * (0.85 + Math.random() * 0.35), 1);
    hit = true;
  } else if (maxY > 0 && dvdState.y >= maxY) {
    dvdState.y = maxY;
    dvdState.vy = clampSpeed(dvdState.vy * (0.85 + Math.random() * 0.35), -1);
    hit = true;
  }

  if (hit) applyDvdColor();
  dvdStage.style.transform = `translate3d(${dvdState.x.toFixed(1)}px, ${dvdState.y.toFixed(1)}px, 0)`;
};

const tick = () => {
  rafId = null;
  if (document.hidden || prefersReducedMotion.matches) {
    applyReducedState();
    return;
  }
  updateStage();
  updateDvd();
  rafId = window.requestAnimationFrame(tick);
};

const scheduleFrame = () => {
  if (rafId === null && !document.hidden && !prefersReducedMotion.matches) {
    rafId = window.requestAnimationFrame(tick);
  }
};

applyDvdColor();
buildLumaMask(dvdBounce);

window.addEventListener("scroll", scheduleFrame, { passive: true });
window.addEventListener("resize", clampDvdBounds, { passive: true });

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    stopLoop();
  } else if (prefersReducedMotion.matches) {
    applyReducedState();
  } else {
    scheduleFrame();
  }
});

prefersReducedMotion.addEventListener("change", () => {
  orbitCurrent.x = ORBIT_CONFIG.centerX;
  orbitCurrent.y = ORBIT_CONFIG.centerY;
  if (prefersReducedMotion.matches) {
    stopLoop();
    applyReducedState();
  } else {
    scheduleFrame();
  }
});

if (prefersReducedMotion.matches) {
  applyReducedState();
} else {
  scheduleFrame();
}
