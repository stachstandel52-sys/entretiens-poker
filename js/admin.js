// Espace coach : connexion par lien email, liste des réponses, comparaison avec la solution HRC.
{
  const $ = id => document.getElementById(id);
  const C = window.APP_CONFIG, P = window.Poker, H = window.HANDS;
  const sb = window.supabase.createClient(C.supabaseUrl, C.supabaseKey);
  let subs = [], sols = {}, selId = null;
  const handOf = id => H.find(h => h.id === id);
  $('mail').value = C.adminEmail;

  $('f-login').addEventListener('submit', async e => {
    e.preventDefault();
    const msg = $('loginMsg'); msg.hidden = false; msg.className = ''; msg.textContent = 'Envoi du lien…';
    const { error } = await sb.auth.signInWithOtp({ email: $('mail').value.trim(), options: { emailRedirectTo: location.origin + location.pathname } });
    if (error) { msg.className = 'err'; msg.textContent = 'Erreur : ' + error.message; return; }
    msg.textContent = 'Lien envoyé. Ouvre ton email et clique sur le lien : tu reviendras ici connecté.';
  });
  $('logout').onclick = async () => { await sb.auth.signOut(); location.reload(); };
  $('reload').onclick = load;

  sb.auth.onAuthStateChange((ev, session) => { if (session) enter(session); });
  sb.auth.getSession().then(({ data }) => { if (data.session) enter(data.session); });

  let entered = false;
  function enter(session) {
    if (entered) return; entered = true;
    const email = session.user.email;
    if (email !== C.adminEmail) { $('loginMsg').hidden = false; $('loginMsg').className = 'err'; $('loginMsg').textContent = 'Ce compte n’a pas accès aux réponses.'; return; }
    $('s-login').hidden = true; $('s-admin').hidden = false;
    $('who2').textContent = 'Connecté : stan (' + email + ')';
    if (location.hash) history.replaceState(null, '', location.pathname);
    setupSol(); load();
  }

  async function load() {
    const [a, b] = await Promise.all([
      sb.from('submissions').select('*').order('created_at', { ascending: false }),
      sb.from('solutions').select('*')
    ]);
    if (a.error) { $('detail').innerHTML = `<p class="err">${P.esc(a.error.message)}</p>`; return; }
    subs = a.data || []; sols = {}; (b.data || []).forEach(s => sols[s.hand_id] = s.data);
    renderList(); if (selId && subs.find(s => s.id === selId)) renderDetail(selId); else $('detail').innerHTML = '<p class="sub">Choisis un candidat dans la liste.</p>';
    solState();
  }

  const optLabel = (h, id) => { const o = h && h.question.options.find(o => o.id === id); return o ? o.label : id; };
  const date = d => new Date(d).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
  function renderList() {
    $('empty').hidden = subs.length > 0;
    $('list').innerHTML = subs.map(s => { const h = handOf(s.hand_id);
      return `<li data-id="${s.id}" tabindex="0" class="${s.id === selId ? 'on' : ''}"><strong>${P.esc(s.candidate)}</strong><small>${date(s.created_at)} · ${P.esc(h ? h.title : s.hand_id)}</small><small>Décision : ${P.esc(String((s.answers.decision != null ? s.answers.decision : optLabel(h, s.answers.action)) || '—').slice(0, 60))}</small></li>`; }).join('');
  }
  $('list').addEventListener('click', e => { const li = e.target.closest('li'); if (li) { selId = li.dataset.id; renderList(); renderDetail(selId); } });
  $('list').addEventListener('keydown', e => { if (e.key === 'Enter') { const li = e.target.closest('li'); if (li) { selId = li.dataset.id; renderList(); renderDetail(selId); } } });

  // Fréquences HRC de la main de Hero (ex. AJo) pour juger la décision.
  function heroHand(h) {
    const c = h.players.find(p => p.hero).c, R = P.RANKS, a = c[0][0], b = c[1][0];
    if (a === b) return a + b; const [x, y] = R.indexOf(a) < R.indexOf(b) ? [a, b] : [b, a];
    return x + y + (c[0][1] === c[1][1] ? 's' : 'o');
  }

  function renderDetail(id) {
    const s = subs.find(x => x.id === id); if (!s) return;
    const h = handOf(s.hand_id), O = h ? h.question.options : [], n = O.length, sol = sols[s.hand_id];
    const cr = s.answers.range || {}, hh = h ? heroHand(h) : '';
    let decis = '';
    if (sol && h) {
      const f = P.freqs(sol.range, hh, n);
      decis = `<p><strong>HRC avec ${P.esc(hh)} :</strong> ${O.map((o, i) => `${P.esc(o.label)} ${Math.round(f[i])} %`).filter((t, i) => f[i] > 0).join(' · ')}</p>`;
    }
    const dec = s.answers.decision != null ? s.answers.decision : optLabel(h, s.answers.action);
    const tc = P.totals(cr, n), ts = sol ? P.totals(sol.range, n) : null;
    const sc = sol ? P.score(cr, sol.range, n) : null;
    $('detail').innerHTML = `
      <div class="card-box">
        <div class="head"><div><h2>${P.esc(s.candidate)}</h2><p class="sub">${date(s.created_at)} · ${P.esc(h ? h.title : s.hand_id)}</p></div>
        ${sc != null ? `<div style="text-align:right"><div class="big">${sc.toFixed(0)} %</div><div class="sub" style="margin:0">proximité avec HRC</div></div>` : ''}</div>
        <p><strong>Décision avec ${P.esc(hh)} :</strong> ${P.esc(dec || '—')}</p>
        ${s.answers.why ? `<p style="white-space:pre-wrap"><strong>Pourquoi :</strong> ${P.esc(s.answers.why)}</p>` : ''}
        ${decis}
        ${s.answers.comment ? `<p><strong>Commentaire :</strong> ${P.esc(s.answers.comment)}</p>` : ''}
        <div class="legend">${O.map(o => `<span><i style="--c:${o.color}"></i>${P.esc(o.label)}</span>`).join('')}</div>
        <div class="cmp">
          <div><strong>Range du candidat</strong><div id="gC" class="ro" style="margin-top:6px"></div></div>
          <div><strong>Solution HRC</strong>${sol ? '<div id="gS" class="ro" style="margin-top:6px"></div>' : '<p class="sub">Pas encore de solution enregistrée (en bas de page).</p>'}</div>
        </div>
        <table class="tbl2" style="margin-top:14px"><tr><th>Action</th><th>Candidat</th>${sol ? '<th>HRC</th>' : ''}</tr>
          ${O.map((o, i) => `<tr><td>${P.esc(o.label)}</td><td>${tc[i].toFixed(1).replace('.', ',')} %</td>${sol ? `<td>${ts[i].toFixed(1).replace('.', ',')} %</td>` : ''}</tr>`).join('')}</table>
        <div class="ctl" style="margin-top:14px"><button id="del">Supprimer cette réponse</button></div>
      </div>`;
    if (h) { P.grid($('gC'), O, () => cr); if (sol) P.grid($('gS'), O, () => sol.range); }
    let armed = false;
    $('del').onclick = async () => {
      if (!armed) { armed = true; $('del').textContent = 'Confirmer la suppression (définitive)'; return; }
      const { error } = await sb.from('submissions').delete().eq('id', s.id);
      if (error) { $('del').textContent = 'Erreur : ' + error.message; return; }
      selId = null; load();
    };
  }

  // --- Solution HRC ---
  function setupSol() {
    $('solHand').innerHTML = H.map(h => `<option value="${P.esc(h.id)}">${P.esc(h.title)}</option>`).join('');
    $('solHand').onchange = solFields; solFields();
  }
  function solFields() {
    const h = handOf($('solHand').value), O = h.question.options;
    $('solFields').innerHTML = O.map((o, i) => (o.solParts || [o.label]).map(part => `<label style="display:block;margin-top:8px"><span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${o.color};margin-right:6px"></span>${P.esc(part)}${i === 0 ? ' (laisser vide = le reste)' : ''}<textarea data-i="${i}" rows="2" style="margin-top:4px"></textarea></label>`).join('')).join('');
    $('solGrid').innerHTML = ''; $('solMsg').hidden = true; solState();
  }
  function solState() { const id = $('solHand') && $('solHand').value; $('solState').textContent = id && sols[id] ? '· enregistrée' : '· pas encore enregistrée'; }
  function buildSol() {
    const h = handOf($('solHand').value), O = h.question.options, n = O.length;
    const maps = [], bad = [];
    // Plusieurs cases peuvent alimenter la même action (sizes regroupées) : on additionne.
    [...$('solFields').querySelectorAll('textarea')].forEach(t => {
      const i = +t.dataset.i, v = t.value.trim(); if (!v) { if (!(i in maps)) maps[i] = null; return; }
      const r = P.parseRange(v); bad.push(...r.bad);
      const m = maps[i] || {}; Object.keys(r.map).forEach(h => m[h] = Math.min(1, (m[h] || 0) + r.map[h])); maps[i] = m;
    });
    for (let i = 0; i < n; i++) if (!(i in maps)) maps[i] = null;
    if (maps.every(m => !m)) return { err: 'Colle au moins une range.' };
    const range = {};
    P.HANDS169.forEach(hd => {
      const v = O.map((o, i) => maps[i] ? (maps[i][hd] || 0) * 100 : 0);
      if (!maps[0]) v[0] = Math.max(0, 100 - v.slice(1).reduce((a, b) => a + b, 0));
      const s = v.reduce((a, b) => a + b, 0) || 100; const nv = v.map(x => Math.round(x / s * 1000) / 10);
      if (nv[0] !== 100) range[hd] = nv;
    });
    return { range, bad, h };
  }
  $('solPreview').onclick = () => {
    const r = buildSol(); const m = $('solMsg'); m.hidden = false;
    if (r.err) { m.className = 'err'; m.textContent = r.err; return; }
    m.className = r.bad.length ? 'err' : ''; m.textContent = r.bad.length ? 'Non reconnu : ' + r.bad.slice(0, 10).join(', ') : 'Aperçu ci-dessous.';
    P.grid($('solGrid'), r.h.question.options, () => r.range);
  };
  $('solSave').onclick = async () => {
    const r = buildSol(); const m = $('solMsg'); m.hidden = false;
    if (r.err) { m.className = 'err'; m.textContent = r.err; return; }
    const { error } = await sb.from('solutions').upsert({ hand_id: r.h.id, data: { range: r.range }, updated_at: new Date().toISOString() });
    if (error) { m.className = 'err'; m.textContent = 'Erreur : ' + error.message; return; }
    m.className = ''; m.textContent = 'Solution enregistrée.' + (r.bad.length ? ' Non reconnu : ' + r.bad.slice(0, 10).join(', ') : '');
    P.grid($('solGrid'), r.h.question.options, () => r.range); load();
  };
}
