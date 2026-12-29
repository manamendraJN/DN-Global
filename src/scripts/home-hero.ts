/**
 * Moves the Home page scene (src/components/home/HomeHero.astro).
 * One number decides where everything is: t, the distance scrolled in screens. Everything moves evenly with it, at one
 * speed: no pauses, no speed limits, and nothing travels on after the visitor stops.
 * The AC is off at the top of the page. Scrolling switches it on like a real one: display, flap, then air. Back at the
 * top it switches off. The loop rests when the AC is off or out of view and nothing else moves.
 */
import type { Ac } from "./ac-3d";

const $ = <T extends Element = HTMLElement>(root: ParentNode, sel: string) => root.querySelector<T>(sel)!;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** How far a value is between a and b, from 0 to 1 */
const seg = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** The AC is in view for the first two screens of scrolling, long enough that a quick flick still ends on the running AC */
const PASS = 2.1;
/** The first service is in place after this many screens, and the others follow at an even distance */
const FIRST = 2.2, EACH = 0.8;
/** -1 before the first service, then 0, 1, 2, 3. An even movement all the way */
const stepAt = (t: number) => clamp((t - FIRST) / EACH, -1.6, 3);

const hero = document.querySelector<HTMLElement>("[data-scene]");
if (hero) init(hero);

