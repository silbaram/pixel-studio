// Sculpted Gemini ice-spikes study: re-designs the silhouette, asymmetric
// hexagonal crystal facets, reflection wave and diagonal cleavage shatter to
// match the A-style 3rd ice orb language, while keeping the exact 90-frame
// timeline, 264x112 stage, origin [24, 96], growth wave, 41-42 white cue and
// clean frame-89 end.
import { Particles, Bits, Lights, P, B, Rng, fit, sparkle, clamp, smooth, seg, ease, rand, TAU, WHITE } from '../../upstream/src/core/index.js';
import { Panes, endBy, splitPoly } from '../../upstream/src/fx/ice/_lib.js';
import * as nativeSpikes from '../../upstream/src/fx/ice/ice-spikes.js';
import * as nativeStudy from './ice-probe-source.js';
import { clearFrame, createFrame, createFx } from '../../upstream/src/core/fx.js';
import { icePalette } from './ice-orb.js';
import { fps, frames, height, studySeed, width, x as originX, y as originY } from './ice-analysis.js';

const START = 0.04, RUN = 0.44;
const SHIMMER = 0.74;
const TREMBLE = 1.2, FLASH = 1.36, SHATTER = 1.42;
const MELT = 1.75;
const HOLD_READY = 16 / fps - 0.006; // every spire settles cleanly before frame 16

// Piecewise-linear asymmetric crystal half-widths as a function of normalized height u in [0, 1].
// Straight faceted bevel edges (zero rounded/bullet curvature), asymmetric left/right
// chisel shoulders (crownL != crownR), an optional crisp notch on tall hero crystals,
// and a razor-sharp pyramidal spear point at u = 1.
function spireProfile(u, hw, crownL, crownR, notchU, notchSide) {
  const c = clamp(u, 0, 1);
  let l, r;

  // Left edge: straight gently-tapering prism wall to crownL, then razor chisel cut to tip
  const lCrown = hw * 0.78;
  if (c <= crownL) {
    const k = c / Math.max(0.08, crownL);
    l = hw * (1 - 0.22 * k);
  } else {
    const p = (c - crownL) / Math.max(0.08, 1 - crownL);
    l = lCrown * (1 - p);
  }

  // Right edge: straight wall to crownR, then steep diagonal crystal bevel to tip
  const rCrown = hw * 0.74;
  if (c <= crownR) {
    const k = c / Math.max(0.08, crownR);
    r = hw * (1 - 0.26 * k);
  } else {
    const p = (c - crownR) / Math.max(0.08, 1 - crownR);
    r = rCrown * (1 - p);
  }

  // Crisp single crystalline ledge where a fused sub-prism terminates sharply
  if (notchU > 0 && c > notchU) {
    if (notchSide < 0 && c <= crownL) l *= 0.76;
    else if (notchSide > 0 && c <= crownR) r *= 0.74;
  }

  // Keep a crisp 1px needle tip at u -> 1 without fattening the apex
  const eps = 0.28 * (1 - c * 0.75);
  return [l + eps, r + eps];
}

// Build exact outer crystal polygon matching spireProfile for diagonal cleavage shatter.
function spirePolygon(sx, sy, tx, ty, hw, crownL, crownR, notchU, notchSide) {
  const dx = tx - sx, dy = ty - sy, L = Math.hypot(dx, dy) || 1;
  const ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  const pt = (u, s) => [sx + ux * L * u + nx * s, sy + uy * L * u + ny * s];
  const leftU = [0, ...(notchU > 0 && notchSide < 0 && notchU < crownL ? [notchU, notchU + 0.015] : []), crownL];
  const rightU = [crownR, ...(notchU > 0 && notchSide > 0 && notchU < crownR ? [notchU + 0.015, notchU] : []), 0];
  const poly = [];
  for (const u of leftU) {
    const [l] = spireProfile(u, hw, crownL, crownR, notchU, notchSide);
    poly.push(pt(u, -l));
  }
  poly.push([tx, ty]);
  for (const u of rightU) {
    const [, r] = spireProfile(u, hw, crownL, crownR, notchU, notchSide);
    poly.push(pt(u, r));
  }
  return poly;
}

