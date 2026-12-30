// Dessins animés. Chaque pose est calculée à partir de quelques points ;
// genoux et coudes sont déduits pour que les membres gardent leur longueur.
// e va de 0 (départ) à 1 (position), l est la version (0 = la plus facile).
const G = 210;
const mix = (a, b, e) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * e) : a + (b - a) * e;
const ik = (a, b, l, m, s) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.max(1, Math.min(Math.hypot(dx, dy), l + m - .1));
  const k = (l * l - m * m + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l * l - k * k)), n = Math.hypot(dx, dy) || 1, u = dx / n, v = dy / n;
  return [a[0] + u * k - v * h * s, a[1] + v * k + u * h * s];
};
const line = (c, w, ...p) => `<polyline points="${p.map(q => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ')}" fill="none" stroke="var(--${c})" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const box = (x, y, w, h, r = 6, c = 'obj') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="var(--${c})"/>`;
const wall = x => line('obj', 6, [x, 6], [x, G]);
const wedge = x => `<path d="M${x - 14} ${G}V${G - 13}L${x + 22} ${G}Z" fill="var(--obj)"/>`;
const kettle = p => `<circle cx="${p[0]}" cy="${p[1] + 15}" r="12" fill="var(--obj2)"/><circle cx="${p[0]}" cy="${p[1] + 3}" r="7" fill="none" stroke="var(--obj2)" stroke-width="4"/>`;

function rig(p) {
  const hipF = p.hipF || p.hip, shF = p.shF || p.sh, out = [];
  const leg = (hip, g, c) => {
    if (!g) return '';
    const kn = g.kn || ik(hip, g.an, 54, 52, g.s ?? -1);
    const toe = g.toe || [g.an[0] + 23, G - 4], heel = g.heel || [g.an[0] - 5, Math.min(G - 4, g.an[1] + 6)];
    return line(c, 22, hip, kn) + line(c, 16, kn, g.an) + line(c, 11, heel, toe);
  };
  // Un contour sombre sépare le bras et la tête du reste du corps.
  const arm = (sh, a, c, cut) => { if (!a) return ''; const el = a.el || ik(sh, a.ha, 35, 35, a.s ?? 1); return (cut ? line('cut', 18, mix(sh, el, .35), el, a.ha) : '') + line(c, 11, sh, el, a.ha); };
  const mid = p.shF ? mix(p.sh, p.shF, .5) : p.sh, hm = p.hipF ? mix(p.hip, p.hipF, .5) : p.hip;
  const n = Math.hypot(mid[0] - hm[0], mid[1] - hm[1]) || 1, d = p.look || [(mid[0] - hm[0]) / n, (mid[1] - hm[1]) / n];
  const head = p.head || [mid[0] + d[0] * 29 + (p.shF ? 0 : 3), mid[1] + d[1] * 29];
  const back = p.shF && !p.two ? 'b' : 'b2';
  out.push(p.floor === false ? '' : line('obj', 5, [18, G + 3], [282, G + 3]), p.back || '');
  out.push(leg(hipF, p.far, back), arm(shF, p.farArm, p.shF ? 'b' : 'b2'));
  out.push(p.shF
    ? `<path d="M${p.sh}L${p.shF}L${hipF}L${p.hip}Z" fill="var(--b)" stroke="var(--b)" stroke-width="20" stroke-linejoin="round"/>`
    : p.spine ? `<path d="M${p.hip}Q${p.spine} ${p.sh}" fill="none" stroke="var(--b)" stroke-width="27" stroke-linecap="round"/>` : line('b', 27, p.hip, p.sh));
  out.push(leg(p.hip, p.near, 'b'), p.mid || '', `<circle cx="${head[0]}" cy="${head[1]}" r="18.5" fill="var(--cut)"/>`, line('b', 11, mid, head), `<circle cx="${head[0]}" cy="${head[1]}" r="15" fill="var(--b)"/>`, arm(p.sh, p.arm, 'b', 1), p.front || '');
  const z = p.z || 1;
  return z === 1 ? out.join('') : `<g transform="translate(${150 * (1 - z)} ${G * (1 - z)}) scale(${z})">${out.join('')}</g>`;
}
const face = (y, sy, w = 20) => ({ hip: [141, y], hipF: [159, y], sh: [150 - w, sy], shF: [150 + w, sy] });
const chest = sy => ({ arm: { ha: [146, sy + 24], el: [112, sy + 30] }, farArm: { ha: [154, sy + 24], el: [188, sy + 30] } });

