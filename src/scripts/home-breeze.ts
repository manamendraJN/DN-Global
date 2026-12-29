/**
 * The AC stays on while you read the page: its air drifts behind the sections under the hero (HomeBreeze.astro).
 * It moves while the visitor scrolls and comes to rest within 5 seconds, so it never distracts from reading.
 */
const canvas = document.querySelector<HTMLCanvasElement>("[data-breeze]");
const hero = document.querySelector<HTMLElement>("[data-scene]");
if (canvas && hero && hero.dataset.mode === "scroll") init(canvas, hero);

function init(canvas: HTMLCanvasElement, hero: HTMLElement) {
  let draw: Awaited<ReturnType<typeof import("./ac-3d").createBreeze>> = null;
  let asked = false, running = false, odd = false, last = 0, lastY = scrollY, flow = 5, energy = 0;

  const start = async () => {
    asked = true;
    draw = await (await import("./ac-3d")).createBreeze(canvas);
    wake();
  };
  /** The air fades in below the edge of the hero, so there is no visible line */
  const FADE = 260;
  const edge = () => Math.max(-FADE, Math.round(hero.getBoundingClientRect().bottom));
  let masked = NaN;
  const mask = (y: number) => {
    if (y === masked) return;
    masked = y;
    const image = y > -FADE ? `linear-gradient(transparent ${y}px, #000 ${y + FADE}px)` : "none";
    canvas.style.setProperty("mask-image", image);
    canvas.style.setProperty("-webkit-mask-image", image);
  };

  const tick = (time: number) => {
    if ((odd = !odd)) return void requestAnimationFrame(tick); // half the frames are enough for something this soft
    const dt = Math.min(0.05, Math.max(0.001, (time - last) / 1000)), top = edge();
    last = time;
    flow += dt * 0.55 * energy * energy * (3 - 2 * energy) + Math.min(60, Math.abs(scrollY - lastY)) * 0.0008;
    lastY = scrollY;
    energy = Math.max(0, energy - dt / 4.5);
    draw?.(canvas.clientWidth, canvas.clientHeight, flow, [0.5, 0.76, 0.93, 0.42]);
    mask(top);
    if (draw && top < innerHeight && energy > 0) requestAnimationFrame(tick);
    else running = false;
  };
  const wake = () => {
    if (running || !draw) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(tick);
  };

  addEventListener("scroll", () => {
    if (!asked && hero.getBoundingClientRect().bottom < innerHeight * 2) void start().catch(() => {});
    if (edge() >= innerHeight) return;
    energy = 1;
    wake();
  }, { passive: true });
  addEventListener("resize", wake);
  canvas.addEventListener("webglcontextlost", () => (draw = null));
}
