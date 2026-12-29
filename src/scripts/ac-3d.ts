/**
 * A small WebGL drawing of one thing: the air conditioner on the Home page. No 3D library is needed.
 * The shape comes from src/assets/hero/ac-model.bin (made by design/ac-model/build.mjs).
 * Light: soft studio lamps. The AC also puts a soft shadow on the wall, and cold air flows out of the duct over the flap.
 */
export interface AcView {
  /** Where the AC's picture frame sits on the canvas, in CSS pixels, when the camera is at its resting distance */
  x: number; y: number; w: number; h: number;
  /** Camera around the AC: turn, tilt (radians) and distance */
  yaw: number; tilt: number; far: number;
  /** 0 = warm room, 1 = cool room */
  cool: number;
  /** 0 to 1: flap open, temperature display lit */
  flap: number; led: number;
  /** Radians: how far the fan has turned, how far the air vanes point sideways */
  fan: number; vane: number;
  /** The cold air, along its way from the duct (0) to where it fades (1): it reaches `to` and has left `from`. No air when equal */
  from: number; to: number;
  /** How far the air has moved on */
  flow: number;
  /** 0 = the air sweeps across the room, 1 = the camera is below and the air opens to both sides */
  spread: number;
}

/** Shape of the picture frame the camera was set up for */
export const FRAME = 1400 / 660;
const FOV = (29.5 * Math.PI) / 180;
const FLAP_OPEN = 1.14;

/* ---------- Little bit of matrix maths (column by column, like WebGL wants it) ---------- */
type V3 = number[];
const sub = (a: V3, b: V3) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3) => a.map((v) => v / Math.hypot(...a));
const times = (a: number[], b: number[]) => {
  const o = new Array<number>(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
};
const lens = (fov: number, aspect: number, near: number, far: number) => {
  const f = 1 / Math.tan(fov / 2);
  return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0];
};
const look = (eye: V3, at: V3) => {
  const z = unit(sub(eye, at)), x = unit(cross([0, 1, 0], z)), y = cross(z, x);
  return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1];
};