const squat = (e, l, load) => {
  const lift = l === 0 ? 11 : 0, an = [134, 200 - lift], hip = mix([118, 118], l === 0 ? [94, 160] : [92, 174], e), sh = mix([hip[0] + 14, hip[1] - 60], [hip[0] + 30, hip[1] - 55], e);
  return { an, hip, sh, near: { an, toe: [158, G - 4] }, far: { an: [an[0] + 6, an[1]], toe: [164, G - 4] }, back: l === 0 ? wedge(134) : '' };
};
const hinge = (e, depth) => {
  const hip = mix([142, 100], [118, 108], e), a = mix(-1.5, depth, e);
  return { hip, sh: [hip[0] + 62 * Math.cos(a), hip[1] + 62 * Math.sin(a)], near: { an: [138, 200] }, far: { an: [144, 200] } };
};
const calf = (e, load) => {
  const an = mix([128, 162], [122, 186], e), hip = [an[0] + 6, an[1] - 103], sh = [hip[0] + 3, hip[1] - 62], toe = [150, 184];
  const f = { an, toe, heel: [an[0] - 5, an[1] + 6] };
  return rig({ z: .8, hip, sh, near: f, far: f, back: box(140, 190, 84, 20, 4) + line('obj', 6, [226, -44], [226, G]), arm: load ? { ha: [hip[0] + 2, hip[1] + 4] } : { ha: [221, sh[1] + 30] }, farArm: { ha: [221, sh[1] + 38] }, front: load ? kettle([hip[0] + 2, hip[1] + 4]) : '' });
};

