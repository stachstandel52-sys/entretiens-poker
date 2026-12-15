// Espace coach du quiz petit 3-bet : connexion, liste des élèves, détail, mains les plus ratées.
{
  const $ = id => document.getElementById(id);
  const C = window.APP_CONFIG, P = window.Poker, Q = window.Q3B;
  const sb = window.supabase.createClient(C.supabaseUrl, C.supabaseKey);
  const ACT = [{ label: 'Fold', color: '#9aa39d' }, { label: 'Call', color: '#2E7D32' }, { label: 'Petit 3-bet', color: '#D32F2F' }, { label: 'Jam', color: '#7B1FA2' }];
  const spotOf = id => Q.spots.find(s => s.id === id);
  const POS = ['LJ', 'HJ', 'CO', 'BTN', 'SB', 'BB'], bb = x => String(x).replace('.', ',');
  const spotName = id => { const s = spotOf(id); if (!s) return id;
    const who = s.kind === 'def' ? `${POS[s.hero]} ${bb(s.stacks[s.hero])} vs 3-bet ${POS[s.tb]} ${bb(s.stacks[s.tb])}` : (s.sit === 'A' ? 'BTN 61 vs HJ 16,5' : 'CO 16,5 vs HJ 25');
    return `${s.kind === 'def' ? 'Défense' : '3-bettor'} · ${s.mode === 'theorie' ? 'Théorie' : /^soft/.test(s.id) ? 'Soft exploit' : 'Exploit'} · ${s.stageLabel} · ${who}`; };
  const SECL = { 'tb-theorie': '3-bettor théorie', 'tb-exploit': '3-bettor exploit', 'def-theorie': 'défense théorie', 'def-exploit': 'défense exploit', tout: 'tout le quiz', theorie: 'théorie (ancienne version)', exploit: 'exploit (ancienne version)' };
  const date = d => new Date(d).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
  let subs = [], selId = null;
  $('mail').value = C.adminEmail;

  $('f-login').addEventListener('submit', async e => {
    e.preventDefault();
    const msg = $('loginMsg'); msg.hidden = false; msg.className = '';
    const email = $('mail').value.trim(), pw = $('pw').value;
    if (pw) {
      msg.textContent = 'Connexion…';
      const { error } = await sb.auth.signInWithPassword({ email, password: pw });
      if (error) { msg.className = 'err'; msg.textContent = 'Erreur : ' + error.message + '. Laisse le mot de passe vide pour recevoir un lien par email.'; }
      return;
    }
    msg.textContent = 'Envoi du lien…';
    const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } });
    if (error) { msg.className = 'err'; msg.textContent = 'Erreur : ' + error.message; return; }
    msg.textContent = 'Lien envoyé. Ouvre ton email et clique sur le lien : tu reviendras ici connecté.';
  });
  $('logout').onclick = async () => { await sb.auth.signOut(); location.reload(); };
  $('reload').onclick = load;
  sb.auth.onAuthStateChange((ev, s) => { if (s) enter(s); });
  sb.auth.getSession().then(({ data }) => { if (data.session) enter(data.session); });

  let entered = false;
  function enter(session) {
    if (entered) return; entered = true;
    if (session.user.email !== C.adminEmail) { $('loginMsg').hidden = false; $('loginMsg').className = 'err'; $('loginMsg').textContent = 'Ce compte n’a pas accès aux réponses.'; return; }
    $('s-login').hidden = true; $('s-admin').hidden = false;
    $('who2').textContent = 'Connecté : ' + session.user.email;
    if (location.hash) history.replaceState(null, '', location.pathname);
    load();
  }

  async function load() {
    const { data, error } = await sb.from('submissions').select('*').like('hand_id', 'q3b-%').order('created_at', { ascending: false });
    if (error) { $('detail').innerHTML = `<p class="err">${P.esc(error.message)}</p>`; return; }
    subs = data || [];
    $('empty').hidden = subs.length > 0;
    $('list').innerHTML = subs.map(s => { const a = s.answers || {};
      return `<li data-id="${s.id}" tabindex="0" class="${s.id === selId ? 'on' : ''}"><strong>${P.esc(s.candidate)}</strong><small>${date(s.created_at)} · ${P.esc(SECL[a.section] || a.section || '')}</small><small>Score ${String(a.score).replace('.', ',')}/${a.total} (${a.total ? Math.round(100 * a.score / a.total) : 0} %)</small></li>`; }).join('');
    if (selId && subs.find(s => s.id === selId)) detail(selId); else $('detail').innerHTML = '<p class="sub">Choisis un élève dans la liste.</p>';
    stats();
  }
  const pick = e => { const li = e.target.closest('li'); if (li) { selId = li.dataset.id; load(); } };
  $('list').addEventListener('click', pick);
  $('list').addEventListener('keydown', e => { if (e.key === 'Enter') pick(e); });

  function fbar(f) {
    return `<div class="fbar">${f.map((v, i) => v > 0 ? `<i style="width:${v}%;background:${ACT[i].color}"></i>` : '').join('')}</div><div class="ftx">${f.map((v, i) => v > 0 ? `${ACT[i].label} ${v} %` : '').filter(Boolean).join(' · ')}</div>`;
  }

  // Ancien format (une action, ok) ou nouveau (mix m, points pts).
  const ans = r => r.sel ? [0, 1, 2, 3].map(i => r.sel.includes(i) ? 100 / r.sel.length : 0) : (r.m || [0, 1, 2, 3].map(i => i === r.a ? 100 : 0));
  const ansTxt = r => r.sel ? r.sel.map(i => ACT[i].label).join(' + ') : null;
  const pts = r => r.pts != null ? r.pts : (r.ok ? 1 : 0);
  function detail(id) {
    const s = subs.find(x => x.id === id); if (!s) return;
    const a = s.answers || {}, groups = {};
    (a.items || []).forEach(r => { (groups[r.s] = groups[r.s] || []).push(r); });
    const fr = x => String(x).replace('.', ',');
    $('detail').innerHTML = `<div class="card-box"><h2>${P.esc(s.candidate)}</h2><p class="sub">${date(s.created_at)} · score ${String(a.score).replace('.', ',')}/${a.total}</p>
      ${Object.keys(groups).map(k => { const g = groups[k], n = fr(g.reduce((t, r) => t + pts(r), 0));
        return `<div class="step"><h3>${P.esc(spotName(k))} · ${n}/${g.length}</h3><table class="ctab"><tr><th>Main</th><th>Réponse</th><th>Solution</th><th></th></tr>
          ${g.map(r => `<tr><td><span class="cards">${(r.c || []).map(P.cardHtml).join('')}</span></td><td>${ansTxt(r) || fbar(ans(r))}</td><td>${fbar(r.f)}</td><td class="${pts(r) === 1 ? 'good' : pts(r) ? 'half' : 'bad'}">${pts(r) === 1 ? '✓' : pts(r) ? '½' : '✗'}</td></tr>`).join('')}</table></div>`; }).join('')}
      ${a.comment ? `<p style="margin-top:14px;white-space:pre-wrap"><strong>Commentaire :</strong> ${P.esc(a.comment)}</p>` : ''}
      <div class="ctl" style="margin-top:14px"><button id="del">Supprimer cette réponse</button></div></div>`;
    let armed = false;
    $('del').onclick = async () => {
      if (!armed) { armed = true; $('del').textContent = 'Confirmer la suppression (définitive)'; return; }
      const { error } = await sb.from('submissions').delete().eq('id', s.id);
      if (error) { $('del').textContent = 'Erreur : ' + error.message; return; }
      selId = null; load();
    };
  }

  // Taux d'erreur par main et par situation, tous élèves confondus.
  function stats() {
    const m = {};
    subs.forEach(s => (s.answers.items || []).forEach(r => { const k = r.s + '|' + r.h; const x = m[k] = m[k] || { s: r.s, h: r.h, f: r.f, n: 0, bad: 0, ans: [0, 0, 0, 0] }; x.n++; x.bad += 1 - pts(r); ans(r).forEach((v, i) => x.ans[i] += v / 100); }));
    const rows = Object.values(m).filter(x => x.bad > 0).sort((a, b) => b.bad / b.n - a.bad / a.n || b.n - a.n).slice(0, 25);
    $('stats').innerHTML = rows.length ? `<tr><th>Situation</th><th>Main</th><th>Ratée</th><th>Réponses des élèves</th><th>Solution</th></tr>` + rows.map(x =>
      `<tr><td>${P.esc(spotName(x.s))}</td><td><strong>${x.h}</strong></td><td>${String(Math.round(x.bad * 10) / 10).replace('.', ',')}/${x.n}</td><td>${x.ans.map((v, i) => v ? `${ACT[i].label} ${Math.round(100 * v / x.n)} %` : '').filter(Boolean).join(' · ')}</td><td>${fbar(x.f)}</td></tr>`).join('') : '<tr><td class="sub">Pas encore de main ratée.</td></tr>';
  }
}
