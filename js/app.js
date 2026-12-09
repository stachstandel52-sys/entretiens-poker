// Page candidat : nom -> replay -> décision -> range -> envoi.
{
  const $ = id => document.getElementById(id);
  const C = window.APP_CONFIG, P = window.Poker;
  const sb = window.supabase.createClient(C.supabaseUrl, C.supabaseKey, { auth: { persistSession: false } });
  const params = new URLSearchParams(location.search);
  let hand = window.HANDS.find(h => h.id === params.get('main')) || window.HANDS[0];
  let cand = '', cur = 0, qi = 0, qs = [], steps = [], range = {}, render = null;
  const show = id => ['s-name', 's-replay', 's-range', 's-send', 's-done'].forEach(s => $(s).hidden = s !== id);
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const draftKey = () => 'draft:' + hand.id + ':' + qi;
  const opts = () => qs[qi].range.options;

  // Un seul lien : toutes les mains s'enchaînent (ou une seule si ?main= est dans le lien).
  // Les mains déjà envoyées par ce candidat sur cet appareil sont sautées s'il recharge la page.
  const forced = window.HANDS.find(h => h.id === params.get('main'));
  const queue = forced ? [forced] : window.HANDS.slice();
  let hi = 0;
  $('nHands').textContent = queue.length > 1 ? `Tu vas revoir ${queue.length} mains, l'une après l'autre.` : 'Tu vas revoir une main.';
  const d0 = store.get('cand'); if (d0) $('cand').value = d0;
  const doneKey = () => 'done:' + cand;

  $('f-name').addEventListener('submit', e => {
    e.preventDefault();
    cand = $('cand').value.trim(); if (!cand) return;
    store.set('cand', cand);
    const done = store.get(doneKey()) || [];
    hi = queue.findIndex(h => !done.includes(h.id));
    if (hi < 0) { show('s-done'); return; }
    hand = queue[hi]; startReplay();
  });

  function startReplay() {
    $('hTitle').textContent = (queue.length > 1 ? `Main ${hi + 1} sur ${queue.length} · ` : '') + hand.title;
    $('cmt').value = ''; $('send').disabled = false;
    $('send').textContent = hi < queue.length - 1 ? 'Envoyer et passer à la main suivante' : 'Envoyer mes réponses';
    $('hLvl').hidden = !hand.level; $('hLvl').textContent = hand.level || '';
    $('hSub').textContent = (hand.blindsChips ? `Blindes ${hand.blindsChips} en jetons, soit ` : 'Blindes ') + ` ${P.fmt(hand.blinds.sb)}/${P.fmt(hand.blinds.bb)} BB et ante ${hand.blinds.ante.toLocaleString('fr-FR', { maximumFractionDigits: 3 })} BB par joueur. Montants en BB.`;
    const pr = hand.payouts, half = Math.ceil(pr.length / 2), cur$ = hand.currency || '';
    let rows = ''; for (let i = 0; i < half; i++) {
      const a = pr[i], b = pr[i + half];
      rows += `<tr><td>${i + 1}e</td><td>${cur$}${a.toLocaleString('fr-FR')}</td>${b != null ? `<td>${i + half + 1}e</td><td>${cur$}${b.toLocaleString('fr-FR')}</td>` : ''}</tr>`;
    }
    $('ctx').innerHTML = `<div class="ctx-t"><strong>${P.esc(hand.context.split('·')[0].trim())}</strong><span>${P.esc(hand.context.split('·').slice(1).join('·').trim())}</span></div>${rows ? `<table>${rows.replace('<td>1e</td>', '<td>1er</td>')}</table>` : ''}${hand.bounties ? `<table>${hand.bounties.map(b => `<tr><td>Bounty ${P.esc(b[0])}</td><td>${P.esc(b[1])}</td></tr>`).join('')}</table>` : ''}${hand.payoutsNote ? `<div class="ctx-f">${P.esc(hand.payoutsNote)}</div>` : ''}`;
    render = P.table($('tbl'), hand);
    qs = P.questions(hand); qi = 0; steps = [];
    show('s-replay'); go(0);
  }

  // Plusieurs questions par main : replay jusqu'à la question, décision, range éventuelle, puis la main continue.
  const stopAt = () => qs[qi].at - 1;
  function go(n) {
    cur = Math.max(0, Math.min(stopAt(), n));
    render(cur);
    $('now').textContent = P.describe(hand, cur);
    $('prev').disabled = cur === 0;
    const atQ = cur === stopAt();
    $('next').hidden = atQ;
    $('quiz').hidden = !atQ;
    if (atQ) {
      const vq = qs[qi].ask === 'villain', who = hand.players.find(p => vq ? p.n === 'Vilain' : p.hero);  // rangeOnly : question sans texte, directement la grille
      $('now').textContent = vq ? `Vilain (${who.p}) va parler.` : `Hero (${who.p}) : à toi de parler.`;
      buildQuiz();
    }
  }
  $('prev').onclick = () => go(cur - 1);
  $('next').onclick = () => go(cur + 1);

  function buildQuiz() {
    $('qNum').textContent = qs[qi].ask === 'villain' ? 'Le jeu de Vilain' : 'À toi de jouer';
    $('qPrompt').textContent = qs[qi].prompt;
    const vq = qs[qi].ask === 'villain', ro = vq || qs[qi].rangeOnly;
    $('qText').hidden = ro;
    $('qOk').textContent = vq ? 'Dessiner la stratégie de Vilain' : ro ? 'Dessiner ta stratégie' : 'Valider ma décision';
    $('qOk').disabled = !ro && !$('qDec').value.trim();
  }
  $('qDec').addEventListener('input', buildQuiz);
  $('qOk').onclick = () => {
    const vq = qs[qi].ask === 'villain', ro = vq || qs[qi].rangeOnly, d = $('qDec').value.trim(); if (!d && !ro) return;
    steps[qi] = ro ? { at: qs[qi].at, prompt: qs[qi].prompt, ask: vq ? 'villain' : 'range' } : { at: qs[qi].at, prompt: qs[qi].prompt, decision: d.slice(0, 500), why: $('qWhy').value.trim().slice(0, 3000) };
    if (qs[qi].range) startRange(); else nextQ();
  };
  function nextQ() {
    qi++;
    if (qi >= qs.length) { show('s-send'); scrollTo(0, 0); return; }
    $('qDec').value = ''; $('qWhy').value = '';
    // Deux questions au même moment (sa main, puis sa range) : on reste sur place.
    show('s-replay'); go(qs[qi].at === qs[qi - 1].at ? cur : cur + 1);
    $('tbl').scrollIntoView({ block: 'start' });
  }

  // --- Range ---
  let brush = [];
  function startRange() {
    const q = qs[qi].range, O = q.options;
    range = store.get(draftKey()) || {};
    $('rTitle').textContent = q.heading || (q.who === 'villain' ? 'Dessine la range de Vilain' : 'Dessine ta range');
    $('rPrompt').textContent = q.prompt;
    // Rappel du spot : mini table figée au moment de la décision + résumé texte.
    const S = P.table($('tbl2'), hand)(stopAt());
    const hi = hand.players.findIndex(p => p.hero), hp = hand.players[hi];
    const pot = S.pot + S.bet.reduce((a, b) => a + b, 0);
    const li = [`<li><strong>Hero ${P.esc(hp.p)}</strong> : ${P.fmt(S.st[hi] + S.bet[hi])} BB avec ${hp.c.map(c => c.replace('T', '10')).join(' ')}</li>`];
    hand.players.forEach((p, i) => {
      if (i === hi || S.fold[i]) return;
      const t = S.tag[i];
      li.push(`<li><strong>${P.esc(p.p)}</strong> (${P.esc(p.n)}) : ${t && !/^(SB|BB) /.test(t) ? P.esc(t) + ', reste ' + P.fmt(S.st[i]) + ' BB' : P.fmt(S.st[i] + S.bet[i]) + ' BB' + (S.bet[i] ? ' (blinde ' + P.fmt(S.bet[i]) + ' postée)' : '') + (qs[qi].ask === 'villain' && p.n === 'Vilain' ? ', à lui de parler' : ', parle après toi')}</li>`);
    });
    const folded = hand.players.filter((p, i) => S.fold[i]).map(p => p.p);
    if (folded.length) li.push(`<li>Couchés : ${folded.map(P.esc).join(', ')}</li>`);
    li.push(`<li>Pot : ${P.fmt(pot)} BB · ${P.esc(hand.context)}</li>`);
    $('spotTxt').innerHTML = li.join('');
    $('legend').innerHTML = O.map(o => `<span><i style="--c:${o.color}"></i>${P.esc(o.label)}</span>`).join('');
    $('presets').innerHTML = O.map((o, i) => `<button style="--c:${o.color}" data-i="${i}">${P.esc(o.label)}</button>`).join('');
    $('sliders').innerHTML = O.map((o, i) => `<div class="brow" style="--c:${o.color}"><span class="sw"></span><input type="range" min="0" max="100" step="5" value="0" data-i="${i}" aria-label="${P.esc(o.label)}"><output>0 %</output></div>`).join('');
    setBrush(O.map((o, i) => i === 0 ? 100 : 0));
    const draw = P.grid($('grid'), O, () => range, h => { range[h] = brush.slice(); save(); }, q.W);
    $('sizeBox').hidden = !q.askSize; $('sizeQ').textContent = q.askSize || ''; $('sizeIn').value = '';
    $('clear').textContent = 'Tout remettre en « ' + O[0].label + ' »';
    $('clear').onclick = () => { range = {}; save(); draw(); };
    show('s-range'); totals();
    scrollTo(0, 0);
  }
  function setBrush(v) {
    brush = v;
    const O = opts();
    [...$('sliders').querySelectorAll('input')].forEach((s, i) => { s.value = v[i]; s.nextElementSibling.textContent = v[i] + ' %'; });
    $('prev2').style.background = P.cellBg(v, O);
  }
  $('presets').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const v = opts().map(() => 0); v[+b.dataset.i] = 100; setBrush(v); });
  // Un curseur bougé : les autres actions se réajustent pour que le total fasse 100 %.
  $('sliders').addEventListener('input', e => {
    const s = e.target; if (s.type !== 'range') return;
    const i = +s.dataset.i, val = +s.value, v = brush.slice();
    const others = v.map((x, j) => j === i ? 0 : x), sumO = others.reduce((a, b) => a + b, 0), rest = 100 - val;
    const nv = v.map((x, j) => j === i ? val : (sumO > 0 ? others[j] / sumO * rest : (j === (i === 0 ? 1 : 0) ? rest : 0)));
    const r = nv.map(x => Math.round(x / 5) * 5); const diff = 100 - r.reduce((a, b) => a + b, 0);
    if (diff) { const k = r.findIndex((x, j) => j !== i && x + diff >= 0); r[k >= 0 ? k : i] += diff; }
    setBrush(r);
  });
  function save() { store.set(draftKey(), range); totals(); }
  function totals() {
    const O = opts(), t = P.totals(range, O.length, qs[qi].range.W);
    $('tot').textContent = O.map((o, i) => `${o.label} ${t[i].toFixed(1).replace('.', ',')} %`).join(' · ');
  }

  $('rNext').onclick = () => {
    const compact = {}; Object.keys(range).forEach(h => { const f = range[h]; if (!(f[0] === 100)) compact[h] = f; });
    Object.assign(steps[qi], qs[qi].range.askSize ? { size: $('sizeIn').value.trim().slice(0, 300) } : {}, { range: compact, who: qs[qi].range.who, options: opts().map(o => o.id), solKey: qs[qi].range.solKey });
    nextQ();
  };

  $('send').onclick = async () => {
    const btn = $('send'); btn.disabled = true; $('sendErr').hidden = true;
    const answers = { v: 2, steps, comment: $('cmt').value.trim().slice(0, 3000) };
    const { error } = await sb.from('submissions').insert({ candidate: cand.slice(0, 80), hand_id: hand.id, answers });
    if (error) { $('sendErr').textContent = 'Envoi impossible : ' + error.message + '. Réessaie dans un instant.'; $('sendErr').hidden = false; btn.disabled = false; return; }
    try { qs.forEach((q, i) => localStorage.removeItem('draft:' + hand.id + ':' + i)); } catch (e) {}
    store.set(doneKey(), (store.get(doneKey()) || []).concat(hand.id));
    hi++;
    if (hi < queue.length) { hand = queue[hi]; startReplay(); scrollTo(0, 0); } else show('s-done');
  };
}
