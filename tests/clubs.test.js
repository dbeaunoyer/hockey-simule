// La fiche garde les statistiques de chaque club quand un joueur change d'équipe en cours de saison
const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js'), K = require('../src/carriere.js'), C = require('../src/contracts.js'), D = require('../src/draft.js'), T = require('../src/trade.js'), A = require('../src/recits.js'), Ch = require('../src/chronique.js');
const som = (l, j) => l.reduce((t, x) => t + (x.s[j] || 0), 0);

test('un échange en cours de saison sépare les statistiques par club', () => {
  let S = K.assurer(D.assurer(C.assurer(E.newLeague(0))));
  for (let i = 0; i < 12; i++) T.jouer(S);
  const l = t => E.roster(S, t).filter(p => p.p === 'C' && p.s[0] > 3 && !p.inj).sort((a, b) => E.ovr(b) - E.ovr(a))[0], a = l(3), b = l(9), avant = [...a.s];
  assert.deepEqual(E.etapes(a).map(x => x.t), [3]);
  a.t = 9; b.t = 3; [3, 9].forEach(t => S.teams[t].L = E.autoLines(S, t));
  assert.deepEqual(E.etapes(a).map(x => x.t), [3], 'rien ne change avant son premier match au nouveau club');
  for (let i = 0; i < 20 && a.s[0] === avant[0]; i++) T.jouer(S);
  S = E.ouvrir(JSON.stringify(E.compacter(S)));
  const p = S.P[a.i], e = E.etapes(p);
  assert.deepEqual(e.map(x => x.t), [3, 9]);
  assert.deepEqual(e[0].s, avant); p.s.forEach((v, j) => assert.equal(som(e, j), v));
  assert.equal(Ch.cumul(S, p, 3).pj - Ch.cumul(S, p, 9).pj, som([e[0]], 0) - som([e[1]], 0) + (p.car || []).reduce((t, c) => t + (c.t === 3 ? c.s[0] : c.t === 9 ? -c.s[0] : 0), 0));
  // La saison finie, le partage reste dans la carrière, sauvegarde comprise, sans compter deux saisons
  const n = p.car?.length || 0; A.archiver(S);
  const S2 = E.ouvrir(JSON.stringify(E.compacter(S))), q = S2.P[p.i];
  assert.equal(q.car.length, n + 1);
  assert.deepEqual(A.parClub(q.car).slice(-2).map(x => [x.t, x.s[0]]), e.map(x => [x.t, x.s[0]]));
});

test('la nouvelle saison repart d’une seule ligne', () => {
  const S = K.assurer(D.assurer(C.assurer(E.newLeague(0)))), p = E.roster(S, 0)[0];
  p.s[0] = 20; p.eq = 5; p.et = [[4, [8]]]; E.replay(S);
  assert.equal(p.et, undefined); assert.deepEqual(E.etapes(p), []);
});
