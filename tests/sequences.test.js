// Les séquences de jeu : les buts viennent d'une situation, et les habiletés font la différence
const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js');
const S = E.newLeague(3), SIT = ['echappee', 'surnombre', 'revirement', 'retour', 'deviation', 'enclave', 'cercle', 'pointe'];
const jouer = (n, regler) => Array.from({ length: n }, (_, i) => {
  const h = i % 32, m = E.mk(S, { h, a: (h + 1 + (i / 32 | 0) % 31) % 32 });
  regler?.(m); while (!m.over) { if (m.attente) m.decider(i % 2 === 0); else m.step(); }
  return m;
});
const ms = jouer(320), n = ms.length * 2, moy = f => ms.reduce((t, m) => t + m.sd.reduce((x, s, k) => x + f(s, m, k), 0), 0) / n;

test('les matchs gardent des chiffres de vraie ligue', () => {
  const buts = moy(s => s.sc), tirs = moy(s => s.sog.reduce((a, b) => a + b, 0)), an = moy(s => s.pp[0]) / moy(s => s.pp[1]);
  assert.ok(buts > 2.7 && buts < 3.5, `buts ${buts}`); assert.ok(tirs > 27 && tirs < 33, `tirs ${tirs}`); assert.ok(an > .15 && an < .26, `avantage ${an}`);
});

test('chaque sorte de chance donne des buts, et une échappée vaut plus qu’un tir de la pointe', () => {
  const c = q => moy((s, m, k) => m.jeu?.[k][q] || 0), taux = q => c('but_' + q) / c(q);
  for (const q of SIT) assert.ok(c('but_' + q) > 0, q);
  assert.ok(taux('echappee') > taux('cercle') && taux('surnombre') > taux('cercle') && taux('cercle') > taux('pointe'));
});

test('le sommaire tient : buts, tirs et arrêts concordent, et le récit nomme le bon camp', () => {
  for (const m of ms) m.sd.forEach((s, k) => {
    assert.equal(m.goals.filter(g => g[0] === k).length + (m.x === 'TB' && s.sc > m.sd[1 - k].sc ? 1 : 0), s.sc);
    assert.ok(Object.values(s.b).every(b => b.every(v => Number.isFinite(v))));
  });
  for (const m of ms) for (const l of m.log) assert.doesNotMatch(l.x, /undefined|null|NaN/);
  // Celui qui perd la rondelle n'est jamais celui qui marque
  for (const m of ms) for (const l of m.log.filter(l => l.ty === 'goal')) { const [, sh, de] = l.x.match(/^But de ([^,(]+?)(?: \(.*?\))?, .*?(?:revirement de|perdue par|cadeau de|rondelle à|zone de) ([^,.]+?)(?: dans| près|,|\.)/) || []; if (sh) assert.notEqual(sh, de, l.x); }
});

test('à cote semblable, les rapides s’échappent et les costauds prennent les retours', () => {
  const pj = {}, q = {};
  for (const m of ms) m.sd.forEach((s, k) => { for (const i in s.b) pj[i] = (pj[i] || 0) + 1; for (const i in m.jeu[k].par) for (const x in m.jeu[k].par[i]) { const o = q[i] ||= {}; o[x] = (o[x] || 0) + m.jeu[k].par[i][x]; } });
  const l = S.P.filter(p => pj[p.i] >= 8 && p.p !== 'G' && p.p !== 'D' && E.ovr(p) >= 68 && E.ovr(p) <= 80);
  const ecart = (h, x) => { const t = [...l].sort((a, b) => h(b) - h(a)), c = t.length / 4 | 0, f = g => g.reduce((s, p) => s + (q[p.i]?.[x] || 0), 0) / g.reduce((s, p) => s + pj[p.i], 0); return f(t.slice(0, c)) / f(t.slice(-c)); };
  assert.ok(ecart(p => E.hab(p, 'vit') + E.hab(p, 'acc'), 'echappee') > 1.2); assert.ok(ecart(p => p.a[6], 'retour') > 1.2);
});

test('l’écran Tactique annonce ce que le moteur fait', () => {
  const base = { fore: 'eq', style: 'neutre', ment: 3, phys: 3, use: 'eq', conf: 'libre', pp: '131', pk: 'box', g: 'b2b', pull: 2 };
  const essai = T => { const l = jouer(320, m => { m.ajuster = () => {}; m.sd.forEach((s, k) => { s.T = { ...base, ...(k ? {} : T) }; m.refit(s); }); }), som = k => l.reduce((t, m) => t + m.sd[k].sog.reduce((a, b) => a + b, 0), 0); return [som(0), som(1)]; };
  const n0 = essai({}), agr = essai({ fore: 'agr' }), trap = essai({ fore: 'trap' }), vol = essai({ style: 'vol' });
  assert.ok(agr[0] > n0[0], 'agressif : plus de tirs'); assert.ok(trap[1] < n0[1], 'trappe : moins de tirs contre'); assert.ok(vol[0] > n0[0] * 1.03, 'volume : plus de tirs');
});