function init(root: HTMLElement) {
  const html = document.documentElement;
  const header = document.querySelector<HTMLElement>("[data-header]");
  const cards = [...root.querySelectorAll<HTMLElement>("[data-card]")];
  const says = cards.map((c) => c.querySelector<HTMLElement>("[data-say]")!);
  const keys = [...root.querySelectorAll<HTMLButtonElement>("[data-key]")];
  const lcd = $(root, "[data-lcd]");
  const lcdName = $(root, "[data-lcd-name]");
  const lcdPrice = $(root, "[data-lcd-price]");
  const wa = $<HTMLAnchorElement>(root, "[data-remote-wa]");
  const waText = $(root, "[data-remote-cta]");
  const said = $(root, "[data-live]");
  let active = 0;

  const show = (i: number) => {
    if (i === active) return;
    active = i;
    const d = keys[i].dataset;
    keys.forEach((k, n) => k.setAttribute("aria-pressed", String(n === i)));
    lcdName.textContent = d.name!;
    lcdPrice.textContent = d.price!;
    waText.textContent = d.cta!;
    wa.href = d.wa!;
    lcd.classList.add("is-changing");
    requestAnimationFrame(() => requestAnimationFrame(() => lcd.classList.remove("is-changing")));
    cards.forEach((c, n) => c.classList.toggle("is-on", n === i));
  };
  const announce = (i: number) => (said.textContent = `${keys[i].dataset.name}. ${keys[i].dataset.price}`);

  /* ---------- No scroll story: the remote just changes the service ---------- */
  if (root.dataset.mode !== "scroll") {
    keys.forEach((k, i) => k.addEventListener("click", () => (show(i), announce(i))));
    const tone = () => header?.toggleAttribute("data-dark", root.getBoundingClientRect().bottom > 68);
    tone();
    addEventListener("scroll", tone, { passive: true });
    return;
  }

  const stage = $(root, "[data-stage]");
  const world = $(root, "[data-world]");
  const intro = $(root, "[data-intro]");
  const ac = $(root, "[data-ac]");
  const remote = $(root, "[data-remote]");
  const warm = $(root, "[data-warm]");
  const cool = $(root, "[data-cool]");
  const slats = [...$(root, "[data-slats]").children] as HTMLElement[];
  const wide = matchMedia("(min-width: 1024px)");

  let W = 0, H = 0, length = 1, desktop = wide.matches;
  let acX = 0, acY = 0, acW = 0, acH = 0;
  const measure = () => {
    desktop = wide.matches;
    W = stage.clientWidth;
    H = stage.clientHeight;
    length = root.offsetHeight / H - 1;
    acW = ac.offsetWidth;
    acX = ac.offsetLeft + acW / 2;
    acH = ac.offsetHeight;
    acY = ac.offsetTop + acH / 2;
    fit3d();
  };

  /* ---------- The live 3D AC ---------- */
  const live3d = $<HTMLCanvasElement>(root, "[data-live-ac]");
  let unit: Ac | null = null;
  const sharp = Math.min(devicePixelRatio || 1, 1.5);
  let airOnly = false;
  /** Share of the canvas in use. Resizing a canvas stops the page for a moment, so less detail means a smaller part, enlarged */
  let detail = 1, part = 0;
  const fit3d = () => unit?.size(W, H, sharp);
  const start3d = async () => {
    const { createAc } = await import("./ac-3d");
    unit = await createAc(live3d, live3d.dataset.model!);
    if (!unit) return;
    fit3d();
    wake();
  };
  // A phone may drop the 3D while the visitor is in another app: show the picture, then start again
  live3d.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    unit = null;
    wake();
  });
  live3d.addEventListener("webglcontextrestored", () => load3d());
  const load3d = () => void start3d().catch(() => {}); // without the model, the picture stays
  /* ---------- The machine: display, flap, fan, air. Always in the order of a real AC ---------- */
  let power = false;
  /** led, flap, fan speed and room go from 0 to 1. Air fills the way between `from` and `to`. */
  const run = { led: 0, flap: 0, speed: 0, room: 0, from: 0, to: 0, fan: 0, swing: 0, flow: 0 };
  const live = (dt: number) => {
    const on = power, step = (v: number, up: boolean, seconds: number) => clamp(v + (up ? dt : -dt) / seconds);
    run.led = step(run.led, on, 0.2);
    // Switched off: the last air leaves first, then the flap closes
    if (on || run.from > 0.5 || run.to === 0) run.flap = step(run.flap, on, 0.55);
    const blow = on && run.flap > 0.55;
    run.speed = step(run.speed, blow, 0.6);
    if (run.from > 0 || (!on && run.to > 0)) {
      run.from += dt / 0.55;
      if (run.from >= run.to) run.from = run.to = 0;
    } else if (blow) run.to = step(run.to, true, 0.75);
    run.room = step(run.room, blow, 2.6);
    run.fan += dt * run.speed * 12;
    run.swing += dt * run.speed * 0.7;
    run.flow += dt * Math.max(run.speed, 0.4) * 0.62;
  };
  /** However fast the visitor scrolls, the AC is never behind the scroll position */
  const keepUp = (t: number) => {
    if (!power || t < 0.05) return;
    if (run.from > 0) run.from = 0;
    run.led = Math.max(run.led, seg(t, 0.03, 0.1));
    run.flap = Math.max(run.flap, seg(t, 0.05, 0.6));
    run.speed = Math.max(run.speed, seg(t, 0.3, 0.8));
    run.to = Math.max(run.to, seg(t, 0.35, 1));
    run.room = Math.max(run.room, seg(t, 0.35, 1.6));
  };
  /** 1 after every scroll, then runs out in 4.5 seconds */
  let energy = 0;
  const busy = () => (now >= PASS ? energy > 0 : power || run.led + run.flap + run.to + run.room > 0);

  /* ---------- One frame of the scene ---------- */
  const written = new WeakMap<HTMLElement, Record<string, string>>();
  /** Sets a style only when its value has changed, which keeps slow phones smooth */
  const put = (el: HTMLElement, name: string, value: string) => {
    let old = written.get(el);
    if (!old) written.set(el, (old = {}));
    if (old[name] !== value) el.style.setProperty(name, (old[name] = value));
  };
  const place = (el: HTMLElement, x: number, y: number, z: number, rot = "") =>
    put(el, "transform", `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,${z.toFixed(2)}px)${rot}`);
  /** Shows or hides an element, and says whether it can be seen */
  const see = (el: HTMLElement, opacity: number, usable: boolean) => {
    const seen = opacity > 0.01;
    put(el, "visibility", seen ? "visible" : "hidden");
    if (seen) put(el, "opacity", opacity.toFixed(3));
    if (el.inert === usable) el.inert = !usable;
    return seen;
  };

  /**
   * Like see(), but a card that is out of the story stays drawn, far too faint to notice. Then its photo and text are
   * ready before they are needed, and nothing has to be drawn for the first time in the middle of a scroll.
   */
  let warmed = 0;
  const seeCard = (i: number, opacity: number, usable: boolean) => {
    if (opacity > 0.01 || i >= warmed) return see(cards[i], opacity, usable);
    put(cards[i], "visibility", "visible");
    put(cards[i], "opacity", "0.001");
    if (!cards[i].inert) cards[i].inert = true;
    put(says[i], "opacity", "0.01");
    place(cards[i], 0, 0, 0);
    return false;
  };

  const render = (t: number, exit: number, mx: number, my: number) => {
    // Camera sway follows the mouse a little: near things move more than far things
    put(world, "perspective-origin", `${(50 + mx * 5).toFixed(2)}% ${((desktop ? 44 : 46) + my * 4).toFixed(2)}%`);

    /** How far the camera is past the AC, from 0 to 1 */
    const a = seg(t, 0, PASS);

    // The room goes from warm to cool: a little when the AC runs, fully as you move on
    const chill = Math.max(run.room * 0.6, seg(a, 0.04, 0.75));
    see(warm, 1 - chill, true);
    put(cool, "opacity", Math.max(run.room * 0.3, seg(a, 0.15, 0.95)).toFixed(3));

    // AC: the camera flies under it
    const glide = 0.5 * a + 0.5 * smooth(a);
    if (unit) {
      const gone = a === 1;
      if (gone !== airOnly) {
        // Soft air alone needs far fewer pixels, and it belongs behind the service cards
        airOnly = gone;
        put(live3d, "z-index", gone ? "-1" : "1");
      }
      const share = gone ? Math.min(detail, 0.6 / sharp) : detail;
      if (share !== part) {
        part = share;
        put(live3d, "transform", share < 1 ? `scale(${1 / share})` : "none");
      }
      // The air is faint for a moment as the AC passes overhead, then flows on quietly behind the services
      const strength = mix(mix(desktop ? 1 : 0.85, 0.35, seg(a, 0.7, 1)), 0.9, seg(t, PASS, PASS + 0.5)) * (1 - seg(exit, 0.3, 0.7));
      unit.draw({
        x: mix(acX, W / 2, glide) - acW / 2,
        y: mix(acY, -acH * (desktop ? 0.95 : 0.9), Math.pow(a, 1.5)) - acH / 2,
        w: acW,
        h: acH,
        yaw: mix(0.3, -0.02, glide) - mx * 0.07,
        tilt: mix(-0.13, -0.74, glide) + my * 0.04,
        far: mix(13, 6.2, a),
        cool: chill,
        flap: smooth(run.flap),
        led: run.led,
        fan: run.fan,
        vane: 0.3 * Math.sin(run.swing),
        from: run.from,
        to: run.to,
        flow: run.flow,
        spread: smooth(seg(a, 0.1, 0.75)),
      }, strength, gone, part);
      put(ac, "visibility", "hidden");
    } else {
      if (see(ac, 1 - seg(a, 0.85, 1), false)) place(ac, mix(0, W / 2 - acX, glide), -glide * a * H * (desktop ? 0.6 : 0.42), 620 * Math.pow(a, 1.7));
    }

    // Headline: the camera moves past it
    const k = seg(a, 0, 0.7);
    const introSee = 1 - seg(a, 0.25, 0.52);
    if (see(intro, introSee, introSee > 0.5)) place(intro, -W * 0.24 * k + mx * -4, H * 0.1 * k, 520 * k);

    // Services arrive from the distance, stop, then pass on the left
    const step = stepAt(t), near = seg(t, FIRST - 1, FIRST - 0.6);
    cards.forEach((c, i) => {
      const d = i - step;
      if (d >= 0) {
        if (!seeCard(i, near * (d < 1 ? 1 - 0.55 * d : 0.45 * (1 - seg(d, 1, 1.7))), d < 0.3 && near > 0.9)) return;
        put(says[i], "opacity", (1 - seg(d, 0.3, 0.75)).toFixed(2)); // text shows once the card is close
        place(c, W * (desktop ? 0.44 : 0.3) * d + mx * -8, -H * (desktop ? 0.3 : 0.16) * d + my * -5, -1700 * d, ` rotateY(${(-14 * Math.min(d, 1) + mx * 2).toFixed(2)}deg)`);
      } else {
        if (!seeCard(i, 1 - seg(-d, 0.18, desktop ? 0.6 : 0.5), d > -0.3)) return;
        put(says[i], "opacity", "1.00");
        place(c, W * 0.62 * d, H * 0.05 * -d, -640 * d, ` rotateY(${(-26 * d).toFixed(2)}deg)`);
      }
    });

    // Remote: picked up, turned to face you, and nudged with every press
    const r = desktop ? seg(a, 0.15, 0.95) : seg(a, 0.45, 0.8), rest = 1 - r;
    const nudge = Math.sin(Math.PI * clamp(step - Math.floor(step))) * (step > 0 ? 1 : 0);
    if (desktop) place(remote, 26 * rest + mx * 10, H * 0.42 * rest + my * 7, 110 * rest + nudge * 30, ` rotateX(${(24 * rest - my * 3).toFixed(2)}deg) rotateY(${(-27 * rest + mx * 6 - nudge * 9).toFixed(2)}deg) rotateZ(${(8 * rest).toFixed(2)}deg)`);
    // Phones: before its turn it waits in place, too faint to notice, so the graphics chip has its shadows ready in time
    const away = !desktop && r <= 0.02;
    if (!desktop) place(remote, 0, away ? 0 : H * 0.62 * rest, 0, away ? "" : ` rotateX(${(38 * rest).toFixed(2)}deg)`);
    put(remote, "visibility", away && !warmed ? "hidden" : "visible");
    put(remote, "opacity", away ? "0.001" : "1");
    if (remote.inert !== away) remote.inert = away;
    if (t > FIRST - EACH) show(clamp(Math.round(step), 0, 3));
    html.toggleAttribute("data-remote-on", !desktop && r > 0.35 && exit < 0.45);

    // Louvre blades close from the bottom and become the next section
    slats.forEach((s, i) => {
      const n = slats.length - 1 - i, shut = smooth(seg(exit, 0.14 + n * 0.08, 0.42 + n * 0.08));
      put(s, "visibility", shut > 0 ? "visible" : "hidden");
      if (shut > 0) put(s, "transform", `rotateX(${(90 - 90 * shut).toFixed(1)}deg)`);
    });
    header?.toggleAttribute("data-dark", exit < 0.5);
  };

  /* ---------- The loop: follows the scroll position closely, then stops ---------- */
  let resting = false;
  let now = NaN, nowExit = 0, mx = 0, my = 0, tx = 0, ty = 0, last = 0, running = false;
  /** Pixels scrolled since the top of the scene */
  const target = () => -root.getBoundingClientRect().top;
  let slow = 16, skip = false;
  const tick = (time: number) => {
    // Only the steady air is moving: every second frame is enough, and saves battery
    if ((skip = !skip && resting && run.to === 1)) return void requestAnimationFrame(tick);
    const dt = clamp((time - last) / 1000, 0.001, 0.05);
    last = time;
    const y = target(), t = clamp(y / H, 0, length), e = clamp(y / H - length);
    if (y > 28) power = true;
    else if (y < 10) power = false; // the gap keeps it from flickering
    if (Number.isNaN(now)) ((now = t), (nowExit = e));
    // Just enough softening to turn the steps of a mouse wheel into one movement
    const f = 1 - Math.exp(-dt * 16);
    now += (t - now) * f;
    nowExit += (e - nowExit) * f;
    mx += (tx - mx) * f * 0.3;
    my += (ty - my) * f * 0.3;
    const settled = Math.abs(t - now) < 0.0005 && Math.abs(e - nowExit) < 0.001 && Math.abs(tx - mx) + Math.abs(ty - my) < 0.004;
    resting = settled;
    if (unit) {
      if (now < PASS) (live(dt), keepUp(now));
      else {
        // Out of view but still on. Its air moves while you scroll and comes to rest a few seconds later.
        Object.assign(run, { led: 1, flap: 1, speed: 1, room: 1, from: 0, to: 1 });
        run.flow += dt * 0.62 * smooth(energy);
      }
      energy = clamp(energy - dt / 4.5);
      // On slow phones, draw the AC with fewer pixels so it stays smooth
      if (!(resting && run.to === 1)) slow += (dt * 1000 - slow) * 0.06;
      if (slow > 27 && sharp * detail > 1 && now < PASS) {
        detail *= 0.8;
        slow = 16;
      }
    }
    if (settled) ((now = t), (nowExit = e));
    render(now, nowExit, mx, my);
    if (settled && !(unit && busy())) running = false;
    else requestAnimationFrame(tick);
  };
  const wake = () => {
    if (running) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(tick);
  };

  const goTo = (i: number) => scrollTo({ top: root.getBoundingClientRect().top + scrollY + (FIRST + EACH * i) * H, behavior: "smooth" });
  keys.forEach((k, i) => k.addEventListener("click", () => (goTo(i), announce(i))));
  // Keyboard users who tab to the remote early are taken to it
  remote.addEventListener("focusin", (e) => {
    if (now < PASS && (e.target as HTMLElement).matches(":focus-visible")) goTo(0);
  });

  const ready = () => {
    if (root.hasAttribute("data-ready")) return;
    root.setAttribute("data-ready", "");
    load3d();
    wake();
    // Prepare the cards one by one, while the visitor is still reading the first screen
    void (async () => {
      for (const c of cards) {
        await c.querySelector("img")?.decode().catch(() => {});
        warmed++;
        wake();
        await new Promise((done) => setTimeout(done, 120));
      }
    })();
  };
  const idle = () => ("requestIdleCallback" in window ? requestIdleCallback(ready, { timeout: 1500 }) : setTimeout(ready, 300));
  if (document.readyState === "complete") idle();
  else addEventListener("load", idle, { once: true });

  addEventListener("scroll", () => {
    if (scrollY > 4) ready();
    energy = 1;
    if (root.getBoundingClientRect().bottom > -200 || nowExit < 1) wake();
  }, { passive: true });
  // Phones send "resize" when the address bar hides. The scene keeps its size then, so there is nothing to do
  addEventListener("resize", () => {
    if (stage.clientWidth === W && stage.clientHeight === H) return;
    measure();
    wake();
  });
  if (matchMedia("(hover: hover) and (pointer: fine)").matches)
    stage.addEventListener("pointermove", (e) => {
      tx = (e.clientX / W) * 2 - 1;
      ty = (e.clientY / H) * 2 - 1;
      wake();
    }, { passive: true });

  measure();
  wake();
}
