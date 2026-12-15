// Quiz petit 3-bet : nom -> situations (5 mains chacune) -> correction -> envoi au coach.
{
  const $ = id => document.getElementById(id);
  const C = window.APP_CONFIG, P = window.Poker, Q = window.Q3B;
  const sb = window.supabase.createClient(C.supabaseUrl, C.supabaseKey, { auth: { persistSession: false } });
  const POS = ['LJ', 'HJ', 'CO', 'BTN', 'SB', 'BB'];
  const ACT = [
    { label: 'Fold', short: 'Fold', color: '#9aa39d' },
    { label: 'Call', short: 'Call', color: '#2E7D32' },
    { label: 'Petit 3-bet 4,5 bb', short: '3-bet 4,5', color: '#D32F2F' },
    { label: 'Jam', short: 'Jam', color: '#7B1FA2' }
  ];
  // Actions « jouées » par la solution : 25 % ou plus (la plus fréquente si aucune).
  // 1 point si l'élève coche exactement ces actions, ½ s'il en partage au moins une, 0 sinon.
  const solSet = f => { const s = f.map((v, i) => v >= 25 ? i : -1).filter(i => i >= 0); return s.length ? s : [f.indexOf(Math.max(...f))]; };
  const grade = (sel, f) => { const S = solSet(f), same = sel.length === S.length && sel.every(i => S.includes(i)); return same ? 1 : sel.some(i => S.includes(i)) ? 0.5 : 0; };
  const mark = p => p === 1 ? '✓' : p === 0.5 ? '½' : '✗';
  const show = id => ['s-name', 's-spot', 's-end', 's-recap'].forEach(s => $(s).hidden = s !== id);
  // Sections du quiz : le 3-bettor (fold/call/petit 3-bet/jam) et l'opener face au petit 3-bet (fold/call/jam).
  const SECS = [
    { v: 'tb-theorie', t: 'Le 3-bettor : ranges théoriques' },
    { v: 'tb-exploit', t: 'Le 3-bettor : ranges exploit' },
    { v: 'def-theorie', t: 'L’opener face au petit 3-bet : défense théorique' },
    { v: 'def-exploit', t: 'L’opener face au petit 3-bet : exploit et soft exploit' },
    { v: 'tout', t: 'Tout le quiz' }
  ];
  const inSec = (s, sec) => sec === 'tout' || s.kind + '-' + s.mode === sec;
  // Défense théorique : 8 situations tirées au hasard sur 24 à chaque passage (une par stade, puis 2 de plus,
  // en variant les situations).
  const DEF_N = 8;
  function sampleDef(list) {
    const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const pick = [], sits = {};
    const take = s => { pick.push(s); sits[s.sit] = (sits[s.sit] || 0) + 1; };
    const less = (a, b) => (sits[a.sit] || 0) - (sits[b.sit] || 0);
    [...new Set(list.map(s => s.stage))].forEach(st => { const c = shuf(list.filter(s => s.stage === st)).sort(less); if (c.length && pick.length < DEF_N) take(c[0]); });
    while (pick.length < Math.min(DEF_N, list.length)) take(shuf(list.filter(s => !pick.includes(s))).sort(less)[0]);
    return list.filter(s => pick.includes(s));
  }
  const nSec = v => { const l = Q.spots.filter(s => inSec(s, v)), d = l.filter(s => s.kind === 'def' && s.mode === 'theorie').length; return l.length - d + Math.min(d, DEF_N); };
  const actsOf = sp => sp.kind === 'def' ? [0, 1, 3] : [0, 1, 2, 3];
  $('pick').innerHTML = SECS.map((x, k) => { const n = nSec(x.v);
    return `<label><input type="radio" name="sec" value="${x.v}"${k ? '' : ' checked'}> <span><strong>${x.t}</strong> · ${n} situations, ${5 * n} mains</span></label>`; }).join('');
  let back = 's-name';
  document.querySelectorAll('.toRecap').forEach(b => b.onclick = () => { back = ['s-name', 's-spot', 's-end'].find(x => !$(x).hidden) || 's-name'; show('s-recap'); scrollTo(0, 0); });
  $('rBack').onclick = () => { show(back); scrollTo(0, 0); };
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const frNum = x => String(x).replace('.', ',');

  let cand = '', section = 'theorie', spots = [], si = 0, hi = 0, items = [], render = null, cur = [];
  const d0 = store.get('cand'); if (d0) $('cand').value = d0;

  $('f-name').addEventListener('submit', e => {
    e.preventDefault();
    cand = $('cand').value.trim(); if (!cand) return;
    store.set('cand', cand);
    section = document.querySelector('input[name=sec]:checked').value;
    spots = Q.spots.filter(s => inSec(s, section));
    const dth = spots.filter(s => s.kind === 'def' && s.mode === 'theorie'), keep = sampleDef(dth);
    spots = spots.filter(s => !dth.includes(s) || keep.includes(s));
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

  // Table : open 2 bb de l'opener ; en défense (kind def), le héros est l'opener et le 3-bettor relance à 4,5 bb.
  function spotHand(sp, cards) {
    const h = sp.hero, op = sp.op != null ? sp.op : 1, idx = p => (p - h + 6) % 6;
    const players = []; for (let k = 0; k < 6; k++) { const p = (h + k) % 6;
      players.push({ n: p === h ? 'Toi' : (p === op ? 'Opener' : p === sp.tb ? '3-bettor' : 'Joueur'), p: POS[p], s: sp.stacks[p], hero: p === h, c: p === h ? cards : null }); }
    const actions = [{ k: 'start', st: 'Préflop' }];
    for (let p = 0; p < op; p++) actions.push({ i: idx(p), k: 'f' });
    actions.push({ i: idx(op), k: 'r', to: 2 });
    if (sp.kind === 'def') {
      for (let p = op + 1; p < sp.tb; p++) actions.push({ i: idx(p), k: 'f' });
      actions.push({ i: idx(sp.tb), k: 'r', to: 4.5 });
      for (let p = sp.tb + 1; p < 6; p++) actions.push({ i: idx(p), k: 'f' });
    } else for (let p = op + 1; p < h; p++) actions.push({ i: idx(p), k: 'f' });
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
    const sp = spots[si]; cur = [];
    const who = sp.kind === 'def' ? 'Défense de l’opener' : 'Le 3-bettor';
    $('sMode').textContent = who + ' · ' + (sp.mode === 'theorie' ? 'range théorique' : (/^soft/.test(sp.id) ? 'soft exploit' : 'range exploit')) + ` · situation ${si + 1} sur ${spots.length}`;
    $('sTitle').textContent = sp.stageLabel + ' · ' + sp.title;
    $('sSub').textContent = `Blindes 0,5/1 bb, ante ${frNum(sp.ante)} bb. Stacks en bb. ` +
      (sp.note || (sp.mode === 'exploit' ? 'Version exploit : face à un pool de regs qui ne se défend pas assez.' : 'Réponds comme la théorie (sims HRC).'));
    $('ctx').innerHTML = ctxBox(sp);
    P.table($('tbl'), spotHand(sp, null))(spotHand(sp, null).actions.length - 1);
    const lab = i => i === 3 ? 'Jam ' + frNum(Math.round(sp.jam * 10) / 10) : ACT[i].short;
    $('aTxt').textContent = (sp.kind === 'def'
      ? `Tu as ouvert à 2 bb au ${POS[sp.hero]}, le ${POS[sp.tb]} fait un petit 3-bet à 4,5 bb, les autres passent. Fold, call ou jam ?`
      : `L'opener (${POS[sp.op != null ? sp.op : 1]}) relance à 2 bb, c'est à toi au ${POS[sp.hero]}.`) + ' Pour chaque main, coche ton action. Coche deux actions si tu mixes.';
    $('hands').innerHTML = sp.hands.map((it, k) => { it._cards = deal(it.h); return `<div class="hrow" data-k="${k}"><span class="cards">${it._cards.map(P.cardHtml).join('')}</span><div class="chips">${actsOf(sp).map(i => `<button type="button" data-i="${i}" style="--c:${ACT[i].color}" aria-pressed="false">${lab(i)}</button>`).join('')}</div></div>`; }).join('');
    $('aOk').disabled = true;
    $('ask').hidden = false; $('corr').hidden = true;
    show('s-spot'); scrollTo(0, 0);
  }

  $('hands').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
    $('aOk').disabled = [...$('hands').querySelectorAll('.hrow')].some(r => !r.querySelector('[aria-pressed=true]'));
  });

  $('aOk').onclick = () => {
    const sp = spots[si];
    [...$('hands').querySelectorAll('.hrow')].forEach(r => {
      const it = sp.hands[+r.dataset.k], sel = [...r.querySelectorAll('[aria-pressed=true]')].map(b => +b.dataset.i);
      const rec = { spot: sp.id, hand: it.h, cards: it._cards, sel, f: it.f, pts: grade(sel, it.f) };
      cur.push(rec); items.push(rec);
    });
    correction();
  };

  function fbar(f) {
    return `<div class="fbar">${f.map((v, i) => v > 0 ? `<i style="width:${v}%;background:${ACT[i].color}"></i>` : '').join('')}</div>
      <div class="ftx">${f.map((v, i) => v > 0 ? `${ACT[i].label.replace(' 4,5 bb', '')} ${v} %` : '').filter(Boolean).join(' · ')}</div>`;
  }
  // Ordre des actions affichées : en défense, pas de petit 3-bet ; Jam = 4-bet jam.
  function actsLeg(sp) {
    return actsOf(sp).map(i => `<span><i style="--c:${ACT[i].color}"></i>${P.esc(sp.kind === 'def' && i === 3 ? '4-bet jam' : ACT[i].label)}</span>`).join('');
  }

  function correction() {
    const sp = spots[si], n = cur.reduce((t, r) => t + r.pts, 0);
    $('ask').hidden = true; $('corr').hidden = false;
    $('cTitle').textContent = `Correction : ${frNum(n)} sur ${cur.length}`;
    $('cTab').innerHTML = `<tr><th>Main</th><th>Ta réponse</th><th>Solution</th><th></th></tr>` + cur.map(r =>
      `<tr><td><span class="cards">${r.cards.map(P.cardHtml).join('')}</span></td><td>${r.sel.map(i => ACT[i].short).join(' + ')}</td><td>${fbar(r.f)}</td><td class="${r.pts === 1 ? 'good' : r.pts ? 'half' : 'bad'}">${mark(r.pts)}</td></tr>`).join('');
    $('cLeg').innerHTML = actsLeg(sp) + (sp.W ? '<span class="sub">Cases vides : hors range d’open</span>' : '');
    P.grid($('cGrid'), ACT.map(a => ({ color: a.color })), () => sp.range, null, sp.W);
    $('cGrid').classList.add('ro');
    $('cNext').textContent = si < spots.length - 1 ? 'Situation suivante ▶' : 'Voir mon score ▶';
    $('corr').scrollIntoView({ block: 'start' });
  }

  $('cNext').onclick = () => { si++; if (si < spots.length) startSpot(); else finish(); };

  function finish() {
    const n = items.reduce((t, r) => t + r.pts, 0);
    $('eScore').textContent = `${frNum(n)} / ${items.length}`;
    const by = {}; items.forEach(r => { const s = spots.find(x => x.id === r.spot), k = s.stageLabel; by[k] = by[k] || [0, 0]; by[k][1]++; by[k][0] += r.pts; });
    $('eDetail').textContent = Object.keys(by).map(k => `${k} : ${frNum(by[k][0])}/${by[k][1]}`).join(' · ') + '. 1 point si tu coches exactement les actions que la solution joue (à 25 % ou plus), ½ point si tu en as au moins une.';
    $('send').disabled = false; $('sent').hidden = true; $('sendErr').hidden = true;
    show('s-end'); scrollTo(0, 0);
  }

  $('send').onclick = async () => {
    const btn = $('send'); btn.disabled = true; $('sendErr').hidden = true;
    const answers = { v: 'q3b', section, score: items.reduce((t, r) => t + r.pts, 0), total: items.length,
      items: items.map(r => ({ s: r.spot, h: r.hand, c: r.cards, sel: r.sel, f: r.f, pts: r.pts })), comment: $('cmt').value.trim().slice(0, 3000) };
    const { error } = await sb.from('submissions').insert({ candidate: cand.slice(0, 80), hand_id: 'q3b-' + section, answers });
    if (error) { $('sendErr').textContent = 'Envoi impossible : ' + error.message + '. Réessaie dans un instant.'; $('sendErr').hidden = false; btn.disabled = false; return; }
    $('sent').hidden = false;
  };
}