/* ---------- Shaders ---------- */
const VERT = `#version 300 es
layout(location = 0) in vec3 aPos; layout(location = 1) in vec3 aNor; layout(location = 2) in uvec2 aInfo; layout(location = 3) in vec2 aAo;
uniform mat4 uView; uniform float uFlap, uFan, uVane;
out vec3 vP, vN; out vec2 vAo; flat out int vM;
vec2 spin(vec2 p, float a) { float s = sin(a), c = cos(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
void main() {
  vec3 p = aPos * (32767. / 6000.), n = aNor; int part = int(aInfo.y);
  if (part == 1) { vec2 o = vec2(-1.39, 1.); p.yz = spin(p.yz - o, uFlap) + o; n.yz = spin(n.yz, uFlap); }
  else if (part == 2) { vec2 o = vec2(-.4, .98); p.yz = spin(p.yz - o, uFan) + o; n.yz = spin(n.yz, uFan); }
  else if (part == 3) { vec2 o = vec2(round(p.x / .4875) * .4875, 1.25); p.xz = spin(p.xz - o, uVane) + o; n.xz = spin(n.xz, uVane); }
  vP = p; vN = n; vAo = aAo; vM = int(aInfo.x);
  gl_Position = uView * vec4(p, 1.);
}`;
const FRAG = `#version 300 es
precision highp float;
in vec3 vP, vN; in vec2 vAo; flat in int vM;
uniform vec3 uEye; uniform float uCool, uOpen, uLed;
out vec4 color;
const float PI = 3.14159;
struct Lamp { vec3 at, to; vec2 half_; vec3 light; };
float box(vec2 q, vec2 s, float soft) { vec2 d = smoothstep(s + soft, s - soft, abs(q)); return d.x * d.y; }
/* A flat studio lamp: soft light on the surface, plus its own reflection in the gloss */
void lamp(Lamp l, vec3 n, vec3 r, float rough, float ao, inout vec3 diff, inout vec3 spec) {
  vec3 z = normalize(l.at - l.to), x = normalize(cross(abs(z.y) > .99 ? vec3(0, 0, 1) : vec3(0, 1, 0), z)), y = cross(z, x), d = l.at - vP;
  float d2 = dot(d, d), area = 4. * l.half_.x * l.half_.y; vec3 w = d / sqrt(d2);
  diff += l.light * area * max(dot(n, w) * .85 + .15, 0.) * max(dot(z, w), 0.) / (d2 + area * .25) / PI * ao;
  float k = dot(r, z);
  if (k > .02) {
    vec3 h = r * (dot(d, z) / k) - d; float soft = .05 + rough * length(h + d) * .75;
    float dim = area / ((2. * l.half_.x + soft) * (2. * l.half_.y + soft));
    spec += l.light * box(vec2(dot(h, x), dot(h, y)), l.half_, soft) * min(1., dim * 1.4);
  }
}
vec3 film(vec3 c) { /* ACES film curve, so bright light rolls off softly */
  c = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777) * c;
  c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .4329510) + .238081);
  c = clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * c, 0., 1.);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c));
}
/* The temperature display: thin digits that shine through the white front */
float bar(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.)); }
float digit(vec2 p, int on) {
  vec2 s = vec2(.066, .124); float d = 9.;
  if ((on & 1) > 0) d = min(d, bar(p, vec2(-s.x, s.y), s));
  if ((on & 2) > 0) d = min(d, bar(p, vec2(s.x, .0), s));
  if ((on & 4) > 0) d = min(d, bar(p, vec2(s.x, -s.y), vec2(s.x, .0)));
  if ((on & 8) > 0) d = min(d, bar(p, -s, vec2(s.x, -s.y)));
  if ((on & 16) > 0) d = min(d, bar(p, -s, vec2(-s.x, .0)));
  if ((on & 32) > 0) d = min(d, bar(p, vec2(-s.x, .0), vec2(-s.x, s.y)));
  if ((on & 64) > 0) d = min(d, bar(p, vec2(-s.x, .0), vec2(s.x, .0)));
  return d;
}
void main() {
  vec3 v = normalize(uEye - vP), n = normalize(vN); if (dot(n, v) < 0. && vM > 1) n = -n;
  vec3 r = reflect(-v, n); float ao = mix(vAo.x, vAo.y, uOpen), nv = max(dot(n, v), 0.);
  vec3 base = vec3(.86, .875, .885); float rough = .17, gloss = .8, metal = 0.;
  if (vM == 2) { base = vec3(.03, .034, .04); rough = .5; gloss = .5; }
  else if (vM == 3) { base = vec3(.2, .215, .235); rough = .4; gloss = .7; }
  else if (vM == 4) { base = vec3(.62, .66, .7); rough = .5; metal = 1.; }

  /* The room: a little warmer before the AC has cooled it */
  vec3 tint = mix(vec3(1.06, 1., .93), vec3(.9, 1., 1.1), uCool);
  vec3 up = vec3(.2, .212, .235), down = vec3(.045, .058, .076);
  vec3 diff = mix(down, up, n.y * .5 + .5) * tint * ao, spec = mix(down, up * .7, smoothstep(-.6, .9, r.y)) * tint;
  lamp(Lamp(vec3(-6.5, 5.5, 10.), vec3(-.5, 0, 1.5), vec2(5., 2.4), vec3(2.05, 2.06, 2.08)), n, r, rough, ao, diff, spec);
  lamp(Lamp(vec3(0, 7., 4.5), vec3(0, 0, 1.2), vec2(6.5, 1.1), vec3(1.9, 1.95, 2.02)), n, r, rough, ao, diff, spec);
  lamp(Lamp(vec3(11., 1.5, 5.), vec3(2., 0, 1.4), vec2(1.2, 3.4), mix(vec3(1.5, 1.12, .82), vec3(.8, 1.12, 1.45), uCool)), n, r, rough, ao, diff, spec);
  lamp(Lamp(vec3(0, -8., 6.), vec3(0, -.6, 1.2), vec2(6., 2.), vec3(.24, .3, .38) * tint), n, r, rough, ao, diff, spec);

  float f = .04 + .96 * pow(1. - nv, 5.); vec3 F = mix(vec3(f), base, metal);
  vec3 c = base * diff * (1. - metal) * (1. - f * gloss) + spec * F * gloss * mix(ao, 1., .2);
  if (vM == 0) {
    float px = fwidth(vP.x) * .75; /* fine joints where the end pieces meet the front */
    c *= 1. - .5 * smoothstep(.009 + px, .009 - min(px, .008), abs(abs(vP.x) - 4.2)) * smoothstep(.1, .5, max(n.z, n.y)) * min(1., .012 / px);
    if (uLed > 0. && n.z > .7) {
      vec2 p = vP.xy - vec2(3.32, .02); p.x -= p.y * .1;
      float d = min(digit(p, 91), digit(p - vec2(.235, 0), 102)); d = min(d, abs(length(p - vec2(.39, .1)) - .026) + .004);
      float w = fwidth(vP.y); c = mix(c, vec3(.012, .2, .5), uLed * (.94 * smoothstep(.0135 + w, .0135 - w * .5, d) + .07 * exp(-d * 18.)));
    }
  }
  color = vec4(film(c * 3.2) + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255., 1.);
}`;
/* The soft shadow on the wall behind the AC */
const WALL_VERT = `#version 300 es
uniform mat4 uView; out vec2 vQ;
void main() { vQ = vec2(gl_VertexID & 1, gl_VertexID >> 1) * vec2(18., 9.) - vec2(9., 6.); gl_Position = uView * vec4(vQ, 0., 1.); }`;
const WALL_FRAG = `#version 300 es
precision highp float; in vec2 vQ; out vec4 color;
vec2 s(vec2 x) { return 1. / (1. + exp(-1.7 * x)); }
float soft(vec2 p, vec2 size, float blur) { vec2 d = s((p + size) / blur) - s((p - size) / blur); return d.x * d.y; }
void main() {
  float light = (1. - .6 * soft(vQ - vec2(0, -.12), vec2(4.42, 1.36), .1)) * (1. - .55 * soft(vQ - vec2(.12, -.75), vec2(4.3, 1.3), .34)) * (1. - .42 * soft(vQ - vec2(.3, -1.5), vec2(4., 1.2), .8));
  float dark = (1. - light) * smoothstep(-3.4, -1.9, vQ.y) + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
  color = vec4(vec3(.008, .022, .036) * dark, dark);
}`;
/*
 * Cold air: soft sheets, like silk in a breeze. They start in the duct over the full width (in 3D, so the AC hides what is
 * behind it), glide over the flap and sweep out into the room. They never fall straight down: that looks like water.
 */