const FIG = {
  genouMur(e) {
    const dx = mix(12, 33, e), kn = [170 + dx, 200 - Math.sqrt(2704 - dx * dx)], bk = [100, 202], hip = ik(bk, kn, 58, 58, -1), sh = [hip[0] + 9, hip[1] - 62], ha = [221, sh[1] + 24];
    return rig({ hip, sh, near: { an: [170, 200], kn }, far: { an: [54, 203], kn: bk, toe: [38, G - 4], heel: [56, 204] }, back: wall(228), arm: { ha }, farArm: { ha: [221, ha[1] + 10] } });
  },
  squatPorte(e, l) { const s = squat(e, l); return rig({ ...s, back: s.back + wall(188), arm: { ha: [184, 108] }, farArm: { ha: [184, 118] } }); },
  squatSac(e, l) { const s = squat(e, l), ha = [s.sh[0] + 34, s.sh[1] + 22]; return rig({ ...s, arm: { ha }, farArm: { ha }, front: box(ha[0] - 6, ha[1] - 18, 28, 38, 9, 'obj2') }); },
  squatPoids(e, l) { const s = squat(e, l), ha = [s.sh[0] + 30, s.sh[1] + 20]; return rig({ ...s, arm: { ha }, farArm: { ha }, front: kettle(ha) }); },
  mollets(e) { return calf(e); },
  molletsPoids(e) { return calf(e, true); },
  pointes(e) {
    const toe = mix([164, G - 4], [158, 184], e), f = { an: [140, 199], toe };
    return rig({ hip: [106, 101], sh: [104, 39], near: f, far: { an: [146, 199], toe: [toe[0] + 6, toe[1]] }, back: wall(86), arm: { ha: [112, 104] } });
  },
  fente(e, l) {
    const hip = mix([122, 116], l ? [132, 160] : [130, 146], e), sh = [hip[0] + 6, hip[1] - 62];
    return rig({ hip, sh, near: { an: [180, 200] }, far: { an: [66, 188], toe: [78, G - 4], heel: [60, 186] }, back: l ? '' : wall(232), arm: { ha: l ? [hip[0] + 16, hip[1] - 4] : [227, sh[1] + 34] } });
  },
  cuisse(e, l) {
    if (!l) return rig({ hip: [148, 98], sh: [150, 36], far: { an: [150, 200] }, near: { an: mix([104, 142], [118, 114], e), kn: mix([142, 151], [140, 152], e), toe: mix([90, 124], [116, 92], e), heel: mix([106, 144], [122, 116], e) }, back: wall(214), arm: { ha: mix([102, 130], [116, 100], e), el: [118, 66] }, farArm: { ha: [209, 58] } });
    const hip = mix([146, 156], [124, 150], e);
    return rig({ hip, sh: [hip[0] + 4, hip[1] - 62], far: { an: [186, 200] }, near: { an: [92, 152], kn: [108, 200], toe: [84, 130], heel: [96, 154] }, back: box(26, 128, 50, 82, 10), arm: { ha: [hip[0] + 24, hip[1] - 4] } });
  },
  talons(e, l) {
    const c = [36, 22, 10, 0][l] ?? 0, low = [114, 177 - c], hip = mix([138, 158 - c / 3], low, e), sh = [hip[0] + 5, hip[1] - 62], g = { an: [108, 201], kn: [163, 201], toe: [86, G - 3], heel: [104, 199] };
    return rig({ hip, sh, near: g, far: { ...g, kn: [168, 201] }, mid: c ? box(88, 191 - c, 48, c, 7, 'obj2') : '', arm: { ha: [hip[0] + 34, hip[1] - 4] } });
  },
  cavalier(e, l) {
    const y = mix(116, l ? 158 : 142, e), sy = y - mix(62, 46, e), k = mix(44, 58, e);
    return rig({ ...face(y, sy), ...chest(sy), near: { an: [80, 200], kn: [150 - k, y + mix(28, 10, e)], toe: [62, G - 4], heel: [86, G - 5] }, far: { an: [220, 200], kn: [150 + k, y + mix(28, 10, e)], toe: [238, G - 4], heel: [214, G - 5] } });
  },
  get9090(e, l) {
    if (!l) {
      const up = Math.sin(Math.PI * e) * 40, y = 190 - up;
      return rig({ ...face(184, 122), near: { an: [96, 203], kn: [mix(62, 146, e), y], toe: [84, G - 3], heel: [100, G - 4] }, far: { an: [204, 203], kn: [mix(154, 238, e), y], toe: [216, G - 3], heel: [200, G - 4] }, arm: { ha: [100, 200], el: [106, 160] }, farArm: { ha: [200, 200], el: [194, 160] } });
    }
    const y = mix(182, 140, e), sy = y - 62, a = l > 1 ? { arm: { ha: [134, sy - 22], el: [98, sy - 16] }, farArm: { ha: [166, sy - 22], el: [202, sy - 16] } } : chest(sy);
    return rig({ ...face(y, sy), ...a, near: { an: mix([54, 202], [66, 203], e), kn: mix([98, 194], [116, 201], e), toe: [42, G - 3], heel: [60, G - 4] }, far: { an: mix([158, 203], [146, 204], e), kn: mix([210, 196], [190, 201], e), toe: [136, G - 3], heel: [160, G - 4] } });
  },
  switch90(e, l) {
    const up = Math.sin(Math.PI * e) * 40, y = 190 - up;
    return rig({ ...face(184, 122), near: { an: [96, 203], kn: [mix(62, 146, e), y], toe: [84, G - 3], heel: [100, G - 4] }, far: { an: [204, 203], kn: [mix(154, 238, e), y], toe: [216, G - 3], heel: [200, G - 4] }, ...(l > 1 ? chest(122) : { arm: { ha: [100, 200], el: [106, 160] }, farArm: { ha: [200, 200], el: [194, 160] } }) });
  },
  // À quatre pattes, vu de dessus : le genou reste posé, le pied s'écarte.
  rot4(e, l) {
    const a = mix(.02, [.6, .95, 1.1][l] ?? 1.1, e), kn = [170, 138], p = r => [kn[0] + r * Math.sin(a), kn[1] + r * Math.cos(a)];
    return rig({ two: 1, floor: false, back: `<rect x="62" y="-14" width="190" height="228" rx="14" fill="var(--obj)"/>${box(108, 122, 84, 30, 10, 'obj2')}`, hip: [162, 112], hipF: [138, 112], sh: [172, 56], shF: [128, 56], head: [150, 26], near: { kn, an: p(48), toe: p(62), heel: p(48) }, far: { kn: [130, 138], an: [130, 186], toe: [130, 200], heel: [130, 186] }, arm: { ha: [188, 6], el: [184, 32] }, farArm: { ha: [112, 6], el: [116, 32] } });
  },
  rotInt(e) {
    return rig({ two: 1, floor: false, back: `<rect x="86" y="-8" width="128" height="222" rx="14" fill="var(--obj)"/>`, hip: [160, 106], hipF: [140, 106], sh: [172, 46], shF: [128, 46], head: [150, 14], far: { an: [136, 200], kn: [137, 152], toe: [134, 210], heel: [136, 200] }, near: { kn: [166, 156], an: mix([170, 138], [222, 164], e), toe: mix([172, 126], [236, 160], e), heel: mix([170, 140], [220, 165], e) }, farArm: { ha: [146, 22], el: [104, 24] }, arm: { ha: [154, 22], el: [196, 24] } });
  },
  penche(e, l) { const s = hinge(e, l ? .2 : -.15), ha = [s.sh[0] + 3, s.sh[1] + 66]; return rig({ ...s, arm: { ha }, farArm: { ha: [ha[0] + 5, ha[1]] }, front: box(ha[0] - 15, ha[1] - 6, 32, 34, 9, 'obj2') }); },
  sdt(e, l) { const s = hinge(e, l ? .2 : -.15), ha = [s.sh[0] + 3, s.sh[1] + 66]; return rig({ ...s, arm: { ha }, farArm: { ha: [ha[0] + 5, ha[1]] }, front: kettle(ha) }); },
  orteils(e, l) {
    const d = [.3, .42, .52][l] ?? .52, a = mix(-1.5, d, e), hip = mix([142, 100], [114, 107], e), sh = [hip[0] + 62 * Math.cos(a), hip[1] + 62 * Math.sin(a)], b = mix(-1.45, d + (l > 1 ? .3 : .5), e);
    const ha = mix([152, 104], [[168, 180], [168, 192], [170, 203]][l] ?? [170, 203], e);
    return rig({ hip, sh, head: [sh[0] + 30 * Math.cos(b), sh[1] + 30 * Math.sin(b)], near: { an: [130, 200] }, far: { an: [136, 200] }, arm: { ha }, farArm: { ha: [ha[0] + 6, ha[1]] } });
  },
  jambeObjet(e, l) {
    const h = [0, 36, 54][l] ?? 54, a = mix(.06, -[.3, .42, .62][l], e), hip = [92, 188], r = 105;
    return rig({ hip, sh: [76, 128], far: { an: [196, 200], toe: [204, 184], heel: [197, 204] }, near: { an: [hip[0] + r * Math.cos(a), hip[1] + r * Math.sin(a)], kn: [hip[0] + 54 * Math.cos(a), hip[1] + 54 * Math.sin(a)], toe: [hip[0] + (r + 4) * Math.cos(a - .18), hip[1] + (r + 4) * Math.sin(a - .18)], heel: [hip[0] + (r + 2) * Math.cos(a), hip[1] + (r + 2) * Math.sin(a) + 2] }, back: h ? box(166, G - h, 20, h, 5, 'obj2') : '', arm: { ha: [58, 200], s: 1 } });
  },
  papillon(e, l) {
    const c = l ? 0 : 16, y = 180 - c, k = mix(158, l > 1 ? 194 : 180, e);
    return rig({ ...face(y, y - 62), back: c ? box(112, 192, 76, 18, 7, 'obj2') : '', near: { an: [140, 203], kn: [80, k], toe: [150, 206], heel: [138, 206] }, far: { an: [160, 203], kn: [220, k], toe: [150, 206], heel: [162, 206] }, arm: { ha: [142, 196], el: [106, 158] }, farArm: { ha: [158, 196], el: [194, 158] } });
  },
  grenouille(e) {
    const hip = mix([124, 152], [92, 166], e), sh = [hip[0] + 64, mix(150, 162, e)], g = { an: [62, 203], kn: [112, 201], toe: [48, G - 3], heel: [66, 204] };
    return rig({ hip, sh, near: g, far: { ...g, kn: [120, 201] }, arm: { ha: [218, 204], el: [186, 203] } });
  },
  pont(e) { return rig({ hip: mix([136, 194], [140, 156], e), sh: [80, 194], head: [50, 194], near: { an: [194, 200] }, far: { an: [200, 200] }, arm: { ha: [146, 204], el: [112, 204] } }); },
  rotDos(e) {
    const y = mix(196, 62, e), sq = Math.sin(Math.PI * e) * 10;
    return rig({ floor: false, back: `<rect x="34" y="56" width="236" height="122" rx="14" fill="var(--obj)"/>`, hip: [178, 122], sh: [112, 120], head: [80, 119], far: { kn: [214, 162], an: [254, 142], toe: [262, 158], heel: [256, 138] }, near: { kn: [208, 156], an: [250, 134], toe: [258, 150], heel: [252, 130] }, farArm: { ha: [116, 194], el: [114, 158] }, arm: { ha: [116 + sq, y], el: [112 + sq, mix(158, 90, e)] } });
  },
  fenteCaisse(e, l) {
    const hip = mix([118, 112], l ? [136, 146] : [130, 134], e), sh = [hip[0] + 8, hip[1] - 61], ha = [sh[0] + 2, sh[1] + 66];
    return rig({ hip, sh, near: { an: [186, 170], toe: [208, 176], heel: [181, 176] }, far: { an: [64, 188], toe: [76, G - 4], heel: [58, 186] }, back: box(166, 182, 66, 28, 5), arm: { ha }, front: kettle(ha) });
  },
  cossack(e, l) {
    const x = mix(0, -44, e), y = mix(112, l ? 162 : 142, e), sy = y - mix(62, 56, e), f = face(y, sy), mv = p => [p[0] + x, p[1]], c = chest(sy);
    for (const k of ['hip', 'hipF', 'sh', 'shF']) f[k] = mv(f[k]);
    for (const k of ['arm', 'farArm']) c[k] = { ha: mv(c[k].ha), el: mv(c[k].el) };
    return rig({ ...f, ...c, near: { an: [80, 200], kn: mix([108, 158], [64, 152], e), toe: [62, G - 4], heel: [86, G - 5] }, far: { an: [224, 200], kn: mix([192, 158], [172, 180], e), toe: mix([242, G - 4], [230, 184], e), heel: [222, G - 4] } });
  },
  copenhague(e, l) {
    const hip = mix([144, 184], [146, 160], e), sh = [86, 148];
    const top = l ? { kn: mix([196, 172], [198, 154], e), an: [248, 146], toe: [262, 138], heel: [250, 148] } : { kn: [198, 150], an: [240, 150], toe: [254, 146], heel: [238, 152] };
    return rig({ hip, sh, head: [60, 134], far: { kn: mix([184, 200], [192, 188], e), an: mix([226, 202], [234, 198], e), toe: [248, 204], heel: [228, 204] }, near: top, back: box(l ? 226 : 178, 160, l ? 50 : 98, 9, 4) + box(262, 166, 8, 44, 2), farArm: { ha: [118, 204], el: [86, 203] }, arm: { ha: [hip[0] - 8, hip[1] - 14], el: [110, 122] } });
  },
  bascule(e, l) {
    const a = mix(0, l ? .5 : .28, e), kn = [166, 201], hip = [kn[0] - 54 * Math.sin(a), kn[1] - 54 * Math.cos(a)], sh = [hip[0] - 62 * Math.sin(a), hip[1] - 62 * Math.cos(a)], g = { an: [114, 201], kn, toe: [94, G - 3], heel: [112, 203] };
    return rig({ hip, sh, near: g, far: { ...g, kn: [171, 201] }, arm: { ha: [sh[0] + 24, sh[1] + 26] } });
  },
};
// Exercices de la bibliothèque, dans l'ordre de la liste EXTRA.
const kneel = (hx, kx) => ({ kn: [kx, 201], an: [kx - 50, 203], toe: [kx - 66, G - 3], heel: [kx - 48, 204] });
const lift3 = (a, b, c, e) => e < .5 ? mix(a, b, e * 2) : mix(b, c, e * 2 - 1);
Object.assign(FIG, {
  x0(e) { // fente avec rotation
    const sh = [194, 134], a = mix(1.35, -1.5, e), p = d => [sh[0] + d * Math.cos(a), sh[1] + d * Math.sin(a)];
    return rig({ hip: [138, 160], sh, near: { an: [198, 200] }, far: { an: [38, 192], toe: [50, G - 4], heel: [31, 188] }, farArm: { ha: [210, 201] }, arm: { ha: p(68), el: p(35) } });
  },
  x1(e) { // kick lent avec appui
    const kn = lift3([152, 150], [198, 84], [201, 80], e), an = lift3([146, 200], [192, 135], [252, 68], e), toe = lift3([169, 206], [212, 146], [262, 47], e), heel = lift3([141, 206], [187, 139], [256, 74], e);
    return rig({ hip: [150, 98], sh: [142, 37], far: { an: [150, 200] }, near: { kn, an, toe, heel }, back: wall(78), farArm: { ha: [84, 66] }, arm: { ha: [172, 74], el: [160, 74] } });
  },
  x2(e) { // planche latérale, jambe levée
    const hip = [146, 163], a = mix(.3, -.4, e), p = d => [hip[0] + d * Math.cos(a), hip[1] + d * Math.sin(a)];
    return rig({ hip, sh: [86, 148], head: [60, 134], far: { an: [244, 197], toe: [256, 206], heel: [240, 203] }, near: { kn: p(54), an: p(105), toe: [p(116)[0], p(116)[1] - 8], heel: p(106) }, farArm: { ha: [118, 204], el: [86, 203] }, arm: { ha: [138, 148], el: [110, 122] } });
  },
  x3(e) { // cercles de hanche
    const t = e * 2 * Math.PI, kn = [104 - 30 * Math.sin(t), 172 + 28 * Math.cos(t)];
    return rig({ hip: [116, 150], sh: [178, 146], head: [205, 136], far: kneel(116, 118), near: { kn, an: [kn[0] - 50, kn[1] + 2], toe: [kn[0] - 66, kn[1] + 6], heel: [kn[0] - 50, kn[1]] }, front: `<ellipse cx="104" cy="172" rx="30" ry="28" fill="none" stroke="var(--obj2)" stroke-width="4" stroke-dasharray="7 9"/>`, farArm: { ha: [188, 204], el: [185, 175] }, arm: { ha: [182, 204], el: [180, 175] } });
  },
  x4(e) { // genou levé à genoux
    const kn = mix([190, 152], [184, 112], e);
    return rig({ hip: [138, 148], sh: [140, 86], far: kneel(138, 138), near: { kn, an: [kn[0] + 2, kn[1] + 49] }, arm: { ha: [146, 142], el: [116, 118] } });
  },
  x5(e) { // pigeon
    const sh = mix([146, 118], [184, 150], e);
    return rig({ hip: [130, 178], sh, near: { kn: [182, 194], an: [150, 203], toe: [138, 206], heel: [154, 204] }, far: { kn: [80, 197], an: [30, 203], toe: [16, 206], heel: [32, 204] }, arm: { ha: mix([182, 176], [244, 200], e) }, farArm: { ha: mix([188, 176], [248, 202], e) } });
  },
  x6(e) { // papillon, bassin levé (vu de face, mains derrière)
    const y = mix(186, 160, e), sy = mix(134, 126, e), k = mix(176, 150, e);
    return rig({ ...face(y, sy), farArm: { ha: [212, 200], el: [200, 164] }, arm: { ha: [88, 200], el: [100, 164] }, near: { an: [140, 203], kn: [84, k], toe: [150, 206], heel: [138, 206] }, far: { an: [160, 203], kn: [216, k], toe: [150, 206], heel: [162, 206] } });
  },
  x7(e) { // squat grenouille
    const hip = mix([92, 174], [110, 104], e), sh = mix([136, 130], [146, 154], e);
    return rig({ hip, sh, near: { an: [134, 200] }, far: { an: [141, 200] }, arm: { ha: [152, 199] }, farArm: { ha: [158, 199] } });
  },
  x8(e) { // bascule du bassin à genoux
    const hip = mix([126, 150], [152, 150], e);
    return rig({ hip, sh: [140, 88], near: kneel(0, 142), far: kneel(0, 147), arm: { ha: [hip[0] + 4, hip[1] - 6], el: [hip[0] - 26, 118] } });
  },
  x9(e) { return FIG.get9090(e, 0); },
  x10(e) { // table
    const hip = mix([122, 186], [130, 144], e), sh = mix([94, 131], [68, 138], e);
    return rig({ hip, sh, head: mix([84, 102], [40, 128], e), near: { an: [184, 200] }, far: { an: [190, 200] }, arm: { ha: [62, 204] }, farArm: { ha: [68, 204] } });
  },
  x11(e) { // étirement de cuisse au mur
    const hip = mix([128, 162], [108, 150], e);
    return rig({ hip, sh: mix([150, 104], [110, 88], e), far: { an: [172, 200] }, near: { kn: [90, 200], an: [80, 150], toe: [78, 128], heel: [83, 152] }, back: wall(64), arm: { ha: mix([172, 160], [150, 142], e) } });
  },
  x12(e) { // des talons à la montée
    const hip = mix([114, 177], [156, 149], e), sh = mix([119, 115], [146, 88], e), g = { an: [108, 201], toe: [86, G - 3], heel: [104, 199] };
    return rig({ hip, sh, near: { ...g, kn: [163, 201] }, far: { ...g, kn: [168, 201] }, arm: { ha: mix([150, 170], [178, 32], e), s: mix(1, -1, e) } });
  },
  x13(e) { // fente vers jambe tendue
    const hip = mix([140, 158], [99, 148], e), sh = mix([148, 97], [150, 106], e);
    return rig({ hip, sh, near: { an: [192, 199], toe: mix([215, 206], [206, 178], e), heel: [189, 205] }, far: kneel(0, 104), arm: { ha: mix([184, 146], [186, 162], e) } });
  },
  x14(e) { // fente profonde, poussées
    const hip = mix([126, 156], [134, 171], e), sh = [hip[0] + 48, hip[1] - 39];
    return rig({ hip, sh, near: { an: [190, 200] }, far: { kn: mix([88, 194], [83, 184], e), an: [34, 196], toe: [44, G - 4], heel: [27, 190] }, arm: { ha: [212, 202], s: -1 }, farArm: { ha: [218, 202], s: -1 } });
  },
  x15(e) { // chien tête en bas
    const hip = mix([122, 158], [140, 112], e), sh = mix([182, 152], [185, 154], e);
    return rig({ hip, sh, near: { an: [84, 198] }, far: { an: [90, 198] }, arm: { ha: [234, 203] }, farArm: { ha: [240, 203] } });
  },
  x16(e) { // enroulé du dos vers squat
    const hip = lift3([134, 99], [116, 106], [92, 174], e), sh = lift3([136, 37], [152, 154], [130, 124], e), ha = lift3([144, 104], [158, 196], [164, 178], e), sp = lift3([134, 68], [150, 96], [111, 149], e);
    return rig({ hip, sh, spine: sp, head: lift3([139, 8], [146, 180], [148, 99], e), near: { an: [134, 200] }, far: { an: [140, 200] }, arm: { ha }, farArm: { ha: [ha[0] + 6, ha[1]] } });
  },
  x17(e) { // penché assis jambes écartées
    return rig({ hip: [96, 146], sh: mix([100, 84], [153, 122], e), near: { kn: [148, 154], an: [170, 200] }, far: { kn: [140, 142], an: [150, 192], toe: [170, 197], heel: [146, 197] }, back: box(52, 161, 82, 49, 7), arm: { ha: mix([142, 138], [206, 164], e) } });
  },
  x18(e) { // dos rond, dos creux
    return rig({ hip: [110, 152], sh: [174, 150], spine: [142, mix(104, 184, e)], head: mix([198, 176], [203, 130], e), near: kneel(0, 112), far: kneel(0, 118), arm: { ha: [180, 204], el: [177, 177] }, farArm: { ha: [187, 204], el: [183, 177] } });
  },
  x19(e) { // enfant vers cobra
    const up = Math.sin(Math.PI * e), hip = mix([76, 176], [172, 190], e), sh = mix([136, 182], [213, 144], e);
    hip[1] -= up * 34; sh[1] -= up * 22;
    return rig({ hip, sh, head: mix([164, 192], [226, 116], e), near: kneel(0, 121), far: kneel(0, 125), arm: { ha: [204, 204] }, farArm: { ha: [210, 204] } });
  },
  x20(e) { // grands cercles des bras, vu de dessus
    const a = mix(.12, 2.95, e), p = (x, d, k) => [x + k * d * Math.sin(a), 46 + d * Math.cos(a)], f = (x, k) => ({ kn: [x, 152], an: [x + k, 200], toe: [x + 2 * k, 211], heel: [x + k, 200] });
    return rig({ two: 1, z: .84, floor: false, back: `<rect x="86" y="-26" width="128" height="242" rx="14" fill="var(--obj)"/>`, hip: [160, 106], hipF: [140, 106], sh: [172, 46], shF: [128, 46], head: [150, 14], near: f(163, 1), far: f(137, -1), arm: { ha: p(172, 68, 1), el: p(172, 35, 1) }, farArm: { ha: p(128, 68, -1), el: p(128, 35, -1) } });
  },
});
// Planchier pelvien : allongé, genoux pliés. Le rond montre où ça travaille.
const lying = (front) => rig({ hip: [152, 194], sh: [92, 194], head: [60, 192], near: { an: [212, 200] }, far: { an: [219, 200] }, arm: { ha: [150, 205], el: [122, 206] }, front });
const squeeze = e => lying(`<circle cx="156" cy="190" r="${(8 + 9 * e).toFixed(1)}" fill="var(--obj2)" opacity="${(.45 + .55 * e).toFixed(2)}"/><path d="M${156 - 14 * e} 158h-34m12 -10l-12 10l12 10" fill="none" stroke="var(--obj2)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity="${e.toFixed(2)}"/>`);
Object.assign(FIG, {
  pelvSouffle(e) { return lying(`<ellipse cx="126" cy="${(186 - 7 * e).toFixed(1)}" rx="27" ry="${(12 + 13 * e).toFixed(1)}" fill="var(--b)"/><ellipse cx="126" cy="${(186 - 7 * e).toFixed(1)}" rx="15" ry="${(5 + 8 * e).toFixed(1)}" fill="var(--obj2)" opacity=".85"/>`); },
  pelvLong(e) { return squeeze(e); },
  pelvVite(e) { return squeeze(e); },
});
const drawFig = (id, e, l = 0) => FIG[id](e, l);
