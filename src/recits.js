/* Les récits de la saison : déclarations d'après-match, crises de vestiaire et mémoire de la ligue. Aucun accès à la page. */
const Recits = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const V = typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js');
  const R = Math.random, parmi = a => a[Math.floor(R() * a.length)], borne = x => Math.max(0, Math.min(100, x));
  const COACHS = ['Gaétan Roy', 'Pierre-Luc Simard', 'Mario Lavigne', 'Yvon Drouin', 'Serge Paradis', 'André Morency', 'Claude Bérubé', 'Dany Lafrance'];
  let banc = null;
  const coach = t => banc?.(t) || COACHS[t % COACHS.length];
  const brancher = f => { banc = f; };
  const nom = p => `${p.f} ${p.l}`;
  const annee = S => `${2025 + S.yr}-${String(26 + S.yr).slice(-2)}`;

  function assurer(S) {
    S.records ||= {}; S.riv ||= {}; S.chandails ||= []; S.candidats ||= [];
    return S;
  }
  const record = (S, cle, v, p, detail) => { if (v > 0 && v > (S.records[cle]?.v ?? 0)) S.records[cle] = { v, i: p.i, qui: nom(p), t: p.t, detail: detail || annee(S) }; };

  /* ---------- Après la sirène ---------- */
  function declarations(S, b) {
    const k = b.h === S.me ? 0 : 1, adv = S.teams[k ? b.h : b.a], pour = b.s[k], contre = b.s[1 - k], gagne = pour > contre;
    const eq = k ? b.a : b.h, pts = {};
    for (const g of b.go) if (g[0] === k) for (const i of [g[3], g[4], g[5]]) if (i >= 0) pts[i] = (pts[i] || 0) + 1;
    const [meilleur, n] = Object.entries(pts).sort((a, c) => c[1] - a[1])[0] || [];
    const gardien = S.P[b.g[k]], vedette = meilleur !== undefined ? S.P[+meilleur] : gardien;
    const l = [[coach(eq), 'entraîneur-chef', gagne
      ? parmi(contre === 0 ? [`Quand ${gardien.l} joue comme ça, mon travail est facile.`, 'On n’a rien donné. C’est l’identité qu’on veut.'] : pour - contre >= 3 ? ['Soixante minutes complètes. Je n’ai pas à chercher bien loin.', 'Les quatre trios ont contribué, c’est ça qu’on veut.'] : ['On a gagné les petites batailles en fin de match.', 'Pas parfait, mais on a trouvé une façon.'])
      : parmi(contre - pour >= 3 ? ['C’est inacceptable. On va se parler à l’entraînement, et pas doucement.', 'Je ne pointe personne. On a tous été mauvais, moi le premier.'] : [`${adv.city} a été plus opportuniste que nous.`, 'Les chances étaient là. Il faut les enterrer.'])]];
    if (vedette) l.push([nom(vedette), vedette.p === 'G' ? 'gardien' : `${n} point${n > 1 ? 's' : ''}`, gagne
      ? parmi(['Les gars m’ont mis la rondelle sur la palette, je n’avais qu’à finir.', 'Le plus important, ce sont les deux points.', 'On sent que la chambre y croit.'])
      : parmi(['Mes points ne valent rien quand on perd.', 'On va regarder la vidéo et passer au prochain.'])]);
    if (!gagne && gardien !== vedette) l.push([nom(gardien), 'gardien', parmi(['J’aurais aimé en arrêter un ou deux de plus.', 'Je ne veux pas jeter le blâme sur personne.'])]);
    S.apres = { d: S.d, adv: adv.id ?? (k ? b.h : b.a), pour, contre, eq, lignes: l };
    for (const [i, x] of Object.entries(pts)) if (x >= 3) record(S, 'matchPts', x, S.P[+i], `contre ${adv.city}, ${annee(S)}`);
  }

  /* ---------- Le vestiaire ---------- */
  const ligne = (S, c) => Eng.roster(S, S.me).filter(p => !p.inj).sort((a, b) => c(a) - c(b));
  function crise(S) {
    if (S.evt && (S.d - S.evt.d > 8 || S.d < S.evt.d || [S.evt.a, S.evt.b].some(i => i !== undefined && S.P[i].t !== S.me))) {
      if (S.d - S.evt.d > 8) Eng.roster(S, S.me).forEach(p => p.moral = borne(V.moral(p) - 3));
      S.evt = null;
    }
    if (S.evt || S.ph !== 'season' || S.r < 6 || (S.dernEvt !== undefined && S.d - S.dernEvt < [45, 30, 20][S.dose ?? 1] && S.d >= S.dernEvt)) return;
    const f = S.res.map(r => r.find(b => b.h === S.me || b.a === S.me)).filter(Boolean).slice(-4).map(b => b.s[b.h === S.me ? 0 : 1] > b.s[b.h === S.me ? 1 : 0]);
    const creux = f.filter(x => !x).length >= 3, moral = V.equipe(S);
    if (R() > (creux ? .3 : moral < 55 ? .25 : .03)) return;
    const bas = ligne(S, p => V.moral(p)), cap = S.P[S.capitaine];
    if (cap && cap.t === S.me && (creux || R() < .5)) {
      S.evt = { type: 'capitaine', a: cap.i, d: S.d, titre: `${nom(cap)}, ton capitaine, demande à te parler`, texte: creux ? '« Les gars se regardent. Il faut que quelque chose bouge, ou que tu viennes leur dire que tu y crois. »' : '« Le moral est fragile dans la chambre. Je voulais que tu l’apprennes de moi. »',
        choix: ['Je vous fais confiance. Personne ne bouge.', 'Je vais chercher du renfort.', 'C’est à toi de tenir la chambre.'] };
    } else {
      const a = bas[0], b = parmi(bas.slice(-8));
      if (!a || !b || a === b) return;
      S.evt = { type: 'chicane', a: a.i, b: b.i, d: S.d, titre: `Ça brasse entre ${nom(a)} et ${nom(b)}`, texte: `Des mots ont été échangés à l’entraînement. ${a.l} reproche à ${b.l} de ne pas se replier.`,
        choix: [`Appuyer ${a.l}`, `Appuyer ${b.l}`, 'Les enfermer dans ton bureau'] };
    }
    S.dernEvt = S.d;
  }
  // Le marché fermé, le capitaine ne peut plus réclamer un échange : le propos et les réponses changent
  function ajuster(S) {
    const x = S.evt, Tr = typeof Trade !== 'undefined' ? Trade : require('./trade.js');
    if (!x || x.type !== 'capitaine' || x.tard || S.ph !== 'season' || Tr.ouvert(S)) return;
    x.tard = true;
    x.texte = '« Le marché est fermé, tout le monde le sait. Les gars se demandent si la saison vaut encore la peine. Viens leur dire. »';
    x.choix = ['On finit avec ce groupe. J’y crois.', 'Les changements viendront cet été. Montrez-moi qui reste.', 'C’est à toi de tenir la chambre.'];
  }
  function regler(S, n) {
    ajuster(S);
    const x = S.evt; if (!x) return null;
    if (x.type === 'coach') { S.dernEvt = S.d; return (typeof Relations !== 'undefined' ? Relations : require('./relations.js')).regler(S, n); }
    const tous = d => Eng.roster(S, S.me).forEach(p => p.moral = borne(V.moral(p) + d)), un = (i, d) => S.P[i].moral = borne(V.moral(S.P[i]) + d);
    let mot;
    if (x.type === 'capitaine') {
      if (n === 0) { tous(3); S.confiance = borne(S.confiance - 2); mot = 'La chambre respire. Le propriétaire trouve que tu attends beaucoup.'; }
      else if (n === 1 && x.tard) {
        // Ceux qui jouent pour un contrat se réveillent ; les autres encaissent
        Eng.roster(S, S.me).forEach(p => p.moral = borne(V.moral(p) + (p.k?.an <= 1 && !p.k.prol ? 4 : -2)));
        mot = 'Ceux qui sont en fin de contrat ont compris. Les autres ont trouvé ça froid.';
      }
      else if (n === 1) { tous(1); S.renfort = S.d; un(x.a, 4); mot = 'Le capitaine repart rassuré. Il s’attend à voir du mouvement d’ici un mois.'; }
      else { const fort = S.P[x.a].a[12] >= 13; tous(fort ? 4 : -4); un(x.a, fort ? 2 : -6); mot = fort ? 'Il prend la chambre en main.' : 'Il n’avait pas les épaules pour ça.'; }
    } else if (n < 2) { const [oui, non] = n === 0 ? [x.a, x.b] : [x.b, x.a]; un(oui, 8); un(non, -12); mot = `${S.P[non].l} sort de ton bureau en claquant la porte.`; }
    else if (R() < .65) { un(x.a, 5); un(x.b, 5); mot = 'Poignée de main. L’affaire est close.'; }
    else { un(x.a, -5); un(x.b, -5); tous(-1); mot = 'La rencontre tourne mal.'; }
    S.evt = null;
    return mot;
  }

  /* ---------- Après chaque journée ---------- */
  function apres(S, matchs) {
    assurer(S);
    const b = (matchs || []).find(z => z.h === S.me || z.a === S.me);
    if (b) declarations(S, b);
    for (const m of matchs || []) {
      const buts = {};
      for (const g of m.go) buts[g[3]] = (buts[g[3]] || 0) + 1;
      for (const [i, x] of Object.entries(buts)) if (x >= 3) record(S, 'matchButs', x, S.P[+i], `en un match, ${annee(S)}`);
    }
    crise(S);
  }

  /* ---------- La mémoire ---------- */
  // Fiche contre chaque club, saison en cours comprise
  function rivalites(S) {
    assurer(S);
    const tot = {};
    for (const t of S.teams) if (t.id !== S.me) tot[t.id] = { t: t.id, v: 0, d: 0, series: 0, gagnees: 0, ...S.riv[t.id] };
    for (const r of S.res) for (const m of r) if (m.h === S.me || m.a === S.me) { const k = m.h === S.me ? 0 : 1, x = tot[k ? m.h : m.a]; m.s[k] > m.s[1 - k] ? x.v++ : x.d++; }
    for (const s of (S.po || []).flat()) if ((s.a === S.me || s.b === S.me) && s.w.includes(4)) { const x = tot[s.a === S.me ? s.b : s.a]; x.series++; if (s.w[s.a === S.me ? 0 : 1] === 4) x.gagnees++; }
    return Object.values(tot).sort((a, b) => (b.series - a.series) * 100 + (b.v + b.d) - (a.v + a.d) || Math.abs(a.v - a.d) - Math.abs(b.v - b.d));
  }
  /* Avant de repartir à zéro : la saison entre dans les carrières, les records et les rivalités. */
  function archiver(S) {
    assurer(S);
    if (S.archive === S.yr) return;
    S.archive = S.yr;
    (typeof Carriere !== 'undefined' ? Carriere : require('./carriere.js')).noterSaison(S);
    for (const [titre, i] of S.aw || []) (S.P[i].fil ||= []).push([annee(S), titre]);
    if (S.champ != null) for (const p of Eng.roster(S, S.champ)) { (p.fil ||= []).push([annee(S), 'Champion de la Coupe War Room']); Eng.vivre(S, p, 'coupe'); }
    S.riv = Object.fromEntries(rivalites(S).map(x => [x.t, x]));
    for (const p of S.P) {
      // Un joueur renvoyé à l'école en fin d'année garde les matchs joués en haut
      const t = p.t >= 0 ? p.t : p.eq, e = Eng.etapes(p);
      if (t === undefined || !(p.s[0] || p.q[0])) continue;
      (p.car ||= []).push({ an: annee(S), t, s: [...p.s], q: [...p.q], sal: p.k?.sal, ...(e.length > 1 ? { e: e.map(x => [x.t, x.s]) } : {}) });
      if (p.p === 'G') { record(S, 'saisonVict', p.s[1], p); record(S, 'saisonBl', p.s[6], p); }
      else { record(S, 'saisonPts', Eng.pts(p.s), p); record(S, 'saisonButs', p.s[1], p); }
    }
  }
  // Une saison partagée entre deux clubs compte une ligne pour chacun
  const parClub = l => l.flatMap(x => x.e ? x.e.map(([t, s]) => ({ ...x, t, s, e: undefined })) : [x]);
  // Ce qu'un joueur a fait dans ton uniforme
  function chezNous(S, p) {
    const l = parClub(p.car || []).filter(x => x.t === S.me), g = p.p === 'G';
    return { saisons: l.length, pj: l.reduce((s, x) => s + x.s[0], 0), total: l.reduce((s, x) => s + (g ? x.s[1] : Eng.pts(x.s)), 0) };
  }
  const merite = (S, p) => { const c = chezNous(S, p); return c.saisons >= 6 || (c.saisons >= 3 && c.total >= (p.p === 'G' ? 70 : 140)); };
  // Les retraités qui ont marqué le club
  function chandails(S) {
    assurer(S);
    for (const p of S.P) if (p.t === -2 && p.car && merite(S, p) && !S.candidats.includes(p.i) && !S.chandails.some(x => x.i === p.i)) S.candidats.push(p.i);
  }
  function honorer(S, i, oui = true) {
    assurer(S);
    if (!S.candidats.includes(i)) return false;
    S.candidats = S.candidats.filter(x => x !== i);
    if (oui) { const p = S.P[i]; S.chandails.push({ i, n: p.n, qui: nom(p), an: annee(S), ...chezNous(S, p), g: p.p === 'G' }); S.fans = borne((S.fans ?? 50) + 5); }
    return true;
  }

  /* Portrait en phrases : tiré des attributs, des priorités de contrat et de l'humeur du moment.
     Le choix des tournures est stable pour un même joueur. */
  function portrait(S, p) {
    const Neg = typeof Negociation !== 'undefined' ? Negociation : require('./negotiation.js');
    const g = p.p === 'G', N = g ? Eng.GK : Eng.SK;
    const choisir = (liste, sel) => liste[(p.i * 31 + p.l.length * 7 + sel) % liste.length];
    // Seuls les centres font des mises au jeu
    const tri = N.map((n, j) => [n.toLowerCase(), p.a[j]]).filter(([n]) => p.p === 'C' || n !== 'mises au jeu').sort((a, b) => b[1] - a[1]);
    const phrases = [`${choisir(['Ses atouts', 'Ses forces', 'Ce qui le distingue'], 0)} : ${tri[0][0]} et ${tri[1][0]}. ${choisir(['Il reste du travail à faire', 'Son point à améliorer', 'On le voit moins à l’aise sur ce plan'], 1)} : ${tri.at(-1)[0]}.`];
    if (!g) {
      const dis = p.a[11], combat = p.a[12];
      phrases.push(combat >= 14 ? choisir(['Il ne recule devant personne et finit ses mises en échec.', 'Il joue chaque présence comme si c’était la dernière.'], 2)
        : combat <= 8 ? choisir(['Il évite le jeu robuste et mise sur son talent.', 'Les soirs rudes, on le remarque moins.'], 2)
          : choisir(['Il fait son travail sans éclat inutile.', 'Son effort est constant d’un match à l’autre.'], 2));
      if (dis <= 8) phrases.push(choisir(['Son tempérament lui coûte des punitions.', 'Il lui arrive de perdre son calme.'], 3));
      else if (dis >= 15) phrases.push(choisir(['Il garde la tête froide et va rarement au cachot.', 'Rarement puni, il joue avec sang-froid.'], 3));
    }
    phrases.push(p.age <= 22 ? choisir(['Dans le vestiaire, il observe et apprend.', 'Jeune, il cherche encore sa place dans le groupe.'], 4)
      : p.age >= 32 ? choisir(['Les plus jeunes vont le voir pour des conseils.', 'Son expérience pèse dans le vestiaire.'], 4)
        : choisir(['Ses coéquipiers l’apprécient.', 'Il est à l’aise avec tout le monde.', 'Discret, il préfère parler sur la glace.'], 4));
    const t = Neg.traits(S, p), prio = [];
    if (t.argent >= 70) prio.push('le salaire pèse lourd pour lui');
    else if (t.argent <= 40) prio.push('l’argent n’est pas ce qui le fait courir');
    if (t.role >= 68) prio.push('il tient à un rôle de premier plan');
    else if (t.role <= 38) prio.push('il accepte un rôle de soutien');
    if (p.t === S.me && t.rester >= 70) prio.push('il se plaît ici');
    else if (p.t === S.me && t.rester <= 35) prio.push('il se voit mal prolonger ici');
    if (prio.length) phrases.push(`À la table des négociations, ${prio.join(', ').replace(/, ([^,]*)$/, ' et $1')}.`);
    if (p.t === S.me) {
      if (S.capitaine === p.i) phrases.push('C’est ton capitaine.');
      if (p.demande) phrases.push('Il a demandé à être échangé.');
      else if (V.moral(p) < 45) phrases.push('Ces temps-ci, il est visiblement malheureux.');
      else if (V.moral(p) >= 85) phrases.push('Ces temps-ci, il rayonne.');
    }
    return phrases.join(' ');
  }
  return { parClub, brancher, portrait, coach, assurer, apres, regler, rivalites, ajuster, archiver, chandails, honorer, chezNous };
})();
if (typeof module !== 'undefined') module.exports = Recits;