// Evaluate primary and secondary 3D crystal ridges at normalized height u.
// The main ridge kinks subtly at crownV (the pyramidal apex join) and converges to s = 0 at the tip.
function crystalRidges(u, span, crownV, crownR, wide) {
  let ridgeMain;
  if (u <= crownV) {
    const k = u / Math.max(0.08, crownV);
    ridgeMain = -span * (0.10 + 0.08 * k);
  } else {
    const p = (u - crownV) / Math.max(0.08, 1 - crownV);
    ridgeMain = -span * 0.18 * (1 - p);
  }
  if (!wide) return [ridgeMain, ridgeMain];
  let ridgeRight;
  if (u <= crownR) {
    const k = u / Math.max(0.08, crownR);
    ridgeRight = span * (0.24 - 0.06 * k);
  } else {
    const p = (u - crownR) / Math.max(0.08, 1 - crownR);
    ridgeRight = span * 0.18 * (1 - p);
  }
  return [ridgeMain, ridgeRight];
}

// Shade a sculpted 3-facet asymmetric crystal prism with bold unfragmented planes,
// diagonal crown bevel plane transitions (no horizontal rings!), dual-backdrop rim
// (preserved during white flash!), and facet-stepped specular glint wave.
function paintCrystalSpire(p, bx, by, tx, ty, w, C, opts = {}) {
  const dx = tx - bx, dy = ty - by, L = Math.hypot(dx, dy);
  if (L < 1.5 || w < 0.5) return;
  const ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  const a = opts.a ?? 1, back = opts.dim ?? 0;
  const crownL = opts.crownL ?? 0.48, crownR = opts.crownR ?? 0.62;
  const crownV = 0.52 * crownL + 0.48 * crownR;
  const notchU = opts.notchU ?? -1, notchSide = opts.notchSide ?? 1;
  const glint = opts.glint ?? -1, hw = w / 2;
  const wide = L > 20 && w >= 6.2;
  const pad = hw * 1.2 + 2;

  p.shade(Math.min(bx, tx) - pad, Math.min(by, ty) - pad, Math.max(bx, tx) + pad, Math.max(by, ty) + 1, (x, y, o) => {
    const rx = x - bx, ry = y - by;
    const u = (rx * ux + ry * uy) / L;
    const s = rx * nx + ry * ny;
    if (u < 0) return;
    const [l, r] = spireProfile(Math.min(u, 1), hw, crownL, crownR, notchU, notchSide);

    if (u > 1 || s < -l || s > r) {
      // Crisp 1px outer silhouette band; stays dark/contrasting even during white flash
      // so frame 41 reads razor-sharp on bright backgrounds as well as dark ones!
      const over = u > 1 ? (u - 1) * L : 0;
      const out = Math.max(over, s < -l ? -l - s : s - r);
      if (out < 1 && u < 1 + 1 / L) {
        let rimTone;
        if (opts.white) {
          rimTone = (s >= 0 || u < 0.08) ? 1 : 3;
        } else {
          rimTone = (s >= 0 || u < 0.07) ? 0 : Math.max(0, (u > 0.36 ? 3 : 2) - back);
        }
        o.c = C[rimTone];
        o.a = a;
      }
      return;
    }

    o.a = a;
    if (opts.white) { o.c = WHITE; return; }

    const span = l + r;
    const [ridgeMain, ridgeRight] = crystalRidges(u, span, crownV, crownR, wide);
    const leftDist = s + l, rightDist = r - s;
    const dMain = s - ridgeMain, dRight = s - ridgeRight;

    // Diagonal 3D pyramidal crown plane cut connecting (crownL, -l) -> (crownV, ridgeMain) -> (crownR, +r)
    let crownCut;
    if (s <= ridgeMain) {
      const f = clamp((s + l) / Math.max(0.6, ridgeMain + l));
      crownCut = crownL + (crownV - crownL) * f;
    } else {
      const f = clamp((s - ridgeMain) / Math.max(0.6, r - ridgeMain));
      crownCut = crownV + (crownR - crownV) * f;
    }
    const inCrown = u > crownCut;

    let tone;
    if (dMain < 0) {
      // Left sunlit bevel: clean bright cyan plane, brighter upper diagonal chisel face
      if (inCrown) {
        tone = leftDist < 1.25 || u > 0.78 ? 6 : 5;
      } else {
        tone = leftDist < 0.95 && u > 0.16 ? 6 : u > 0.12 ? 5 : 4;
      }
    } else if (wide && dRight < 0) {
      // Broad central translucent crystal table: clean 1-step plane shift at the diagonal crown cut!
      tone = inCrown ? 4 : (u < 0.12 ? 2 : 3);
    } else {
      // Deep shadow right flank: bold dark plane for high sculptural contrast
      tone = rightDist < 1.15 ? 1 : (inCrown ? 3 : 2);
      // Clean translucent caustic strip nestled inside lower-right hero crystals
      if (wide && L > 30 && u > 0.11 && u < 0.37 && rightDist > 1.2 && rightDist < 2.2) tone = 4;
      if (u < 0.08) tone = 1;
    }

    // Crisp 1px primary sunlit spine along ridgeMain (pure C[6] so C[7] white is reserved for glints!)
    if (Math.abs(dMain) < 0.54 && u >= 0.11) {
      tone = u > 0.24 ? 6 : 5;
    }
    // Bright specular catch at razor needle tip (C[6] during hold; glints upgrade to C[7])
    if (u > 0.87 && dMain < 0.6) tone = Math.max(tone, 6);

    // Facet-by-facet directional reflection wave (exclusively unlocks pure white C[7]!)
    if (glint >= 0) {
      const delay = dMain < -0.45 ? 0 : dRight < 0 ? 0.055 : 0.13;
      const dist = Math.abs((u - glint + delay) * L + 0.44 * dMain);
      if (dMain < 0.65 && dist < 4.4) {
        tone = dist < 2.6 ? 7 : Math.max(tone, 6);
      } else if (wide && dRight < 0.45 && dist < 3.5) {
        tone = dist < 1.85 ? 7 : Math.max(tone, 6);
      } else if (dRight >= 0.45 && rightDist > 0.7 && dist < 2.2) {
        tone = Math.max(tone, dist < 1.1 ? 6 : 5);
      }
      // Upper diagonal crown facet flashes pure white as the wave sweeps past crownV
      if (inCrown && s < ridgeRight + 0.45 && Math.abs((u - crownCut) * L) < 2.0 && Math.abs(glint - crownV) < 0.13) {
        tone = 7;
      }
    }

    o.c = C[Math.max(0, tone - back)];
  });
}