const SHEETS = 3, LONG = 56, WIDE = 28;
const AIR_VERT = `#version 300 es
uniform mat4 uView; uniform float uFlow, uAspect, uVane, uFan;
out vec2 vA; flat out float vL;
vec3 seen(vec3 p) { vec4 c = uView * vec4(p, 1.); c.xyz /= max(c.w, .01); return vec3(c.x * uAspect, c.yz); }
void main() {
  int sheet = gl_VertexID / ${LONG * WIDE * 6}, k = gl_VertexID % ${LONG * WIDE * 6}, cell = k / 6, c = k % 6;
  vec2 q = vec2(cell % ${WIDE}, cell / ${WIDE}) + vec2(c == 1 || c == 2 || c == 4 ? 1 : 0, c == 2 || c == 4 || c == 5 ? 1 : 0);
  float u = q.x / ${WIDE}. * 2. - 1., v = u * .5 + .5, s = q.y / ${LONG}., l = float(sheet), f = uFlow;
  vec3 duct = seen(vec3(u * 4.05, -.66 - l * .1, 1.2)), lip = seen(vec3(u * 4.1, -1.7 + l * .16, 2.3));
  /* The air sweeps across the room. When the camera is under the AC (uFan) it comes in from the top and fills the view */
  float tall = smoothstep(1.2, .5, uAspect); /* phones: a stronger sideways sweep, or the air would seem to fall */
  vec2 bend = mix(lip.xy + mix(vec2(-.42, -.1), vec2(-.1, -.72 + .3 * tall), v), vec2(mix(-.75, .72, v) * uAspect, mix(.62, -.28, v)), uFan);
  vec2 end = mix(vec2((mix(-1.5, -.25, v) - 1.5 * tall) * uAspect, lip.y + mix(-.2, -1.45, v) * (1. - .45 * tall)), vec2((mix(-1.8, -.1, v) - 2.2 * tall) * uAspect, mix(.1, -1.6, v) + .3 * tall), uFan) + vec2(uVane * .7, -l * .1);
  float t = clamp((s - .15) / .85, 0., 1.), loose = smoothstep(0., .6, t);
  vec2 p = (1. - t) * (1. - t) * lip.xy + 2. * t * (1. - t) * bend + t * t * end;
  p += vec2(.3, 1.) * loose * (.085 * sin(s * 5.4 - f * 1.1 + u * 1.7 + l * 2.1) + .032 * sin(s * 10.3 - f * 1.7 - u * 3.1 + l * 4.4));
  vec3 at = s < .15 ? mix(duct, lip, s / .15) : vec3(p, mix(lip.z, -.9, smoothstep(.15, .26, s)));
  vA = vec2(u, s); vL = l;
  gl_Position = vec4(at.x / uAspect, at.yz, 1.);
}`;
const AIR_FRAG = `#version 300 es
precision highp float; in vec2 vA; flat in float vL;
uniform sampler2D uNoise; uniform float uFrom, uTo, uFlow, uFan; uniform vec4 uTone; uniform vec2 uFade; out vec4 color;
void main() {
  float u = vA.x, s = vA.y, o = vL * .37, f = uFlow, free_ = smoothstep(.1, .55, s);
  float drift = texture(uNoise, vec2(u * .16 + o, s * .34 - f * .1)).r, haze = texture(uNoise, vec2(u * (.3 + .15 * uFan) - o, s * .5 - f * .17 + drift * .3)).r;
  /* Folds of silk: broad and slanted, with a fine bright line where they turn */
  float wave = u * (3.2 + vL * .5) * (1. + .7 * uFan) + s * (2.8 + vL * .4) + (drift - .5) * 6.5 - f * .32 + vL * 2.;
  float fold = .5 + .5 * sin(wave), silk = fold * fold * .55 + pow(fold, 14.) * .32 * free_;
  float body = mix(.3, silk, free_ * .9 + .1) * (.35 + 1.25 * smoothstep(.28, .72, haze));
  float edge = smoothstep(1., mix(.93, .45, free_), abs(u) + (drift - .5) * .3 * free_);
  float along = smoothstep(0., .17, s) * mix(1., .4, smoothstep(.35, 1., s)) * smoothstep(1., .78, s);
  float now = smoothstep(uTo, uTo - .35, s) * smoothstep(uFrom - .35, uFrom, s);
  float a = body * edge * along * now * uTone.a;
  if (uFade.y > 0.) a *= smoothstep(uFade.x, uFade.x - uFade.y, gl_FragCoord.y); /* no hard line under the hero */
  a += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255. * step(.002, a);
  color = vec4(uTone.rgb * a, a);
}`;
/** A small cloud picture that repeats without a seam */
const clouds = (size: number) => {
  let seed = 11;
  const dice = Array.from({ length: 4096 }, () => (seed = (seed * 16807) % 2147483647) / 2147483647);
  const out = new Uint8Array(size * size);
  for (let i = 0; i < out.length; i++) {
    let v = 0;
    for (const [cells, amount] of [[8, 0.54], [16, 0.3], [32, 0.16]]) {
      const x = ((i % size) / size) * cells, y = (Math.floor(i / size) / size) * cells, X = Math.floor(x), Y = Math.floor(y);
      const fx = (x - X) ** 2 * (3 - 2 * (x - X)), fy = (y - Y) ** 2 * (3 - 2 * (y - Y)), at = (a: number, b: number) => dice[((b % cells) * cells + (a % cells) + cells * 37) % 4096];
      v += amount * ((at(X, Y) * (1 - fx) + at(X + 1, Y) * fx) * (1 - fy) + (at(X, Y + 1) * (1 - fx) + at(X + 1, Y + 1) * fx) * fy);
    }
    out[i] = v * 255;
  }
  return out;
};

