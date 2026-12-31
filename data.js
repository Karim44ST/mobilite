// Exercices, versions (de la plus facile à la plus difficile) et séances.
const ZONES = { ch: 'Chevilles', ge: 'Genoux', ha: 'Hanches', ar: "Arrière des jambes", do: 'Dos et épaules', pe: 'Planchier pelvien' };
const EX = {
  genouMur: { but: 'deep squat', n: 'Genou au mur', z: 'ch', cues: ['Talon collé au sol', 'Genou vers le mur', 'Avance lentement'], lv: ['Pied près du mur', 'Pied à une main du mur', 'Pied plus loin, talon au sol'], mat: 'Un mur' },
  squatPorte: { but: 'deep squat', n: 'Squat tenu à une porte', z: 'ch', cues: ['Tiens bien l’encadrement', 'Poitrine haute', 'Respire lentement'], lv: ['Cale sous les talons', 'Talons au sol, avec appui', 'Appui du bout des doigts'], mat: 'Une porte solide, une cale' },
  mollets: { but: 'deep squat', n: 'Mollets sur une marche', z: 'ch', cues: ['Monte sur les pointes', 'Descends lentement', 'Garde un appui'], lv: ['Deux pieds, petite descente', 'Deux pieds, descente complète', 'Descente sur un seul pied'], mat: 'Une marche, un mur' },
  pointes: { but: 'deep squat', n: 'Relevés de pointes', z: 'ch', cues: ['Dos contre le mur', 'Lève les orteils', 'Redescends sans claquer'], lv: ['Pieds près du mur', 'Pieds un peu plus loin', 'Pieds loin du mur'], mat: 'Un mur' },
  fente: { but: 'deep squat', n: 'Fente profonde', z: 'ge', cues: ['Pied avant bien à plat', 'Descends droit', 'Pousse dans le talon'], lv: ['Avec appui, petite descente', 'Sans appui', 'Genou arrière près du sol'], mat: 'Un mur si besoin' },
  cuisse: { but: 'assis sur les talons', n: 'Avant de la cuisse', z: 'ge', cues: ['Serre la fesse', 'Bassin rentré', 'Aucune douleur au genou'], lv: ['Debout, avec appui', 'Genou au sol, pied contre le canapé', 'Même chose, buste bien droit'], mat: 'Un mur ou un canapé' },
  talons: { but: 'assis sur les talons', n: 'Assis sur les talons', z: 'ge', cues: ['Gros orteils joints', 'Fesses sur les talons', 'Zéro douleur, sinon plus haut'], lv: ['Coussin haut', 'Coussin moyen', 'Coussin fin', 'Sans coussin'], mat: 'Un coussin' },
  cavalier: { but: 'kicks et papillon', n: 'Cavalier', z: 'ha', cues: ['Pieds très écartés', 'Pousse les genoux dehors', 'Penche les hanches en arrière'], lv: ['Descente partielle', 'Descente complète', 'Descente et pause en bas'] },
  squatSac: { but: 'deep squat', n: 'Squat avec un sac', z: 'ha', cues: ['Sac contre la poitrine', 'Dos long', 'Genoux vers l’extérieur'], lv: ['Cale sous les talons', 'Talons au sol', 'Sac plus loin devant'], mat: 'Un sac ou une kettlebell légère, une cale' },
  get9090: { but: 'kicks', n: 'Montée depuis le 90/90', z: 'ha', fait: 1, cues: ['Un genou devant, un derrière', 'Pousse dans les genoux', 'Redescends lentement'], lv: ['Rotations assises, mains au sol', 'Montée, mains devant', 'Montée, mains à la tête'] },
  switch90: { but: 'kicks', n: 'Bascule 90/90', z: 'ha', fait: 1, cues: ['Assis, pieds écartés', 'Couche les genoux d’un côté', 'Puis de l’autre, lentement'], lv: ['Mains derrière toi', 'Appui léger des mains', 'Sans les mains'], mat: 'Un tapis' },
  rot4: { but: 'kicks', n: 'Rotation de hanche à 4 pattes', z: 'ha', fait: 1, cues: ['À 4 pattes (vu de dessus)', 'Le pied part vers l’extérieur', 'Genou au sol, bassin immobile'], lv: ['Petite amplitude', 'Amplitude complète', 'Pause de 2 secondes au bout'], mat: 'Un coussin sous les genoux' },
  rotInt: { but: 'kicks', n: 'Rotation interne de hanche', z: 'ha', fait: 1, cues: ['À plat ventre', 'Genou plié à angle droit', 'Le pied part vers l’extérieur'], lv: ['Petite amplitude', 'Amplitude complète', 'Pause de 2 secondes au bout'] },
  penche: { but: 'toucher tes orteils', n: 'Penché avant avec sac', z: 'ar', cues: ['Genoux à peine pliés', 'Recule les fesses', 'Dos long, pas rond'], lv: ['Sac léger, jusqu’aux genoux', 'Jusqu’au milieu des tibias', 'Sac plus lourd'], mat: 'Un sac à dos ou une kettlebell légère' },
  orteils: { but: 'toucher tes orteils', n: 'Mains vers les orteils', z: 'ar', cues: ['Debout, genoux un peu pliés', 'Penche-toi, bras vers les pieds', 'Reste en bas, tête qui pend'], lv: ['Mains sur les tibias', 'Mains aux chevilles', 'Mains aux orteils'] },
  jambeObjet: { but: 'kicks plus hauts', n: 'Jambe par-dessus un objet', z: 'ha', fait: 1, cues: ['Assis, jambe tendue', 'Passe au-dessus lentement', 'Ne te penche pas en arrière'], lv: ['Sans objet', 'Objet bas', 'Objet haut'], mat: 'Un livre ou une bouteille' },
  papillon: { but: 'papillon', n: 'Papillon', z: 'ha', cues: ['Assis, plantes de pieds collées', 'Mains sur les genoux, dos droit', 'Laisse les genoux descendre'], lv: ['Assis sur un coussin', 'Assis au sol', 'Buste penché en avant'], mat: 'Un coussin' },
  grenouille: { but: 'kicks et papillon', n: 'Grenouille', z: 'ha', cues: ['Genoux écartés', 'Avant-bras au sol', 'Recule doucement'], lv: ['Genoux peu écartés', 'Genoux plus larges', 'Pause en arrière'], mat: 'Un tapis' },
  pont: { but: 'échauffer les hanches', n: 'Pont', z: 'ha', fait: 1, cues: ['Pieds à plat', 'Monte le bassin', 'Serre les fesses en haut'], lv: ['Petite montée', 'Montée complète', 'Pause de 2 secondes en haut'] },
  rotDos: { but: 'dos droit en squat', n: 'Rotation du haut du dos', z: 'do', cues: ['Couché sur le côté', 'Ouvre le bras', 'Genoux qui restent collés'], lv: ['Petite ouverture', 'Ouverture complète', 'Pause au sol'] },
  squatPoids: { but: 'deep squat', n: 'Squat profond avec poids', z: 'ch', kg: 1, cues: ['Poids contre la poitrine', 'Descends en 3 secondes', 'Talons au sol'], lv: ['Cale sous les talons', 'Talons au sol', 'Pause en bas'], mat: 'Un poids, une cale' },
  fenteCaisse: { but: 'kicks et deep squat', n: 'Fente, pied sur une caisse', z: 'ha', fait: 1, kg: 1, cues: ['Pied avant sur la caisse', 'Jambe arrière longue', 'Descends lentement'], lv: ['Sans poids', 'Avec poids', 'Descente plus profonde'], mat: 'Une caisse stable, un poids' },
  sdt: { but: 'toucher tes orteils', n: 'Soulevé de terre jambes tendues', z: 'ar', kg: 1, cues: ['Genoux à peine pliés', 'Dos plat', 'Poids près des jambes'], lv: ['Jusqu’aux genoux', 'Jusqu’au milieu des tibias', 'Descente plus lente'], mat: 'Un poids' },
  molletsPoids: { but: 'deep squat', n: 'Mollets avec poids', z: 'ch', kg: 1, cues: ['Monte haut', 'Descends en 3 secondes', 'Garde un appui'], lv: ['Deux pieds', 'Deux pieds, descente complète', 'Un seul pied'], mat: 'Une marche, un poids' },
  cossack: { but: 'kicks et papillon', n: 'Cossack squat', z: 'ha', kg: 1, cues: ['Pieds très écartés', 'Descends sur un côté', 'Talon au sol'], lv: ['Descente partielle, sans poids', 'Descente complète', 'Avec poids'], mat: 'Un poids si besoin' },
  copenhague: { but: 'kicks', n: 'Planche Copenhague', z: 'ha', fait: 1, cues: ['Coude sous l’épaule', 'Bassin haut', 'Corps bien droit'], lv: ['Genou sur le banc', 'Pied sur le banc', 'Pied sur le banc, plus longtemps'], mat: 'Un banc ou une chaise stable' },
  bascule: { but: 'assis sur les talons', n: 'Bascule arrière à genoux', z: 'ge', cues: ['Buste droit', 'Penche-toi à peine', 'Arrête si le genou gêne'], lv: ['Très petite amplitude', 'Petite amplitude', 'Amplitude moyenne'], mat: 'Un tapis épais' },
  pelvSouffle: { but: 'relâcher le bassin', n: 'Respiration du ventre', z: 'pe', cues: ['Le ventre se gonfle', 'Souffle lentement', 'Relâche tout le bassin'], lv: ['Allongé ou assis'] },
  pelvLong: { but: 'soutien du bassin', n: 'Contractions longues', z: 'pe', cues: ['Comme pour retenir un gaz', 'Fesses et ventre relâchés', 'Continue de respirer'], lv: ['Serre 5 secondes', 'Serre 7 secondes', 'Serre 10 secondes'] },
  pelvVite: { but: 'soutien du bassin', n: 'Contractions rapides', z: 'pe', cues: ['Serre d’un coup', 'Relâche complètement', 'Ne bloque pas ta respiration'], lv: ['Allongé ou assis'] },
};
// Autres exercices repérés dans les vidéos, à tester.
const EXTRA = [
  ['Fente avec rotation', 'ha', 'Fente longue, une main au sol, l’autre bras vers le plafond.', 3, '5 par côté'],
  ['Kicks lents avec appui', 'ha', 'Une main sur un appui, monte le genou puis tends la jambe lentement.', 5, '6 par côté'],
  ['Planche latérale, jambe levée', 'ha', 'Sur le coude, lève la jambe du haut et tiens.', 5, '2 × 15 s par côté'],
  ['Cercles de hanche', 'ha', 'À quatre pattes, dessine un grand cercle avec le genou.', 4, '5 cercles par côté'],
  ['Genou levé à genoux', 'ha', 'Un genou au sol, monte l’autre genou et tiens 2 secondes.', 7, '8 par côté'],
  ['Pigeon', 'ha', 'Jambe avant pliée devant toi, jambe arrière longue.', 8, '30 s par côté'],
  ['Papillon, bassin levé', 'ha', 'Plantes collées, mains derrière, lève le bassin.', 12, '10 fois'],
  ['Squat grenouille', 'ha', 'Mains aux pieds, monte et descends le bassin. Facile : cale sous les talons, mains sur les tibias.', 15, '8 fois'],
  ['Bascule du bassin à genoux', 'ha', 'À genoux, mains aux hanches, bascule le bassin en avant puis en arrière.', 6, '10 fois'],
  ['Genoux d’un côté à l’autre', 'ha', 'Assis, mains derrière, laisse tomber les genoux à droite puis à gauche.', 9, '10 fois au total'],
  ['Table', 'ha', 'Mains derrière, monte le bassin jusqu’à être plat comme une table.', 14, '8 fois'],
  ['Étirement de cuisse au mur', 'ge', 'Genou au sol près du mur, tibia contre le mur, buste droit.', 10, '2 × 30 s par côté'],
  ['Des talons à la montée', 'ge', 'Assis sur les talons, monte en poussant les hanches en avant.', 14, '8 fois'],
  ['Fente vers jambe tendue', 'ar', 'Depuis une fente, recule les fesses et tends la jambe avant.', 8, '8 par côté'],
  ['Fente profonde, 6 poussées', 'ar', 'Mains au sol, 6 petites poussées, puis tends la jambe arrière.', 13, '6 poussées, puis 30 s par côté'],
  ['Chien tête en bas', 'ar', 'Mains et pieds au sol, pousse les fesses vers le haut.', 3, '2 × 30 s'],
  ['Enroulé du dos vers squat', 'ar', 'Descends en enroulant le dos, puis passe en squat large. Sans poids au début.', 12, '6 fois'],
  ['Penché assis jambes écartées', 'ar', 'Assis sur un banc, penche le buste en avant, dos long.', 15, '2 × 30 s'],
  ['Dos rond, dos creux', 'do', 'À quatre pattes, arrondis puis creuse le dos.', 14, '8 fois'],
  ['Enfant vers cobra', 'do', 'Assis sur les talons bras devant, puis avance en ouvrant la poitrine.', 3, '8 fois'],
  ['Grands cercles des bras', 'do', 'À plat ventre, fais passer les bras du dos vers l’avant.', 1, '10 fois'],
].map(([n, z, d, v, q], i) => ({ id: 'x' + i, n, z, d, v, q }));

