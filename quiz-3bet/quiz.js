// Quiz petit 3-bet : nom -> situations (5 mains chacune) -> correction -> envoi au coach.
{
  const $ = id => document.getElementById(id);
  const C = window.APP_CONFIG, P = window.Poker, Q = window.Q3B;
  const sb = window.supabase.createClient(C.supabaseUrl, C.supabaseKey, { auth: { persistSession: false } });
  const POS = ['LJ', 'HJ', 'CO', 'BTN', 'SB', 'BB'];
  const ACT = [
    { label: 'Fold', color: '#9aa39d' },
    { label: 'Call', color: '#2E7D32' },
    { label: 'Petit 3-bet 4,5 bb', color: '#D32F2F' },
    { label: 'Jam', color: '#7B1FA2' }
  ];
  // Note par main : on compare la réponse (pure ou mix) à la solution, écart total = somme des |écarts| / 2.
  // Écart <= 40 points : 1 point ; <= 65 : un demi-point ; au-delà : 0.
  const grade = (m, f) => { const d = m.reduce((s, v, i) => s + Math.abs(v - f[i]), 0) / 2; return d <= 40 ? 1 : d <= 65 ? 0.5 : 0; };
  const mark = p => p === 1 ? '✓' : p === 0.5 ? '½' : '✗';
  const show = id => ['s-name', 's-spot', 's-end'].forEach(s => $(s).hidden = s !== id);
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const frNum = x => String(x).replace('.', ',');

  let cand = '', section = 'theorie', spots = [], si = 0, hi = 0, items = [], render = null, cur = [];
  const d0 = store.get('cand'); if (d0) $('cand').value = d0;

  $('f-name').addEventListener('submit', e => {
    e.preventDefault();
    cand = $('cand').value.trim(); if (!cand) return;
    store.set('cand', cand);
    section = document.querySelector('input[name=sec]:checked').value;
    spots = Q.spots.filter(s => section === 'tout' || s.mode === section);
    si = 0; items = [];
    startSpot();
  });

  // Couleurs au hasard pour afficher la main (AKs, AKo, 77).
  function deal(h) {
    const S = 'shdc', r = () => S[Math.floor(Math.random() * 4)];
    if (h.length === 2) { const a = r(); let b = r(); while (b === a) b = r(); return [h[0] + a, h[1] + b]; }
    const a = r(); if (h[2] === 's') return [h[0] + a, h[1] + a];
    let b = r(); while (b === a) b = r(); return [h[0] + a, h[1] + b];
  }

  function spotHand(sp, cards) {
    const h = sp.hero, idx = p => (p - h + 6) % 6;
    const players = []; for (let k = 0; k < 6; k++) { const p = (h + k) % 6;
      players.push({ n: p === h ? 'Toi' : (p === 1 ? 'Opener' : 'Joueur'), p: POS[p], s: sp.stacks[p], hero: p === h, c: p === h ? cards : null }); }
    const actions = [{ k: 'start', st: 'Préflop' }, { i: idx(0), k: 'f' }, { i: idx(1), k: 'r', to: 2 }];
    for (let p = 2; p < h; p++) actions.push({ i: idx(p), k: 'f' });
    return { players, actions, blinds: { sb: 0.5, bb: 1, ante: sp.ante } };
  }

  function ctxBox(sp) {
    // Gains regroupés par palier (1er … 21e-24e), sur 3 colonnes.
    const pr = Q.payouts, tiers = [];
    pr.forEach((v, i) => { const t = tiers[tiers.length - 1]; if (t && t.v === v) t.b = i + 1; else tiers.push({ a: i + 1, b: i + 1, v }); });
    const lab = t => t.a === t.b ? (t.a === 1 ? '1er' : t.a + 'e') : t.a + '-' + t.b + 'e';
    const cols = 3, per = Math.ceil(tiers.length / cols); let rows = '';
    for (let r = 0; r < per; r++) { rows += '<tr>'; for (let c = 0; c < cols; c++) { const t = tiers[r + c * per]; rows += t ? `<td>${lab(t)}</td><td>${t.v.toLocaleString('fr-FR')} €</td>` : ''; } rows += '</tr>'; }
    return `<div class="ctx-t"><strong>${P.esc(sp.stageLabel)}</strong><span>${sp.left} joueurs restants sur ${Q.entrants} · ${pr.length} payés</span></div><table>${rows}</table>`;
  }

  function startSpot() {
    const sp = spots[si]; hi = 0; cur = [];
    $('sMode').textContent = (sp.mode === 'theorie' ? 'Range théorique' : 'Range exploit') + ` · situation ${si + 1} sur ${spots.length}`;
    $('sTitle').textContent = sp.stageLabel + ' · ' + sp.title;
    $('sSub').textContent = `Blindes 0,5/1 bb, ante ${frNum(sp.ante)} bb. Stacks en bb. ` +
      (sp.mode === 'exploit' ? 'Version exploit : face à un pool de regs qui ne se défend pas assez.' : 'Réponds comme la théorie (sims HRC).');
    $('ctx').innerHTML = ctxBox(sp);
    const lab = i => i === 3 ? 'Jam (' + frNum(Math.round(sp.jam * 10) / 10) + ' bb)' : ACT[i].label;
    $('acts').innerHTML = ACT.map((a, i) => `<button data-a="${i}" style="--c:${a.color}">${lab(i)}</button>`).join('') + `<button data-a="mix" style="--c:var(--gold)">Mix…</button>`;
    $('mixRows').innerHTML = ACT.map((a, i) => `<div class="brow" style="--c:${a.color}"><span class="sw"></span><input type="range" min="0" max="100" step="5" data-i="${i}" aria-label="${P.esc(lab(i))}"><output></output></div>`).join('');
    mixOpen(false);
    $('ask').hidden = false; $('corr').hidden = true;
    show('s-spot'); scrollTo(0, 0); nextHand();
  }

  function nextHand() {
    const sp = spots[si], it = sp.hands[hi], cards = deal(it.h);
    it._cards = cards;
    render = P.table($('tbl'), spotHand(sp, cards));
    const hand = spotHand(sp, cards); render(hand.actions.length - 1);
    $('aNum').textContent = `Main ${hi + 1} sur ${sp.hands.length}`;
    $('aTxt').textContent = `L'opener (HJ) relance à 2 bb, c'est à toi au ${POS[sp.hero]} avec ${cards.map(c => c.replace('T', '10')).join(' ')}. Que fais-tu ?`;
  }

  function answer(m) {
    const sp = spots[si], it = sp.hands[hi], pts = grade(m, it.f);
    const rec = { spot: sp.id, hand: it.h, cards: it._cards, m, f: it.f, pts };
    cur.push(rec); items.push(rec);
    hi++; mixOpen(false);
    if (hi < sp.hands.length) nextHand(); else correction();
  }
  $('acts').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.a === 'mix') { mixOpen($('mix').hidden); return; }
    const m = [0, 0, 0, 0]; m[+b.dataset.a] = 100; answer(m);
  });

  // --- Mix : quatre curseurs qui restent à 100 % au total ---
  let mix = [50, 0, 50, 0];
  function mixOpen(on) {
    $('mix').hidden = !on; if (!on) return;
    mix = [0, 0, 0, 0]; mix[0] = 50; mix[2] = 50; mixDraw();
  }
  function mixDraw() {
    [...$('mixRows').querySelectorAll('input')].forEach((s, i) => { s.value = mix[i]; s.nextElementSibling.textContent = mix[i] + ' %'; });
    $('mixBar').innerHTML = mix.map((v, i) => v > 0 ? `<i style="width:${v}%;background:${ACT[i].color}"></i>` : '').join('');
  }
  $('mixRows').addEventListener('input', e => {
    const s = e.target; if (s.type !== 'range') return;
    const i = +s.dataset.i, val = +s.value, others = mix.map((x, j) => j === i ? 0 : x), sumO = others.reduce((a, b) => a + b, 0), rest = 100 - val;
    const nv = mix.map((x, j) => j === i ? val : (sumO > 0 ? others[j] / sumO * rest : (j === (i === 0 ? 2 : 0) ? rest : 0)));
    const r = nv.map(x => Math.round(x / 5) * 5), diff = 100 - r.reduce((a, b) => a + b, 0);
    if (diff) { const k = r.findIndex((x, j) => j !== i && x + diff >= 0); r[k >= 0 ? k : i] += diff; }
    mix = r; mixDraw();
  });
  $('mixOk').onclick = () => answer(mix.slice());

  function fbar(f) {
    return `<div class="fbar">${f.map((v, i) => v > 0 ? `<i style="width:${v}%;background:${ACT[i].color}"></i>` : '').join('')}</div>
      <div class="ftx">${f.map((v, i) => v > 0 ? `${ACT[i].label.replace(' 4,5 bb', '')} ${v} %` : '').filter(Boolean).join(' · ')}</div>`;
  }

  function correction() {
    const sp = spots[si], n = cur.reduce((t, r) => t + r.pts, 0);
    $('ask').hidden = true; $('corr').hidden = false;
    $('cTitle').textContent = `Correction : ${frNum(n)} sur ${cur.length}`;
    $('cTab').innerHTML = `<tr><th>Main</th><th>Ta réponse</th><th>Solution</th><th></th></tr>` + cur.map(r =>
      `<tr><td><span class="cards">${r.cards.map(P.cardHtml).join('')}</span></td><td>${fbar(r.m)}</td><td>${fbar(r.f)}</td><td class="${r.pts === 1 ? 'good' : r.pts ? 'half' : 'bad'}">${mark(r.pts)}</td></tr>`).join('');
    $('cLeg').innerHTML = ACT.map(o => `<span><i style="--c:${o.color}"></i>${P.esc(o.label)}</span>`).join('');
    P.grid($('cGrid'), ACT.map(a => ({ color: a.color })), () => sp.range, null);
    $('cGrid').classList.add('ro');
    $('cNext').textContent = si < spots.length - 1 ? 'Situation suivante ▶' : 'Voir mon score ▶';
    $('corr').scrollIntoView({ block: 'start' });
  }

  $('cNext').onclick = () => { si++; if (si < spots.length) startSpot(); else finish(); };

  function finish() {
    const n = items.reduce((t, r) => t + r.pts, 0);
    $('eScore').textContent = `${frNum(n)} / ${items.length}`;
    const by = {}; items.forEach(r => { const s = spots.find(x => x.id === r.spot), k = s.stageLabel; by[k] = by[k] || [0, 0]; by[k][1]++; by[k][0] += r.pts; });
    $('eDetail').textContent = Object.keys(by).map(k => `${k} : ${frNum(by[k][0])}/${by[k][1]}`).join(' · ') + '. Une main compte 1 point si ta réponse est à 40 points ou moins de la solution (ex. l’action jouée à 60 % ou plus), ½ point jusqu’à 65.';
    $('send').disabled = false; $('sent').hidden = true; $('sendErr').hidden = true;
    show('s-end'); scrollTo(0, 0);
  }

  $('send').onclick = async () => {
    const btn = $('send'); btn.disabled = true; $('sendErr').hidden = true;
    const answers = { v: 'q3b', section, score: items.reduce((t, r) => t + r.pts, 0), total: items.length,
      items: items.map(r => ({ s: r.spot, h: r.hand, c: r.cards, m: r.m, f: r.f, pts: r.pts })), comment: $('cmt').value.trim().slice(0, 3000) };
    const { error } = await sb.from('submissions').insert({ candidate: cand.slice(0, 80), hand_id: 'q3b-' + section, answers });
    if (error) { $('sendErr').textContent = 'Envoi impossible : ' + error.message + '. Réessaie dans un instant.'; $('sendErr').hidden = false; btn.disabled = false; return; }
    $('sent').hidden = false;
  };
}