type GL = WebGL2RenderingContext;
/** Makes the drawing programs without freezing the page. Null when the graphics chip refuses. */
async function programs<const T extends readonly (readonly [string, string])[]>(gl: GL, sources: T) {
  const made = sources.map((pair) => {
    const p = gl.createProgram()!;
    [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].forEach((type, i) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, pair[i]);
      gl.compileShader(s);
      gl.attachShader(p, s);
    });
    gl.linkProgram(p);
    return p;
  });
  const wait = gl.getExtension("KHR_parallel_shader_compile");
  if (wait) while (!made.every((p) => gl.getProgramParameter(p, wait.COMPLETION_STATUS_KHR))) await new Promise((r) => setTimeout(r, 16));
  if (!made.every((p) => gl.getProgramParameter(p, gl.LINK_STATUS))) return null;
  return made.map((p) => {
    const known: Record<string, WebGLUniformLocation | null> = {};
    return { use: () => gl.useProgram(p), at: (name: string) => (known[name] ??= gl.getUniformLocation(p, name)) };
  });
}
type Program = NonNullable<Awaited<ReturnType<typeof programs>>>[number];
const numbers = (gl: GL, p: Program, values: Record<string, number>) => {
  for (const name in values) gl.uniform1f(p.at(name), values[name]);
};

