// Regenerate a research-only module. Keep the simulation, random stream,
// particle effects and vendored files intact. Fail on an ambiguous edit.
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const source=path=>readFileSync(new URL('../../upstream/'+path,import.meta.url),'utf8').replaceAll('\r\n','\n');
export function generateIceProbes(){
  const lib=source('src/fx/ice/_lib.js');
  const blade=lib.match(/export function blade\([\s\S]*?\n\}/)?.[0];
  const draw=lib.match(/  draw\(p, C\) \{[\s\S]*?\n  \}\n\}/)?.[0];
  if(!blade||!draw)throw Error('Missing ice draw functions');
  let code=source('src/fx/ice/ice-spikes.js').trimEnd()+'\n\n'+blade+
    '\n\nexport class StudyPanes extends Panes {\n'+draw+'\n';
  function change(before,after){
    if(code.split(before).length!==2)throw Error('Expected one match for '+before);
    code=code.replace(before,after);
  }
  change('from "../../core/index.js"', 'from "../../upstream/src/core/index.js"');
  change('import { Panes, endBy, blade, splitPoly } from "./_lib.js";',
    'import { Panes, endBy, splitPoly, glassPoly } from "../../upstream/src/fx/ice/_lib.js";');

  // Use the native cue times. The extra body view omits the floor and particles.
  change('new Panes({','new StudyPanes({');
  change('drawFrost(p);','if (o.probe !== "body") drawFrost(p);');
  change('ps.draw(p, "back");','if (o.probe !== "body") ps.draw(p, "back");');
  change('drawClusters(p);','drawClusters(p);\n      if (o.probe === "body") return panes.draw(p, C, o.probe);');
  change('panes.draw(p, C);','panes.draw(p, C, o.probe);');
  change('white: s.white, jag:', 'probe: o.probe, glitter: o.glitter, white: s.white && !(o.probe === "flash" && t >= FLASH), jag:');
  change('dim: b.back ? 1 : 0','dim: b.back && o.probe !== "back" ? 1 : 0');
  change('glint: gl >= 0', 'glint: o.probe !== "glint" && gl >= 0');

  // Standing blades. Evaluate the native glitter rule before replacing bright
  // edges so disabling an edge cannot create a new glitter pixel in its place.
  change('export function blade(', 'function blade(');
  change('if (out < 1 &&', 'if (opts.probe !== "rim" && out < 1 &&');
  change('o.c = K(0);', 'o.c = opts.probe === "rimtone" ? K(3) : K(0);');
  // Keep the signed JS remainder in the control. The all/off renders give
  // the actual candidate mask after later blades and moving glints cover it.
  change('else if (s < rd && c !== K(6) && ((Math.floor(x) * 73856093) ^ (Math.floor(y) * 19349663)) % 997 < 30) c = K(7);', [
    'else if (s < rd && c !== K(6) && opts.glitter !== "off") {',
    '      const hash = (Math.floor(x) * 73856093) ^ (Math.floor(y) * 19349663);',
    '      const rem = hash % 997;',
    '      const roll = opts.glitter === "positive" ? (rem + 997) % 997 : rem;',
    '      if (opts.glitter === "all" || roll < 30) c = K(7);',
    '    }'
  ].join('\n'));
  change('if (glint >= 0 &&', [
    'if (opts.probe === "face" && (c === K(2) || c === K(3) || c === K(4) || c === K(5))) c = K(3);',
    '    if (opts.probe === "edge" && c === K(6)) {',
    '      c = s < rd ? ((s + l) / Math.max(1, rd + l) > 0.55 ? K(5) : K(4))',
    '        : (r - s < 1.1 ? K(1) : (s - rd) / Math.max(1, r - rd) > 0.5 ? K(2) : K(3));',
    '    }',
    '    if (glint >= 0 &&'
  ].join('\n'));

  // Solid fragments have their own ridge and direction-dependent edge lines.
  change('  draw(p, C) {','  draw(p, C, probe) {');
  change('return d > 0.6 ? lit : d > -0.6 ? C[n - 2] : deep;', [
    'if (probe === "face" && (d > 0.6 || d <= -0.6)) return C[3];',
    '            if (probe === "edge") return d > 0 ? lit : deep;',
    '            return d > 0.6 ? lit : d > -0.6 ? C[n - 2] : deep;'
  ].join('\n'));
  change('p.line(x0, y0, x1, y1, face < 0.25 || lit > 0.35 ? C[n - 1] : lit > -0.25 ? C[n - 2] : q.solid ? C[1] : C[Math.max(2, n - 4)], a);', [
    'const bright = face < 0.25 || lit > -0.25;',
    '        if (!(probe === "rim" && !bright)) {',
    '          const color = face < 0.25 || lit > 0.35 ? C[n - 1] : lit > -0.25 ? C[n - 2] : q.solid ? C[1] : C[Math.max(2, n - 4)];',
    '          const neutral = (probe === "edge" && bright) || (probe === "rimtone" && !bright);',
    '          p.line(x0, y0, x1, y1, neutral ? C[3] : color, a);',
    '        }'
  ].join('\n'));
  change('export const meta =', 'import {sharedFacet, vapourPainter} from "./trial-paint.js";\n\nexport const meta =');
  change('ps.draw(p, "back");','ps.draw(vapourPainter(p, t >= SHATTER ? o.tail : null, C[6]), "back");');
  change('probe: o.probe, glitter:', 'share: b.back ? o.share : 0, group: { x: c.x + jx, height: c.H, width: c.W }, anchor: o.anchor, dx: jx, growth: s.g, probe: o.probe, glitter:');
  change('const hash = (Math.floor(x) * 73856093) ^ (Math.floor(y) * 19349663);', [
    'const gx = opts.anchor ? x - opts.dx : x, gy = opts.anchor ? y / opts.growth : y;',
    '      const hash = (Math.floor(gx) * 73856093) ^ (Math.floor(gy) * 19349663);'
  ].join('\n'));
  change('if (opts.probe === "face"', [
    'if (opts.share && u <= 0.88) {',
    '      for (let j = 2; j <= 5; j++) if (c === K(j)) {',
    '        c = K(sharedFacet(j,x,y,opts.group,opts.share)); break;',
    '      }',
    '    }',
    '    if (opts.probe === "face"'
  ].join('\n'));
  change('lit: b.back ? 0.45 : 0.75,', 'share: b.back ? o.share : 0, group: { x: c.x, height: c.H, width: c.W }, lit: b.back ? 0.45 : 0.75,');
  change('if (probe === "face" && (d >', [
    'if (q.share && !flash && (d > 0.6 || d <= -0.6)) {',
    '              const idx = C.indexOf(d > 0.6 ? lit : deep);',
    '              return C[sharedFacet(idx,x,y,q.group,q.share)];',
    '            }',
    '            if (probe === "face" && (d >'
  ].join('\n'));
  // Optional surface study. Sample inside the native masks, before occlusion.
  // Each moving fragment keeps the coordinates of its cut in the parent blade.
  change('growth: s.g, probe:', 'growth: s.g, crystal: o.crystal, probe:');
  change('o.c = opts.probe === "rimtone"', 'o.c = opts.crystal && !opts.white ? opts.crystal.rim(s, u, dim) : opts.probe === "rimtone"');
  change('const rd = ridge(u);', [
    'const rd = ridge(u);',
    '    if (opts.crystal) return (o.c = opts.crystal.blade(u, s, l, r, rd, L, jag, dim, glint));'
  ].join('\n'));
  change('pts: part.map(', 'cut: o.crystal?.cut(b, mx - s.x, my), pts: part.map(');
  change('if (face > 0.25) {', 'const surface = q.cut?.(q, k, flash);\n      if (face > 0.25) {');
  change('const d = (x - q.x)', 'if (surface) return surface.fill(x, y);\n            const d = (x - q.x)');
  change('neutral ? C[3] : color, a);', 'surface ? surface.edge(lit) : neutral ? C[3] : color, a);');
  // The optional spatial study consumes the source poses, cuts and clock.
  // Depth uses its own random stream. Legacy probe draws are unchanged.
  change('new StudyPanes({','new (o.spatial?.Panes ?? StudyPanes)({');
  change('  const drawClusters =', [
    '  o.spatial?.bind({clusters, pose, front, reachedAt, ps, bits, panes, lights, C, REACH, START, MELT, TREMBLE, SHIMMER, FLASH, SHATTER});',
    '  const drawClusters ='
  ].join('\n'));
  change('life: R.range(1, 1.4),\n      });',
    'life: R.range(1, 1.4),\n      });\n      o.spatial?.fragment(panes.list.at(-1), b, s);');
  change('ramp: [C[1], C[3], C[4], C[6], C[7]] });',
    'ramp: [C[1], C[3], C[4], C[6], C[7]] });\n      o.spatial?.attach(bits.list.at(-1), b, u);');
  change('R.range(1.4, 2.6), 0.08);',
    'R.range(1.4, 2.6), 0.08);\n        if (c.H > 16) o.spatial?.attach(ps.list.at(-1), c.main, 0.96);');
  change('R.range(0.6, 2));','R.range(0.6, 2));\n        o.spatial?.attach(ps.list.at(-1), b, u);');
  change('R.range(0.6, 1.5));','R.range(0.6, 1.5));\n        if (o.spatial) ps.list.at(-1).z = b.z;');
  change('      ps.update(dt);','      o.spatial?.step(dt);\n      ps.update(dt);');
  change('    drawBack(p) {','    drawBack(p) {\n      if (o.spatial) return;');
  change('    draw(p) {','    draw(p) {\n      if (o.spatial) return o.spatial.draw(p, t, o);');
  return '// Generated by node tools/material-research/build-ice-probes.mjs --write\n'+
    '/*\n'+source('LICENSE').trim()+'\n*/\n'+code;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url&&process.argv[2]==='--write'){
  writeFileSync(new URL('./ice-probe-source.js',import.meta.url),generateIceProbes());
}