// Tumbling crystal shards with 3-facet geometry, crisp high-contrast dark/lit edges,
// and airborne rotation-driven specular glints.
class CrystalPanes extends Panes {
  draw(p, C, bodyOnly) {
    for (const q of this.list) {
      const a = Math.min(1, q.life / 0.35);
      const pts = this.corners(q);
      const k = Math.cos(q.f), face = Math.abs(k);
      const flash = face > 0.96 && !q.rest;
      const back = q.back ? 1 : 0;

      // Rotated facet normal aligned with upper-left light (-0.55, -0.84)
      const ca = Math.cos(q.a), sa = Math.sin(q.a);
      const rnx = -q.uy * ca - q.ux * sa, rny = q.ux * ca - q.uy * sa;
      const align = rnx * -0.55 + rny * -0.84;
      const tumbleGlint = !q.rest && face > 0.66 && align > 0.32;
      const glintPos = tumbleGlint ? 0.5 + 0.34 * Math.sin(q.f * 2.2 + q.a) : -1;

      if (face > 0.25) {
        p.poly(pts, (x, y) => {
          const dx = x - q.x, dy = y - q.y;
          const rx = q.baseX + ca * dx + sa * dy;
          const ry = q.baseY + (ca * dy - sa * dx) / k;
          const u = clamp((rx * q.ux + ry * q.uy) / q.L, 0, 1);
          const s = ry * q.ux - rx * q.uy;
          const [l, r] = spireProfile(u, q.hw, q.crownL, q.crownR, q.notchU, q.notchSide);
          const span = l + r;
          const [ridge, ridgeR] = crystalRidges(u, span, q.crownV, q.crownR, span > 5.5);
          if (flash && s < ridge + 0.6) return C[7];
          let tone;
          if (s < ridge) tone = u > q.crownL ? 6 : 5;
          else if (span > 5.5 && s < ridgeR) tone = u > q.crownV ? 4 : 3;
          else tone = 2;
          if (Math.abs(s - ridge) < 0.52) tone = 6;
          if (tumbleGlint && s < ridge + 0.9) {
            const d = Math.abs(u - glintPos);
            if (d < 0.24 && (align > 0.54 || Math.abs(s - ridge) < 0.72)) tone = 7;
            else if (d < 0.40) tone = Math.max(tone, 6);
          }
          return C[Math.max(0, tone - back)];
        }, a);
      }

      let cx = 0, cy = 0, top = 0;
      for (const [px, py] of pts) { cx += px; cy += py; }
      cx /= pts.length; cy /= pts.length;
      for (let i = 0; i < pts.length; i++) {
        const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
        let ex = y1 - y0, ey = x0 - x1;
        if (ex * ((x0 + x1) / 2 - cx) + ey * ((y0 + y1) / 2 - cy) < 0) { ex = -ex; ey = -ey; }
        const len = Math.hypot(ex, ey) || 1;
        const lit = (-ex * 0.55 - ey * 0.84) / len;
        let edgeTone;
        if (face <= 0.25) edgeTone = 6;
        else if (lit > 0.35) edgeTone = (flash || lit > 0.76 || (tumbleGlint && lit > 0.46)) ? 7 : 6;
        else edgeTone = lit > -0.22 ? 3 : 0;
        p.line(x0, y0, x1, y1, C[Math.max(0, edgeTone - back)], a);
        if (pts[i][1] < pts[top][1]) top = i;
      }
      if (face > 0.72) p.dot(pts[top][0], pts[top][1], WHITE, a);
      if (!bodyOnly) p.glow(cx, cy, 5.5, C[4], (flash ? 0.52 : 0.15) * a);
    }
  }
}