/** The camera, on a circle around the AC. The last step places the AC's picture frame on the canvas. */
type Pose = Pick<AcView, "x" | "y" | "w" | "h" | "yaw" | "tilt" | "far">;
const camera = (v: Pose, W: number, H: number) => {
  const eye = [Math.sin(v.yaw) * Math.cos(v.tilt) * v.far, Math.sin(v.tilt) * v.far, Math.cos(v.yaw) * Math.cos(v.tilt) * v.far + 0.6];
  const frame = [v.w / W, 0, 0, 0, 0, v.h / H, 0, 0, 0, 0, 1, 0, ((v.x + v.w / 2) / W) * 2 - 1, 1 - ((v.y + v.h / 2) / H) * 2, 0, 1];
  return { eye, view: times(frame, times(lens(FOV, FRAME, 0.3, 60), look(eye, [0.1, -0.1, 1]))) };
};

type Tone = [red: number, green: number, blue: number, alpha: number];
type Air = Pick<AcView, "from" | "to" | "flow" | "vane" | "spread">;
/** Gets the air ready, and returns the function that draws it */
const airTools = (gl: GL, p: Program) => {
  const bare = gl.createVertexArray(); // the sheets are made in the shader, without point data
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 128, 128, 0, gl.RED, gl.UNSIGNED_BYTE, clouds(128));
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);
  return (view: number[], aspect: number, a: Air, tone: Tone) => {
    if (a.to <= a.from || tone[3] <= 0.002) return;
    p.use();
    gl.bindVertexArray(bare);
    gl.uniformMatrix4fv(p.at("uView"), false, view);
    gl.uniform4fv(p.at("uTone"), tone);
    numbers(gl, p, { uVane: a.vane, uFrom: a.from * 1.35, uTo: a.to * 1.35, uFlow: a.flow, uAspect: aspect, uFan: a.spread });
    gl.drawArrays(gl.TRIANGLES, 0, SHEETS * LONG * WIDE * 6);
  };
};

/** Only the air, for the sections further down the page: it comes from the AC above the screen */
export async function createBreeze(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, powerPreference: "low-power" });
  const made = gl && (await programs(gl, [[AIR_VERT, AIR_FRAG]]));
  if (!gl || !made) return null;
  const drawAir = airTools(gl, made[0]);
  gl.enable(gl.BLEND);
  /** `from`: how far down the screen the air starts to appear, `fade`: the distance until it is fully there */
  return (W: number, H: number, flow: number, tone: Tone, from: number, fade: number) => {
    const width = Math.round(W * 0.6), height = Math.round(H * 0.6); // soft shapes do not need every pixel
    if (canvas.width !== width || canvas.height !== height) ((canvas.width = width), (canvas.height = height));
    gl.viewport(0, 0, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    made[0].use();
    gl.uniform2f(made[0].at("uFade"), (H - from) * 0.6, fade * 0.6);
    const w = Math.max(W, H * 0.9), h = w / FRAME;
    const { view } = camera({ x: (W - w) / 2, y: -h * 1.6, w, h, yaw: -0.02, tilt: -0.74, far: 6.2 }, W, H);
    drawAir(view, W / H, { from: 0, to: 1, flow, vane: 0.25 * Math.sin(flow * 0.6), spread: 1 }, tone);
  };
}