// Ce que chaque exercice travaille, en mots simples.
const MUS = {
  genouMur: 'chevilles et mollets', squatPorte: 'chevilles, hanches et cuisses', mollets: 'mollets', pointes: 'devant des tibias',
  fente: 'cuisses, fesses et hanches', cuisse: 'devant de la cuisse et de la hanche', talons: 'devant des cuisses, dessus des pieds',
  cavalier: 'intérieur des cuisses et hanches', squatSac: 'chevilles, hanches et dos', get9090: 'rotation des hanches et fesses',
  switch90: 'rotation des hanches', rot4: 'rotation interne des hanches', rotInt: 'rotation interne des hanches',
  penche: 'arrière des cuisses et fesses', orteils: 'arrière des cuisses et mollets', jambeObjet: 'devant des hanches et abdos',
  papillon: 'intérieur des cuisses', grenouille: 'intérieur des cuisses', pont: 'fesses et arrière des cuisses', rotDos: 'haut du dos et poitrine',
  squatPoids: 'cuisses, fesses et chevilles', fenteCaisse: 'cuisses, fesses et hanches', sdt: 'arrière des cuisses et fesses', molletsPoids: 'mollets',
  cossack: 'intérieur des cuisses et fesses', copenhague: 'intérieur des cuisses et abdos', bascule: 'devant des cuisses',
  pelvSouffle: 'respiration et relâchement du bassin', pelvLong: 'planchier pelvien', pelvVite: 'planchier pelvien',
  x0: 'hanches et haut du dos', x1: 'hanches, cuisses et équilibre', x2: 'côté des hanches et abdos', x3: 'contrôle des hanches', x4: 'devant des hanches',
  x5: 'fesses et hanches', x6: 'fesses et intérieur des cuisses', x7: 'hanches, chevilles et cuisses', x8: 'bassin, abdos et fesses', x9: 'rotation des hanches',
  x10: 'fesses, épaules et dos', x11: 'devant de la cuisse et de la hanche', x12: 'cuisses et fesses', x13: 'arrière des cuisses', x14: 'hanches et arrière des cuisses',
  x15: 'arrière des jambes et épaules', x16: 'dos et arrière des cuisses', x17: 'arrière et intérieur des cuisses', x18: 'dos', x19: 'dos et épaules', x20: 'épaules',
};
const R = (reps, tempo, t) => ({ reps, tempo, t }), H = (hold, t = 'reste en position') => ({ hold, t });
const PROG = {
  A: { n: 'Chevilles et genoux', but: 'deep squat, assis sur les talons', list: [
    { x: 'genouMur', sets: 2, sides: 1, parts: [R(10, 2.5, 'Balance'), H(30)] },
    { x: 'pointes', sets: 2, parts: [R(15, 2.5)] },
    { x: 'squatPorte', sets: 3, parts: [H(45)] },
    { x: 'mollets', sets: 2, parts: [R(10, 4, 'Jambes tendues'), R(10, 4, 'Genoux fléchis')] },
    { x: 'fente', sets: 2, sides: 1, parts: [R(6, 4)] },
    { x: 'cuisse', sets: 2, sides: 1, parts: [H(45)] },
    { x: 'talons', sets: 1, parts: [R(10, 3, 'Petites bascules'), H(30)] }] },
  // c : nombre de tours. Les exercices marqués s'enchaînent en circuit.
  B: { n: 'Hanches, orteils, kicks', but: 'kicks, orteils, papillon', list: [
    { x: 'jambeObjet', c: 3, sets: 1, sides: 1, parts: [R(10, 3)] },
    { x: 'switch90', c: 3, sets: 1, parts: [R(10, 4, 'gauche puis droite')] },
    { x: 'pont', c: 3, sets: 1, parts: [R(10, 3)] },
    { x: 'rot4', c: 3, sets: 1, sides: 1, parts: [R(10, 3)] },
    { x: 'cavalier', sets: 2, parts: [R(10, 4)] },
    { x: 'penche', sets: 2, parts: [R(10, 4)] },
    { x: 'orteils', sets: 2, parts: [H(45, 'reste, sans forcer')] },
    { x: 'papillon', sets: 1, parts: [R(10, 4, 'pousse contre tes mains'), H(60, 'reste, sans forcer')] }] },
  P: { n: 'Séance avec poids', but: 'garder la souplesse gagnée', list: [
    { x: 'pont', sets: 1, parts: [R(12, 3)] },
    { x: 'rotDos', sets: 1, sides: 1, parts: [R(6, 4)] },
    { x: 'squatPoids', sets: 3, man: 8 },
    { x: 'fenteCaisse', sets: 3, sides: 1, man: 8 },
    { x: 'sdt', sets: 3, man: 8 },
    { x: 'molletsPoids', sets: 3, man: 10 },
    { x: 'cossack', sets: 2, sides: 1, man: 8 },
    { x: 'copenhague', sets: 2, sides: 1, parts: [H(20)] },
    { x: 'bascule', sets: 2, man: 6 }] },
  L: { n: 'Soir léger', but: 'papillon, orteils, talons', list: [
    { x: 'papillon', sets: 1, parts: [R(10, 4, 'pousse contre tes mains'), H(60, 'reste, sans forcer')] },
    { x: 'orteils', sets: 2, parts: [H(45, 'reste, sans forcer')] },
    { x: 'talons', sets: 2, parts: [H(30)] }] },
  K: { n: 'Planchier pelvien', but: 'soutien du bassin et vessie', list: [
    { x: 'pelvSouffle', sets: 1, parts: [{ reps: 5, tempo: 8, duo: ['Inspire', 'Souffle'], doux: 1 }] },
    { x: 'pelvLong', sets: 1, parts: [{ reps: 8, tempo: 10, tempos: [10, 14, 20], duo: ['Serre', 'Relâche le muscle'] }] },
    { x: 'pelvVite', sets: 1, parts: [{ reps: 10, tempo: 4, duo: ['Serre', 'Relâche le muscle'] }] }] },
  // Le bonus travaille l'autre zone, pour ne pas surcharger celle du soir.
  bA: { n: 'Bonus papillon et orteils', list: [
    { x: 'papillon', sets: 1, parts: [R(10, 4, 'pousse contre tes mains'), H(60, 'reste, sans forcer')] },
    { x: 'orteils', sets: 2, parts: [H(45, 'reste, sans forcer')] }] },
  bB: { n: 'Bonus squat et chevilles', list: [
    { x: 'genouMur', sets: 1, sides: 1, parts: [H(45)] },
    { x: 'squatPorte', sets: 2, parts: [H(45)] }] },
};
const POS = [
  { id: 'squat', n: 'Deep squat', vue: 'de profil', opt: ['Talons décollés', 'Avec cale', 'Talons au sol'], fig: ['squatSac', 1] },
  { id: 'talons', n: 'Assis vers les talons', vue: 'de profil', opt: ['Loin', 'Presque', 'Touché'], fig: ['talons', 3] },
  { id: 'papillon', n: 'Papillon', vue: 'de face', opt: ['Loin', 'Presque', 'Touché'], fig: ['papillon', 1] },
  { id: 'orteils', n: 'Penché vers les orteils', vue: 'de profil', opt: ['Loin', 'Presque', 'Touché'], fig: ['orteils', 2] },
];