export const sculptMeta = {
  ...nativeSpikes.meta,
  name: 'Gemini sculpted ice spikes',
  options: { ...nativeSpikes.meta.options, palette: icePalette.map(c => '#' + [c & 255, (c >>> 8) & 255, (c >>> 16) & 255].map(v => v.toString(16).padStart(2, '0')).join('')) },
};

export function createSculpt(o) {
  const C = fit(o.palette, 8), R = new Rng(o.seed), REACH = o.reach, floor = () => 0;
  const ps = new Particles({ rng: R, ground: floor, sparks: [C[7], C[6], C[5], C[4]], haze: C[5] });
  const bits = new Bits({ ground: floor }), lights = new Lights();

  const splinter = (x, y, vx, n) => {
    for (let i = 0; i < n; i++) {
      bits.add({
        kind: B.SHARD, x: x + R.range(-2, 2), y: y - 1,
        vx: vx * 0.5 + R.range(-48, 48), vy: -R.range(36, 114),
        g: 0.8, drag: 0.6, bounce: 0.35, life: R.range(0.38, 0.72),
        a: R.range(0, TAU), va: R.range(-18, 18), s: R.range(1.2, 2.5), c: C[R.int(4, 7)],
      });
    }
  };

  const panes = new CrystalPanes({
    ground: floor,
    onCrumble: (q) => {
      splinter(q.x, 0, 0, 3);
      ps.spawn(P.VAPOUR, q.x, -1, R.range(-12, 12), -R.range(2, 8), R.range(0.38, 0.65), C[6], R.range(1.4, 2.2));
    },
    onLand: (q, x, y, v) => {
      if (v < 110) return;
      ps.spawn(P.VAPOUR, x, y - 1, R.range(-20, 20), -R.range(2, 8), R.range(0.38, 0.65), C[6], R.range(1.4, 2.3));
      splinter(x, y, q.vx, 3);
      if (R.chance(0.35)) ps.spawn(P.STAR, x, y - 2, 0, -5, R.range(0.2, 0.4), WHITE, R.range(0.9, 1.7));
    },
  });

  const front = (t) => REACH * (1 - Math.pow(1 - seg(t, START, START + RUN), 1.7));
  const reachedAt = (x) => START + RUN * (1 - Math.pow(1 - clamp(x / REACH), 1 / 1.7));
  // Dramatic crescendo silhouette peaking sharply at q ~ 0.66 with clear small -> hero -> tail rhythm
  const env = (q) => 0.22 + 0.90 * Math.exp(-(((q - 0.65) / 0.26) ** 2));

  const clusters = [];
  for (let x = 10; x < REACH - 4; x += R.range(22, 28)) {
    const q = x / REACH;
    const H = clamp(o.height * env(q) * R.range(0.86, 1.12), 11, 68);
    // Sculptural faceted width: sturdier than needle triangles, slender enough for razor glacier peaks
    const W = clamp(H * 0.34, 5.2, 13.8);
    const lean = H * R.range(0.20, 0.35);

    // Asymmetric chisel shoulders: left & right break at different heights!
    const flip = R.chance(0.55) ? 1 : -1;
    const baseCrown = R.range(0.46, 0.56);
    const crownL = clamp(baseCrown - flip * R.range(0.06, 0.12), 0.34, 0.66);
    const crownR = clamp(baseCrown + flip * R.range(0.08, 0.14), 0.38, 0.72);
    const notchSide = flip;
    const notchU = H > 26 && R.chance(0.72) ? R.range(0.24, Math.min(crownL, crownR) - 0.08) : -1;

    const t0 = Math.min(reachedAt(x) + 0.012, HOLD_READY - 0.092);
    const capDelay = (d) => Math.min(d, Math.max(0, HOLD_READY - t0 - 0.092));

    const bCrownL = R.range(0.40, 0.54), bCrownR = clamp(bCrownL + R.range(0.08, 0.16), 0.48, 0.72);
    const list = [
      // Back angled prism leaning boldly forward for layered depth
      {
        dx: W * R.range(0.32, 0.54), h: H * R.range(0.50, 0.70), w: W * 0.68,
        lean: H * R.range(0.42, 0.64), back: true, delay: capDelay(R.range(0.018, 0.045)),
        crownL: bCrownL, crownR: bCrownR, notchU: -1, notchSide: 1,
      },
      // Hero sculpted asymmetric crystal spire
      {
        dx: 0, h: H, w: W, lean, back: false, delay: 0, main: true,
        crownL, crownR, notchU, notchSide,
      },
    ];
    // Crisp splayed front counter-crystal fang forming an open V glacier cluster
    if (H > 15) {
      const fCrownR = R.range(0.38, 0.52), fCrownL = clamp(fCrownR + R.range(0.08, 0.14), 0.48, 0.68);
      list.push({
        dx: -W * R.range(0.34, 0.54), h: H * R.range(0.24, 0.38), w: W * 0.52,
        lean: -H * R.range(0.08, 0.22), back: false, delay: capDelay(R.range(0.022, 0.055)),
        crownL: fCrownL, crownR: fCrownR, notchU: -1, notchSide: -1,
      });
    }
    clusters.push({ x, q, H, W, blades: list, main: list[1], t0, up: false });
  }

  const crest = clusters.reduce((a, c) => (c.H > a.H ? c : a), clusters[0]);
  let t = 0, broke = false, trembled = false;

  const pose = (c, b) => {
    const g = ease.outBack(clamp((t - c.t0 - b.delay) / 0.09), 2.15);
    const x = c.x + b.dx;
    const ty = Math.max(-84, -b.h * g);
    const tx = Math.min(width - originX - 6, Math.max(-originX + 6, x + b.lean * g));
    return { g, x, tx, ty, white: t - c.t0 - b.delay < 0.03 || (t >= FLASH && t < SHATTER) };
  };

  const drawClusters = (p) => {
    if (t >= SHATTER) return;
    for (const pass of [0, 1, 2]) {
      for (const c of clusters) {
        if (t < c.t0) continue;
        const jx = t >= TREMBLE && t < FLASH ? ((Math.floor(t * 40) + Math.round(c.x)) % 2 ? 1 : 0) : 0;
        for (const b of c.blades) {
          if ((pass === 0) !== b.back || (pass === 1) !== !!b.main) continue;
          const s = pose(c, b);
          if (s.g <= 0) continue;
          const gl = o.probe === 'glint' ? -1 : (t - SHIMMER - c.q * 0.34) / 0.22;
          paintCrystalSpire(p, s.x + jx, 0, s.tx + jx, s.ty, b.w, C, {
            white: s.white, crownL: b.crownL, crownR: b.crownR, notchU: b.notchU, notchSide: b.notchSide,
            dim: b.back ? 1 : 0, glint: gl >= 0 && gl <= 1 ? gl : -1,
          });
        }
        if (pass === 2 && o.probe !== 'body') {
          const pop = clamp(1 - (t - c.t0) / 0.15), wh = t >= FLASH;
          p.glow(c.x + c.main.lean * 0.4, -c.H * 0.45, c.H * 0.9 + 10, C[4], (0.16 + 0.42 * pop + (wh ? 0.4 : 0)) * (0.85 + 0.15 * Math.sin(t * 3 + c.x)));
          if (pop > 0) p.glow(c.x, -2, 14, WHITE, 0.55 * pop);
        }
      }
    }
  };

  // Sharp jagged crystalline frost crust along the floor
  const drawFrost = (p) => {
    const fr = front(t);
    for (let x = -3; x <= Math.min(fr, REACH + 6); x++) {
      const q = clamp(x / REACH), age = t - reachedAt(Math.max(0, x));
      const a = 1 - smooth(MELT + q * 0.35, MELT + q * 0.35 + 0.6, t);
      if (a <= 0 || age < 0) continue;
      const h = rand(x, 17), grow = smooth(0, 0.28, age), head = fr - x < 3 && fr < REACH;
      p.dot(x, 0, head || age < 0.06 || h < 0.28 ? WHITE : C[6], a);
      const L = h < 0.42 ? Math.round(grow * (1 + rand(x, 5) * 2.8)) : 0;
      for (let j = 1; j <= L; j++) p.dot(x, -j, j === L ? WHITE : j === 1 ? C[4] : C[5], a);
      if (L > 1 && rand(x, 9) < 0.5) p.dot(x + 1, -L + 1, C[6], a);
      const D = grow * (2 + rand(x, 11) * 4) * (1 - q * 0.3);
      for (let j = 1; j <= D; j++) p.dot(x, j, rand(x * 31 + j, 7) < 0.06 ? WHITE : j < 2 ? C[5] : j < 4 ? C[4] : C[3], a * (1.1 - j / (D + 1)));
      if (head) p.dot(x, -1, WHITE);
    }
    if (fr < REACH && t > START) {
      p.glow(fr, -2, 16, C[6], 0.6);
      p.glow(fr, -1, 7, WHITE, 0.6);
    }
  };

  // Diagonal crystal cleavage shatter: splits along angled facet planes matching
  // the crystal crown, bursting airborne pyramid tips & jagged angular chunks upward!
  const breakBlade = (c, b) => {
    const s = pose(c, b), ax = s.tx - s.x, ay = s.ty, L = Math.hypot(ax, ay) || 1;
    const ux = ax / L, uy = ay / L, hw = b.w / 2;
    const crownV = 0.52 * b.crownL + 0.48 * b.crownR;
    const poly = spirePolygon(s.x, 0, s.tx, s.ty, hw, b.crownL, b.crownR, b.notchU, b.notchSide);
    const axisAng = Math.atan2(ay, ax);
    let parts = [poly];
    // First diagonal fracture follows the asymmetric chisel crown seam
    if (b.h > 10) {
      const cut1 = axisAng + Math.PI / 2 + R.range(-0.48, 0.48);
      parts = parts.flatMap(g => splitPoly(g, s.x + ax * crownV, ay * crownV, cut1));
    }
    // Second opposing diagonal cleavage splits tall shafts into jagged crystal shards
    if (b.h > 24) {
      const cut2 = axisAng + Math.PI / 2 + R.range(-0.54, 0.54);
      parts = parts.flatMap(g => (g.some(([, y]) => y > ay * crownV) ? splitPoly(g, s.x + ax * 0.30, ay * 0.30, cut2) : [g]));
    }
    for (const part of parts) {
      if (part.length < 3) continue;
      let mx = 0, my = 0;
      for (const [px, py] of part) { mx += px; my += py; }
      mx /= part.length; my /= part.length;
      const up = clamp(-my / 42);
      panes.add({
        pts: part.map(([px, py]) => [px - mx, py - my]),
        x: mx, y: my, vx: R.range(-36, 78), vy: -R.range(58, 165) * (0.55 + up),
        a: 0, va: R.range(-9, 9), f: R.range(-0.7, 0.7), vf: R.range(-6.8, 6.8),
        baseX: mx - s.x, baseY: my, ux, uy, L, hw,
        crownL: b.crownL, crownR: b.crownR, crownV, notchU: b.notchU, notchSide: b.notchSide, back: b.back,
        lit: b.back ? 0.45 : 0.78, g: 0.9, drag: 0.6, bounce: 0.3, solid: true,
        ridge: axisAng, brittle: b.h > 30 ? 2 : 1, crumble: R.range(0.12, 0.38), life: R.range(0.95, 1.35),
      });
    }
    for (let i = 0; i < 2 + b.h / 7; i++) {
      const u = R.next();
      bits.add({
        kind: R.chance(0.22) ? B.CHUNK : B.SHARD,
        x: s.x + ax * u + R.range(-2, 2), y: ay * u,
        vx: R.range(-65, 95), vy: -R.range(60, 230),
        g: 0.9, drag: 0.6, bounce: 0.3, life: R.range(0.68, 1.25),
        a: R.range(0, TAU), va: R.range(-20, 20), s: R.range(1.2, 3.2),
        c: C[R.int(4, 7)], ramp: [C[1], C[3], C[4], C[6], C[7]],
      });
    }
  };

  return {
    update(dt) {
      t += dt;
      if (t - dt <= START && t > START) {
        for (let i = 0; i < 4; i++) ps.spawn(P.VAPOUR, R.range(0, 6), -R.range(0, 3), R.range(10, 60), -R.range(2, 12), R.range(0.4, 0.7), C[6], R.range(2, 3.2));
        lights.add(4, -4, 26, C[5], 0.6, 0.25);
      }
      const fr = front(t);
      if (t > START && fr < REACH - 1) {
        if (R.chance(0.5)) ps.spawn(P.STREAK, fr - R.range(4, 12), -R.range(1, 3), R.range(40, 80), -R.range(0, 6), R.range(0.08, 0.14), R.chance(0.5) ? C[6] : WHITE);
        if (R.chance(0.3)) ps.spawn(P.FLAKE, fr, -1, R.range(10, 50), -R.range(20, 70), R.range(0.5, 0.9), R.chance(0.5) ? WHITE : C[6], R.range(0.5, 1.2));
        if (R.chance(0.12)) ps.spawn(P.VAPOUR, fr, -R.range(0, 3), R.range(20, 60), -R.range(2, 10), R.range(0.4, 0.7), C[6], R.range(1.6, 2.8));
      }
      for (const c of clusters) {
        if (c.up || t < c.t0) continue;
        c.up = true;
        const big = c === crest, n = 3 + Math.round(c.H / 8);
        for (let i = 0; i < n; i++) {
          const a = -Math.PI / 2 + R.range(-1.1, 1.0), sp = R.range(60, 190) * (0.45 + c.H / 44);
          bits.add({ kind: B.SHARD, x: c.x + R.range(-3, 3), y: -1, vx: Math.cos(a) * sp + 25, vy: Math.sin(a) * sp, g: 0.8, drag: 0.6, bounce: 0.3, life: R.range(0.6, 1.1), a: R.range(0, TAU), va: R.range(-18, 18), s: R.range(1.2, 3), c: C[R.int(5, 7)] });
        }
        ps.spawn(P.VAPOUR, c.x, -1, R.range(-10, 40), -R.range(2, 10), R.range(0.5, 0.9), C[6], R.range(2.2, 3.4) * (0.6 + c.H / 60));
        for (let i = 0; i < 2; i++) ps.spawn(P.FLAKE, c.x + R.range(-4, 4), -R.range(2, c.H * 0.5), R.range(-20, 40), -R.range(20, 60), R.range(0.6, 1.1), R.chance(0.5) ? WHITE : C[6], R.range(0.5, 1.3));
        if (c.H > 16) ps.spawn(P.STAR, c.x + c.main.lean, -c.H * 0.96, 0, -4, R.range(0.3, 0.5), WHITE, R.range(1.4, 2.6), 0.08);
        lights.add(c.x, -c.H * 0.4, 16 + c.H * 0.6, C[5], 0.5, 0.18);
        if (big) {
          lights.add(c.x, -c.H * 0.5, 54, WHITE, 0.5, 0.14);
          for (let i = 0; i < 4; i++) ps.spawn(P.VAPOUR, c.x + R.range(-6, 6), -R.range(0, 4), R.range(-40, 60), -R.range(4, 16), R.range(0.6, 1), C[6], R.range(3, 4.5));
        }
      }
      if (t > START + RUN && t < TREMBLE && R.chance(0.09)) {
        const c = R.pick(clusters), b = R.pick(c.blades), s = pose(c, b), u = R.range(0.3, 0.95);
        ps.spawn(P.STAR, s.x + (s.tx - s.x) * u, s.ty * u, 0, -3, R.range(0.25, 0.5), R.chance(0.6) ? WHITE : C[6], R.range(0.6, 2));
      }
      if (!trembled && t >= TREMBLE) {
        trembled = true;
        for (const c of clusters) {
          for (let i = 0; i < 2; i++) bits.add({ kind: B.SHARD, x: c.x + R.range(-4, 4), y: -R.range(4, c.H * 0.8), vx: R.range(-20, 20), vy: -R.range(0, 30), g: 0.8, drag: 0.5, bounce: 0.3, life: R.range(0.3, 0.6), a: R.range(0, TAU), va: R.range(-18, 18), s: R.range(1, 1.8), c: C[R.int(5, 7)] });
        }
      }
      if (!broke && t >= SHATTER) {
        broke = true;
        for (const c of clusters) {
          for (const b of c.blades) breakBlade(c, b);
          for (let i = 0; i < 2; i++) ps.spawn(P.VAPOUR, c.x + R.range(-6, 6), -R.range(1, 8), R.range(-30, 50), -R.range(4, 18), R.range(0.6, 1.1), C[6], R.range(2.4, 4) * (0.7 + c.H / 60));
          if (R.chance(0.7)) ps.spawn(P.STAR, c.x + R.range(-6, 6), -R.range(4, c.H), R.range(-10, 10), -R.range(6, 20), R.range(0.4, 0.8), R.chance(0.5) ? WHITE : C[6], R.range(1, 2.2));
          for (let i = 0; i < 2; i++) ps.spawn(P.FLAKE, c.x + R.range(-6, 6), -R.range(4, c.H), R.range(-30, 60), -R.range(30, 90), R.range(0.9, 1.5), R.chance(0.6) ? WHITE : C[6], R.range(0.5, 1.5));
          lights.add(c.x, -c.H * 0.5, 22 + c.H, WHITE, 0.45, 0.12);
        }
        for (let i = 0; i < 5; i++) lights.add((REACH * (i + 0.5)) / 5, -18, 40, C[4], 0.4, 0.5);
      }
      if (broke && t < SHATTER + 0.8 && R.chance(0.1) && bits.list.length) {
        const b = R.pick(bits.list);
        ps.spawn(P.STAR, b.x, b.y - 1, 0, -3, R.range(0.2, 0.4), R.chance(0.5) ? WHITE : C[6], R.range(0.6, 1.5));
      }
      ps.update(dt);
      bits.update(dt);
      panes.update(dt);
      lights.update(dt);
      endBy(t, sculptMeta.duration, ps, bits, panes);
    },
    drawBack(p) {
      if (o.probe !== 'body') drawFrost(p);
      if (o.probe !== 'body') ps.draw(p, 'back');
    },
    draw(p) {
      drawClusters(p);
      if (o.probe === 'body') return panes.draw(p, C, true);
      const k = (1 - smooth(MELT, MELT + 0.9, t)) * smooth(START, START + 0.3, t), fr = front(t);
      for (let i = 0; i < 6; i++) p.glow((fr * (i + 0.5)) / 6, -3, 26, C[4], 0.15 * k);
      if (t >= FLASH && t < SHATTER + 0.1) for (const c of clusters) sparkle(p, c.x + c.main.lean, -c.H, 6 * (1 - clamp((t - FLASH) / 0.16)), C[6], C[4], 0.4);
      panes.draw(p, C, false);
      bits.draw(p);
      ps.draw(p, 'front');
      lights.draw(p);
    },
  };
}