/** The AC with its air. Null when the browser cannot do it */
export async function createAc(canvas: HTMLCanvasElement, url: string) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" });
  if (!gl || !("DecompressionStream" in window)) return null;
  const file = await fetch(url);
  if (!file.ok) return null;
  const data = await new Response(file.body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const [points, corners] = new Uint32Array(data, 0, 2);
  const made = await programs(gl, [[VERT, FRAG], [WALL_VERT, WALL_FRAG], [AIR_VERT, AIR_FRAG]]);
  if (!made) return null;
  const [body, wall, air] = made;

  let offset = 8;
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const buffer = (target: number, array: ArrayBufferView) => {
    gl.bindBuffer(target, gl.createBuffer());
    gl.bufferData(target, array, gl.STATIC_DRAW);
  };
  const take = <T extends ArrayBufferView>(Kind: new (b: ArrayBuffer, o: number, n: number) => T, count: number) => {
    const a = new Kind(data, offset, count);
    offset += a.byteLength;
    return a;
  };
  buffer(gl.ARRAY_BUFFER, take(Int16Array, points * 3 + ((points * 3) % 2)));
  gl.vertexAttribPointer(0, 3, gl.SHORT, true, 0, 0);
  buffer(gl.ARRAY_BUFFER, take(Int8Array, points * 4));
  gl.vertexAttribPointer(1, 3, gl.BYTE, true, 4, 0);
  buffer(gl.ARRAY_BUFFER, take(Uint8Array, points * 2));
  gl.vertexAttribIPointer(2, 2, gl.UNSIGNED_BYTE, 0, 0);
  buffer(gl.ARRAY_BUFFER, take(Uint8Array, points * 2));
  gl.vertexAttribPointer(3, 2, gl.UNSIGNED_BYTE, true, 0, 0);
  for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i);
  buffer(gl.ELEMENT_ARRAY_BUFFER, take(Uint16Array, corners));

  const drawAir = airTools(gl, air), bare = gl.createVertexArray();
  gl.enable(gl.DEPTH_TEST);

  let W = 1, H = 1;
  return {
    size(w: number, h: number, sharp: number) {
      W = w;
      H = h;
      const width = Math.round(w * sharp), height = Math.round(h * sharp);
      if (canvas.width !== width || canvas.height !== height) ((canvas.width = width), (canvas.height = height));
    },
    /** `strength`: how clearly the air can be seen, 0 to 1. `gone`: the AC has left the screen, only its air is left.
     *  `part`: draws in this share of the canvas (bottom left), to save work without changing its size */
    draw(v: AcView, strength = 1, gone = false, part = 1) {
      const { eye, view } = camera(v, W, H);
      gl.viewport(0, 0, Math.round(canvas.width * part), Math.round(canvas.height * part));
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (!gone) {
        body.use();
        gl.bindVertexArray(vao);
        gl.uniformMatrix4fv(body.at("uView"), false, view);
        gl.uniform3fv(body.at("uEye"), eye);
        numbers(gl, body, { uFlap: v.flap * FLAP_OPEN, uFan: v.fan, uVane: v.vane, uCool: v.cool, uOpen: v.flap, uLed: v.led });
        gl.drawElements(gl.TRIANGLES, corners, gl.UNSIGNED_SHORT, 0);
      }
      // See-through things last: the shadow on the wall (hidden behind the AC), then the air
      gl.enable(gl.BLEND);
      gl.depthMask(false);
      if (!gone) {
        wall.use();
        gl.bindVertexArray(bare);
        gl.uniformMatrix4fv(wall.at("uView"), false, view);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      drawAir(view, W / H, v, [0.72, 0.89, 1, 0.42 * strength]);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    },
  };
}
export type Ac = NonNullable<Awaited<ReturnType<typeof createAc>>>;
