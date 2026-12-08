// Page candidat : nom -> replay -> décision -> range -> envoi.
{
  const $ = id => document.getElementById(id);
  const C = window.APP_CONFIG, P = window.Poker;
  const sb = window.supabase.createClient(C.supabaseUrl, C.supabaseKey, { auth: { persistSession: false } });
  const params = new URLSearchParams(location.search);
  let hand = window.HANDS.find(h => h.id === params.get('main')) || window.HANDS[0];
  let cand = '', cur = 0, choice = null, range = {}, render = null;
  const show = id => ['s-name', 's-replay', 's-range', 's-done'].forEach(s => $(s).hidden = s !== id);
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const draftKey = () => 'draft:' + hand.id;

  // Sélecteur de main seulement s'il y en a plusieurs et qu'aucune n'est imposée par le lien.
  if (window.HANDS.length > 1 && !params.get('main')) {
    $('handPick').hidden = false;
    $('handSel').innerHTML = window.HANDS.map(h => `<option value="${P.esc(h.id)}">${P.esc(h.title)}</option>`).join('');
  }
  const d0 = store.get('cand'); if (d0) $('cand').value = d0;

  $('f-name').addEventListener('submit', e => {
    e.preventDefault();
    cand = $('cand').value.trim(); if (!cand) return;
    store.set('cand', cand);
    if (!$('handPick').hidden) hand = window.HANDS.find(h => h.id === $('handSel').value) || hand;
    startReplay();
  });

  function startReplay() {
    $('hTitle').textContent = hand.title;
    $('hSub').textContent = `Blindes ${P.fmt(hand.blinds.sb)}/${P.fmt(hand.blinds.bb)} BB et ante ${hand.blinds.ante.toLocaleString('fr-FR', { maximumFractionDigits: 3 })} BB par joueur. Montants en BB.`;
    const pr = hand.payouts, half = Math.ceil(pr.length / 2), cur$ = hand.currency || '';
    let rows = ''; for (let i = 0; i < half; i++) {
      const a = pr[i], b = pr[i + half];
      rows += `<tr><td>${i + 1}e</td><td>${cur$}${a.toLocaleString('fr-FR')}</td>${b != null ? `<td>${i + half + 1}e</td><td>${cur$}${b.toLocaleString('fr-FR')}</td>` : ''}</tr>`;
    }
    $('ctx').innerHTML = `<div class="ctx-t"><strong>${P.esc(hand.context.split('·')[0].trim())}</strong><span>${P.esc(hand.context.split('·').slice(1).join('·').trim())}</span></div><table>${rows.replace('<td>1e</td>', '<td>1er</td>')}</table>${hand.payoutsNote ? `<div class="ctx-f">${P.esc(hand.payoutsNote)}</div>` : ''}`;
    render = P.table($('tbl'), hand);
    show('s-replay'); go(0);
  }

  const stopAt = () => hand.question.at - 1;
  function go(n) {
    cur = Math.max(0, Math.min(stopAt(), n));
    render(cur);
    $('now').textContent = P.describe(hand, cur);
    $('prev').disabled = cur === 0;
    const atQ = cur === stopAt();
    $('next').hidden = atQ;
    $('quiz').hidden = !atQ;
    if (atQ) { $('now').textContent = 'Hero (' + hand.players[hand.actions[hand.question.at].i].p + ') : à toi de parler.'; buildQuiz(); }
  }
  $('prev').onclick = () => go(cur - 1);
  $('next').onclick = () => go(cur + 1);

  function buildQuiz() {
    const q = hand.question;
    $('qPrompt').textContent = q.prompt;
    $('opts').innerHTML = q.options.map(o => `<button class="opt${choice === o.id ? ' sel' : ''}" style="--c:${o.color}" data-id="${o.id}">${P.esc(o.label)}</button>`).join('');
    $('qOk').disabled = !choice;
  }
  $('opts').addEventListener('click', e => { const b = e.target.closest('.opt'); if (!b) return; choice = b.dataset.id; buildQuiz(); });
  $('qOk').onclick = () => { if (choice) startRange(); };

  // --- Range ---
  let brush = [];
  function startRange() {
    const q = hand.question, O = q.options;
    range = store.get(draftKey()) || {};
    $('rPrompt').textContent = q.rangePrompt;
    // Rappel du spot : mini table figée au moment de la décision + résumé texte.
    const S = P.table($('tbl2'), hand)(stopAt());
    const hi = hand.players.findIndex(p => p.hero), hp = hand.players[hi];
    const pot = S.pot + S.bet.reduce((a, b) => a + b, 0);
    const li = [`<li><strong>Hero ${P.esc(hp.p)}</strong> : ${P.fmt(S.st[hi] + S.bet[hi])} BB avec ${hp.c.map(c => c.replace('T', '10')).join(' ')}</li>`];
    hand.players.forEach((p, i) => {
      if (i === hi || S.fold[i]) return;
      const t = S.tag[i];
      li.push(`<li><strong>${P.esc(p.p)}</strong> (${P.esc(p.n)}) : ${t && !/^(SB|BB) /.test(t) ? P.esc(t) + ', reste ' + P.fmt(S.st[i]) + ' BB' : P.fmt(S.st[i] + S.bet[i]) + ' BB' + (S.bet[i] ? ' (blinde ' + P.fmt(S.bet[i]) + ' postée)' : '') + ', parle après toi'}</li>`);
    });
    const folded = hand.players.filter((p, i) => S.fold[i]).map(p => p.p);
    if (folded.length) li.push(`<li>Couchés : ${folded.map(P.esc).join(', ')}</li>`);
    li.push(`<li>Pot : ${P.fmt(pot)} BB · ${P.esc(hand.context)}</li>`);
    $('spotTxt').innerHTML = li.join('');
    $('legend').innerHTML = O.map(o => `<span><i style="--c:${o.color}"></i>${P.esc(o.label)}</span>`).join('');
    $('presets').innerHTML = O.map((o, i) => `<button style="--c:${o.color}" data-i="${i}">${P.esc(o.label)}</button>`).join('');
    $('sliders').innerHTML = O.map((o, i) => `<div class="brow" style="--c:${o.color}"><span class="sw"></span><input type="range" min="0" max="100" step="5" value="0" data-i="${i}" aria-label="${P.esc(o.label)}"><output>0 %</output></div>`).join('');
    setBrush(O.map((o, i) => i === 0 ? 100 : 0));
    const draw = P.grid($('grid'), O, () => range, h => { range[h] = brush.slice(); save(); });
    $('clear').onclick = () => { range = {}; save(); draw(); };
    show('s-range'); totals();
    scrollTo(0, 0);
  }
  function setBrush(v) {
    brush = v;
    const O = hand.question.options;
    [...$('sliders').querySelectorAll('input')].forEach((s, i) => { s.value = v[i]; s.nextElementSibling.textContent = v[i] + ' %'; });
    $('prev2').style.background = P.cellBg(v, O);
  }
  $('presets').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const v = hand.question.options.map(() => 0); v[+b.dataset.i] = 100; setBrush(v); });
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
    const O = hand.question.options, t = P.totals(range, O.length);
    $('tot').textContent = O.map((o, i) => `${o.label} ${t[i].toFixed(1).replace('.', ',')} %`).join(' · ');
  }

  $('send').onclick = async () => {
    const btn = $('send'); btn.disabled = true; $('sendErr').hidden = true;
    const compact = {}; Object.keys(range).forEach(h => { const f = range[h]; if (!(f[0] === 100)) compact[h] = f; });
    const answers = { action: choice, range: compact, comment: $('cmt').value.trim().slice(0, 3000), options: hand.question.options.map(o => o.id) };
    const { error } = await sb.from('submissions').insert({ candidate: cand.slice(0, 80), hand_id: hand.id, answers });
    if (error) { $('sendErr').textContent = 'Envoi impossible : ' + error.message + '. Réessaie dans un instant.'; $('sendErr').hidden = false; btn.disabled = false; return; }
    try { localStorage.removeItem(draftKey()); } catch (e) {}
    show('s-done');
  };
}
