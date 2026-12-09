// Moteur partagé : état de la main, rendu de la table, grille de range.
(function () {
  const RANKS = 'AKQJT98765432';
  const fmt = x => (Math.round(x * 1000) / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 2 });
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Nom de l'action : préflop, chaque relance monte d'un cran (Raise, 3-bet, 4-bet…) ; postflop, Raise.
  function label(a, hand) {
    const j = hand.actions.indexOf(a), firstStreet = hand.actions.findIndex(x => x.k === 'street');
    let name = 'Raise ';
    if (a.k === 'r' && (firstStreet < 0 || j < firstStreet)) {
      const n = hand.actions.slice(0, j + 1).filter(x => x.k === 'r').length;
      name = n === 1 ? 'Raise ' : (n + 1) + '-bet ';
    }
    return ({ f: 'Fold', x: 'Check', c: 'Call ' + fmt(a.to), r: name + fmt(a.to), b: 'Bet ' + fmt(a.to), ai: 'All-in ' + fmt(a.to) })[a.k];
  }

  // Questions d'une main, au format commun. Ancien format (une seule "question" avec range de Hero) accepté.
  // range.who : 'hero' (range de Hero au moment de la décision) ou 'villain' (range de l'adversaire).
  // solKey : clé de la solution HRC dans Supabase.
  function questions(hand) {
    if (hand._qs) return hand._qs;
    const list = hand.questions || [{ at: hand.question.at, prompt: hand.question.prompt,
      range: { who: 'hero', title: 'Range de Hero', prompt: hand.question.rangePrompt, options: hand.question.options } }];
    let k = 0;
    const withW = q => { if (!q.range || !q.range.base) return q;
      const S = state(hand, q.at - 1); return Object.assign({}, q, { range: Object.assign({}, q.range, { W: baseWeights(q.range.base, S.board) }) }); };
    hand._qs = list.map(withW).map(q => Object.assign({}, q, q.range ? { range: Object.assign({}, q.range, { solKey: q.range.solKey || (k++ === 0 ? hand.id : hand.id + '#' + k) }) } : {}));
    return hand._qs;
  }

  // État de la main après l'action n (inclusive).
  function state(hand, n) {
    const P = hand.players, B = hand.blinds;
    const sb = P.findIndex(p => p.p === 'SB'), bb = P.findIndex(p => p.p === 'BB');
    const S = { st: P.map(p => p.s), bet: P.map(() => 0), fold: P.map(() => false), tag: P.map(() => ''), pot: 0, board: [], act: -1 };
    for (let j = 0; j <= n && j < hand.actions.length; j++) {
      const a = hand.actions[j];
      if (a.k === 'start') {
        P.forEach((p, i) => { S.st[i] -= B.ante; S.pot += B.ante; });
        if (sb >= 0) { S.st[sb] -= B.sb; S.bet[sb] = B.sb; S.tag[sb] = 'SB ' + fmt(B.sb); }
        if (bb >= 0) { S.st[bb] -= B.bb; S.bet[bb] = B.bb; S.tag[bb] = 'BB ' + fmt(B.bb); }
        continue;
      }
      if (a.k === 'street') {
        S.pot += S.bet.reduce((x, y) => x + y, 0); S.bet = S.bet.map(() => 0);
        S.board = S.board.concat(a.cards); S.tag = S.tag.map((t, i) => S.fold[i] ? t : ''); S.act = -1; continue;
      }
      S.act = a.i;
      if (a.to != null) { S.st[a.i] -= a.to - S.bet[a.i]; S.bet[a.i] = a.to; }
      if (a.k === 'f') S.fold[a.i] = true;
      S.tag[a.i] = label(a, hand);
    }
    return S;
  }

  function cardHtml(c) {
    const r = c[0] === 'T' ? '10' : c[0], s = { h: '♥', d: '♦', c: '♣', s: '♠' }[c[1]];
    return `<div class="card s${c[1]}">${r}<small>${s}</small></div>`;
  }

  // Crée la table dans el et renvoie render(n).
  function table(el, hand) {
    el.innerHTML = '<div class="felt"></div><div class="mid"><div class="pot"></div><div class="board"></div></div>';
    const pot = el.querySelector('.pot'), board = el.querySelector('.board');
    const seats = hand.players.map(p => {
      const s = document.createElement('div'); s.className = 'seat' + (p.hero ? ' hero' : ''); el.appendChild(s);
      const b = document.createElement('div'); b.className = 'bet'; el.appendChild(b);
      return { s, b };
    });
    const dl = document.createElement('div'); dl.className = 'dealer'; dl.textContent = 'D'; el.appendChild(dl);
    const N = hand.players.length, btn = hand.players.findIndex(p => p.p === 'BTN');
    function geo(k) {
      const t = (90 + k * 360 / N) * Math.PI / 180, w = innerWidth <= 600;
      return { x: 50 + (w ? 41 : 44) * Math.cos(t), y: 50 + (w ? 42 : 41) * Math.sin(t), bx: 50 + (w ? 26 : 29) * Math.cos(t), by: 48 + (w ? 26 : 25) * Math.sin(t) };
    }
    function place() {
      hand.players.forEach((p, k) => {
        const g = geo(k);
        Object.assign(seats[k].s.style, { left: g.x + '%', top: g.y + '%' });
        Object.assign(seats[k].b.style, { left: g.bx + '%', top: g.by + '%' });
      });
      if (btn >= 0) { const g = geo(btn); dl.style.left = (g.bx + (50 - g.bx) * 0.25 + 4) + '%'; dl.style.top = (g.by + (50 - g.by) * 0.25) + '%'; }
    }
    addEventListener('resize', place); place();
    return function render(n) {
      const S = state(hand, n);
      hand.players.forEach((p, k) => {
        const w = seats[k];
        w.s.classList.toggle('out', S.fold[k]); w.s.classList.toggle('act', S.act === k);
        const cs = p.c ? p.c.map(cardHtml).join('') : (S.fold[k] ? '' : '<div class="card back"></div><div class="card back"></div>');
        const t = S.tag[k];
        w.s.innerHTML = `<div class="hole">${cs}</div><div class="plate"><div class="nm">${esc(p.n)}</div><div class="st">${fmt(S.st[k])} BB</div>${p.ko ? `<div class="ko">KO ${esc(p.ko)}</div>` : ''}<span class="ps">${esc(p.p)}</span></div><div class="tag${t.startsWith('All-in') ? ' ai' : ''}">${esc(t)}</div>`;
        w.b.textContent = S.bet[k] ? fmt(S.bet[k]) : ''; w.b.style.display = S.bet[k] ? 'flex' : 'none';
      });
      pot.textContent = 'Pot : ' + fmt(S.pot + S.bet.reduce((x, y) => x + y, 0)) + ' BB';
      board.innerHTML = S.board.map(cardHtml).join('');
      return S;
    };
  }

  function describe(hand, j) {
    const a = hand.actions[j], P = hand.players;
    if (a.k === 'start') return 'Préflop : antes et blindes postées.';
    if (a.k === 'street') return a.st + ' : ' + a.cards.map(c => c.replace('T', '10')).join(' ');
    return P[a.i].n + ' (' + P[a.i].p + ') : ' + label(a, hand);
  }

  // --- Ranges ---
  const handName = (r, c) => r === c ? RANKS[r] + RANKS[c] : r < c ? RANKS[r] + RANKS[c] + 's' : RANKS[c] + RANKS[r] + 'o';
  const HANDS169 = []; for (let r = 0; r < 13; r++) for (let c = 0; c < 13; c++) HANDS169.push(handName(r, c));
  const combos = h => h.length === 2 ? 6 : h[2] === 's' ? 4 : 12;

  // Range = { main: [f0, f1, ...] } en %, une valeur par option (somme 100). Absent = 100 % première option.
  function freqs(range, h, n) { const v = range && range[h]; if (v && v.length === n) return v; const d = Array(n).fill(0); d[0] = 100; return d; }

  function cellBg(f, opts) {
    let acc = 0; const stops = [];
    f.forEach((v, i) => { if (v <= 0) return; stops.push(`${opts[i].color} ${acc}% ${acc + v}%`); acc += v; });
    return stops.length ? `linear-gradient(90deg,${stops.join(',')})` : opts[0].color;
  }

  // Range de départ au combo près ("AsKs: 0.5, 2d2c: 0.03", format GTO Wizard) -> poids par main (0 à 1),
  // en retirant les combos bloqués par les cartes mortes (board, cartes de Hero si on veut).
  function baseWeights(text, dead) {
    const D = new Set((dead || []).map(c => c[0].toUpperCase() + c[1].toLowerCase()));
    const sum = {};
    String(text || '').split(',').forEach(t => {
      const add = (r1, s1, r2, s2, f) => {
        const c1 = r1 + s1, c2 = r2 + s2; if (D.has(c1) || D.has(c2)) return;
        let a = r1, b = r2; if (RANKS.indexOf(a) > RANKS.indexOf(b)) [a, b] = [b, a];
        const h = a === b ? a + b : a + b + (s1 === s2 ? 's' : 'o');
        sum[h] = (sum[h] || 0) + Math.min(1, f);
      };
      const m = t.trim().match(/^([2-9TJQKA])([cdhs])([2-9TJQKA])([cdhs])\s*:\s*([\d.]+)$/i);
      if (m) { add(m[1].toUpperCase(), m[2].toLowerCase(), m[3].toUpperCase(), m[4].toLowerCase(), parseFloat(m[5])); return; }
      // Format par main ("AA:0.5", "AKs", "AJo:0.25") : même fréquence pour chaque combo.
      const g = t.trim().match(/^([2-9TJQKA])([2-9TJQKA])([so]?)\s*(?::\s*([\d.]+))?$/i); if (!g) return;
      const a = g[1].toUpperCase(), b = g[2].toUpperCase(), k = (g[3] || '').toLowerCase(), f = g[4] != null ? parseFloat(g[4]) : 1, S = 'cdhs';
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        if (a === b) { if (j > i) add(a, S[i], b, S[j], f); }
        else if ((k === 's' && i === j) || (k === 'o' && i !== j) || (!k)) add(a, S[i], b, S[j], f);
      }
    });
    const w = {}; HANDS169.forEach(h => { w[h] = Math.min(1, (sum[h] || 0) / combos(h)); });
    return w;
  }
  const wt = (W, h) => W ? W[h] : 1;

  // Dessine une grille dans el. onPaint(h) appelé quand on peint (mode édition).
  // W (facultatif) : poids par main ; la part hors range est assombrie, les mains à 0 ne se peignent pas.
  function grid(el, opts, getRange, onPaint, W) {
    el.classList.add('grid');
    el.innerHTML = HANDS169.map(h => `<div class="cell${W && !W[h] ? ' off' : ''}" data-h="${h}"><span>${h}</span></div>`).join('');
    const cells = [...el.children];
    function draw() { const R = getRange(); cells.forEach(c => {
      const h = c.dataset.h, w = wt(W, h);
      if (W && !w) { c.style.background = ''; return; }
      const bg = cellBg(freqs(R, h, opts.length), opts);
      c.style.background = w < 1 ? `linear-gradient(to top,transparent ${w * 100}%,var(--part) ${w * 100}%),${bg}` : bg;
    }); }
    if (onPaint) {
      let down = false;
      const hit = e => { const t = document.elementFromPoint(e.clientX, e.clientY); const c = t && t.closest('.cell'); if (c && el.contains(c) && !c.classList.contains('off')) { onPaint(c.dataset.h); draw(); } };
      el.addEventListener('pointerdown', e => { down = true; el.setPointerCapture(e.pointerId); hit(e); e.preventDefault(); });
      el.addEventListener('pointermove', e => { if (down) hit(e); });
      el.addEventListener('pointerup', () => { down = false; });
      el.addEventListener('pointercancel', () => { down = false; });
    }
    draw();
    return draw;
  }

  // Totaux par option en % des combos (des 1326, ou de la range de départ W).
  function totals(range, n, W) {
    const t = Array(n).fill(0); let tot = 0;
    HANDS169.forEach(h => { const w = combos(h) * wt(W, h); tot += w; freqs(range, h, n).forEach((v, i) => t[i] += v * w); });
    return t.map(v => tot ? v / tot : 0);
  }

  // Score de proximité 0-100 entre deux ranges (pondéré par combos).
  function score(a, b, n, W) {
    let s = 0, tot = 0;
    HANDS169.forEach(h => { const w = combos(h) * wt(W, h), x = freqs(a, h, n), y = freqs(b, h, n); let d = 0; for (let i = 0; i < n; i++) d += Math.abs(x[i] - y[i]); s += w * (1 - d / 200); tot += w; });
    return tot ? 100 * s / tot : 100;
  }

  // Recouvrement 0-100 des parties « dans la range » (options 1..n) : utile quand la range est petite,
  // où le score ci-dessus serait gonflé par toutes les mains absentes des deux côtés.
  function overlap(a, b, n, W) {
    let mn = 0, mx = 0;
    HANDS169.forEach(h => { const w = combos(h) * wt(W, h), x = freqs(a, h, n), y = freqs(b, h, n); for (let i = 1; i < n; i++) { mn += w * Math.min(x[i], y[i]); mx += w * Math.max(x[i], y[i]); } });
    return mx ? 100 * mn / mx : 100;
  }

  // Parse une range texte : "AA,AKs:0.5,KQo:50" ou "[50]AQs,AJs[/50]", "22+", "ATs+", "KTs-K7s", "AK".
  function expand(tok) {
    tok = tok.trim(); if (!tok) return [];
    const idx = ch => RANKS.indexOf(ch);
    let m;
    if ((m = tok.match(/^([2-9TJQKA])\1\+$/))) { const r = idx(m[1]); const out = []; for (let i = 0; i <= r; i++) out.push(RANKS[i] + RANKS[i]); return out; }
    if ((m = tok.match(/^([2-9TJQKA])\1-([2-9TJQKA])\2$/))) { let a = idx(m[1]), b = idx(m[2]); if (a > b) [a, b] = [b, a]; const out = []; for (let i = a; i <= b; i++) out.push(RANKS[i] + RANKS[i]); return out; }
    if ((m = tok.match(/^([2-9TJQKA])([2-9TJQKA])([so]?)\+$/))) { const hi = idx(m[1]), lo = idx(m[2]); const out = []; for (let i = lo; i > hi; i--) out.push(...suf(m[1] + RANKS[i], m[3])); return out; }
    if ((m = tok.match(/^([2-9TJQKA])([2-9TJQKA])([so]?)-\1([2-9TJQKA])\3$/))) { let a = idx(m[2]), b = idx(m[4]); if (a > b) [a, b] = [b, a]; const out = []; for (let i = a; i <= b; i++) out.push(...suf(m[1] + RANKS[i], m[3])); return out; }
    if ((m = tok.match(/^([2-9TJQKA])([2-9TJQKA])([so]?)$/))) { if (m[1] === m[2]) return [m[1] + m[2]]; const a = idx(m[1]) < idx(m[2]) ? m[1] + m[2] : m[2] + m[1]; return suf(a, m[3]); }
    return null;
    function suf(base, s) { return s ? [base + s] : [base + 's', base + 'o']; }
  }
  function parseRange(text) {
    const out = {}, bad = [];
    text = String(text || '').replace(/\[(\d+(?:\.\d+)?)\]([^\[]*)\[\/\1\]/g, (_, f, body) => body.split(',').map(t => t.trim() && t.trim() + ':' + f).filter(Boolean).join(','));
    text.split(/[,\s]+/).forEach(raw => {
      if (!raw) return;
      let [tok, f] = raw.split(':'); let v = f == null ? 1 : parseFloat(f.replace(',', '.'));
      if (isNaN(v)) { bad.push(raw); return; }
      if (v > 1) v = v / 100;
      const hs = expand(tok.replace(/[^2-9TJQKAso+\-]/gi, '').replace(/^(.)(.)/, (x, a, b) => a.toUpperCase() + b.toUpperCase()));
      if (!hs) { bad.push(raw); return; }
      hs.forEach(h => out[h] = Math.max(0, Math.min(1, v)));
    });
    return { map: out, bad };
  }

  window.Poker = { questions, RANKS, HANDS169, combos, fmt, esc, state, table, describe, cardHtml, freqs, grid, totals, score, overlap, baseWeights, parseRange, cellBg };
})();