// Transforme une séance en suite d'étapes chronométrées.
function compile(key, set, skip = [], reps = {}, level = () => 0) {
  const steps = [], h = set.hold, seen = [];
  const push = s => steps.push(s), tempo = (p, x) => p.tempos ? p.tempos[level(x)] : p.tempo;
  const src = PROG[key].list, grp = src.filter(i => i.c), list = [];
  src.forEach(it => { if (!it.c) list.push(it); else if (it === grp[0]) for (let t = 1; t <= it.c; t++) grp.forEach(g => list.push({ ...g, tour: t })); });
  list.forEach((it, n) => {
    if (skip.includes(it.x)) return;
    if (!seen.includes(it.x)) seen.push(it.x);
    const no = seen.indexOf(it.x) + 1, base = { x: it.x, no, item: n }, sides = it.sides ? ['Côté gauche', 'Côté droit'] : [''];
    for (let s = 1; s <= it.sets; s++) sides.forEach((side, si) => {
      const first = s === 1 && si === 0;
      const lab = { ...base, side, set: it.tour || s, sets: it.c || it.sets, tour: it.tour };
      if (first && !it.same) push({ ...lab, k: 'prep', dur: set.prep + (it.tour > 1 && it.x === grp[0].x ? 10 : 0) });
      else if (it.sides && si === 1) push({ ...lab, k: 'side', dur: it.man ? 15 : 5 });
      else push({ ...lab, k: 'rest', dur: it.man ? set.rest : 10 });
      if (it.man) push({ ...lab, k: 'man', reps: reps[it.x] || it.man, est: (reps[it.x] || it.man) * 5 });
      else it.parts.forEach(p => push(p.reps
        ? { ...lab, k: 'reps', reps: p.reps, tempo: tempo(p, it.x), dur: p.reps * tempo(p, it.x), t: p.t, duo: p.duo, doux: p.doux }
        : { ...lab, k: 'hold', dur: Math.round(p.hold * h / 5) * 5, t: p.t }));
    });
  });
  return { steps, count: seen.length, ids: seen, sec: steps.reduce((a, s) => a + (s.dur || s.est), 0) };
}