const sculptModule = { meta: sculptMeta, create: createSculpt };

function makePlayer(module, seed, paletteOverride) {
  const opts = paletteOverride ? { seed, palette: paletteOverride } : { seed };
  const reset = () => createFx(module, opts);
  let at = 0, fx = reset();
  return (n, frame, probe = 'control') => {
    if (!Number.isInteger(n) || n < 0 || n >= frames) throw RangeError('Invalid ice frame');
    if (n < at) { at = 0; fx = reset(); }
    while (at < n) { fx.update(1 / fps); at++; }
    if (module === nativeStudy || module === sculptModule) fx.options.probe = probe;
    fx.draw(clearFrame(frame));
    if (probe === 'body') frame.light.fill(0);
  };
}

export function spikeSculpt(seed = studySeed, matchPalette = false) {
  const original = createFrame(width, height, -originX, -originY);
  const variant = createFrame(width, height, -originX, -originY);
  const native = makePlayer(nativeSpikes, seed);
  const control = makePlayer(nativeStudy, seed);
  const pal = matchPalette ? nativeSpikes.meta.options.palette : sculptMeta.options.palette;
  const sculpt = makePlayer(sculptModule, seed, pal);
  return (n, probe = 'control') => {
    if (!['control', 'glint', 'body'].includes(probe)) throw RangeError('Invalid spike comparison');
    (probe === 'control' ? native : control)(n, original, probe);
    sculpt(n, variant, probe);
    return { original, variant };
  };
}
