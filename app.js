/* CardioDx frontend — vanilla JS, talks to the Prolog server (server.pl) */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const D = window.I18N;

  const VITALS = ['bp_high', 'troponin_high', 'st_elevation', 'ecg_irregular', 'friction_rub', 'systolic_murmur'];
  const RISK_FACTORS = ['smoker', 'diabetes', 'hypertension', 'high_chol', 'family_cvd', 'obese'];
  const MAX_QUESTIONS = 20;     // safety cap for the wizard
  const STOP_CF = 0.9;          // stop asking when the top diagnosis reaches this certainty
  const MAX_SCORE = 12;
  const NAME_TO_ID = {};
  Object.keys(D.diseases).forEach(id => { NAME_TO_ID[D.diseases[id].en] = id; });

  const state = {
    lang: localStorage.getItem('cardiodx.lang') || 'en',
    screen: 'start',
    current: null,          // {symptom, text}
    answered: 0,
    flags: [],
    busy: false,
    patient: { age: '', sex: '', factors: new Set() },
    risk: { score: 0, level: 'low' },
    diag: [],
    lastExplain: null
  };

  /* ---------------- helpers ---------------- */
  const t = k => (D.ui[state.lang][k] ?? D.ui.en[k] ?? k);
  const dname = id => (D.diseases[id] ? D.diseases[id][state.lang] : id);
  const dadvice = (id, fallback) => (D.advice[id] ? D.advice[id][state.lang] : fallback);
  const flagText = f => (D.flags[f.id] ? D.flags[f.id][state.lang] : f.message);
  const labelOf = id => {
    if (state.lang === 'ar' && D.labels_ar[id]) return D.labels_ar[id];
    const map = { ecg: 'ECG', bp: 'BP', st: 'ST', pnd: 'PND', cf: 'CF' };
    const s = id.split('_').map(w => map[w] || w).join(' ');
    return s.charAt(0).toUpperCase() + s.slice(1);
  };
  const qText = (id, serverText) => (state.lang === 'ar' && D.questions_ar[id]) ? D.questions_ar[id] : serverText;
  const pct = cf => Math.round(cf * 1000) / 10;
  const fmt = n => (Math.round(n * 10) / 10).toFixed(1);
  const levelColor = l => (l === 'high' ? 'var(--accent)' : l === 'moderate' ? 'var(--warn)' : 'var(--good)');

  // Backend detection: use the Prolog server when it answers, otherwise the bundled JS engine (static hosting, e.g. Vercel)
  let remote = false;
  const ready = (async () => {
    try {
      const r = await fetch('api/why?symptom=sweating', { cache: 'no-store' });
      remote = r.ok && (r.headers.get('content-type') || '').includes('json');
    } catch (e) { remote = false; }
    const n = document.getElementById('mode-note');
    if (n) { n.dataset.mode = remote ? 'prolog' : 'js'; n.textContent = t(remote ? 'mode_prolog' : 'mode_js'); }
  })();

  async function api(path, method = 'GET', body) {
    await ready;
    if (!remote) {
      try { return await window.CardioEngine.handle(path, method, body); }
      catch (e) { toast(e.message, true); throw e; }
    }
    let res;
    try {
      res = await fetch(path, {
        method,
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined
      });
    } catch (e) { toast(t('err_server'), true); throw e; }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { toast(data.error || 'Server error', true); throw new Error(data.error || res.status); }
    return data;
  }

  let toastTimer;
  function toast(msg, err) {
    const el = $('#toast'); el.textContent = msg; el.className = 'toast' + (err ? ' err' : ''); el.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 5200);
  }

  function countUp(el, to, ms = 900, decimals = 1) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = to.toFixed(decimals); return; }
    const t0 = performance.now();
    (function step(now) {
      const p = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - p, 3);
      el.textContent = (to * e).toFixed(decimals);
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* ---------------- i18n / theme ---------------- */
  function applyLang() {
    const l = state.lang;
    document.documentElement.lang = l;
    document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem('cardiodx.lang', l);
    $('#lang-label').textContent = l === 'ar' ? 'English' : 'العربية';
    $$('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    $$('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
    const mn = document.getElementById('mode-note'); if (mn && mn.dataset.mode) mn.textContent = t(mn.dataset.mode === 'prolog' ? 'mode_prolog' : 'mode_js');
    $('#btn-theme').setAttribute('aria-label', t('theme'));
    $('#btn-lang').setAttribute('aria-label', t('lang'));
    renderToggles(); renderVitals(); renderRiskBar(); renderHistory();
    if (state.current) renderQuestion(false);
    renderAlert();
    if (state.screen === 'results') renderResults(false);
    if (!$('#modal').hidden && state.lastExplain) renderExplain(state.lastExplain);
    const why = $('#why-box'); if (!why.hidden) fillWhy();
  }
  function toggleLang() { state.lang = state.lang === 'ar' ? 'en' : 'ar'; applyLang(); }
  function toggleTheme() {
    const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', cur);
    localStorage.setItem('cardiodx.theme', cur);
  }

  /* ---------------- navigation ---------------- */
  const STEP_OF = { patient: 1, wizard: 2, vitals: 3, results: 4 };
  function go(name) {
    state.screen = name;
    $$('.screen').forEach(s => s.classList.toggle('active', s.dataset.screen === name));
    const step = STEP_OF[name];
    const stepper = $('#stepper'); stepper.hidden = !step;
    $$('li', stepper).forEach(li => {
      const n = +li.dataset.step;
      li.classList.toggle('done', n < step); li.classList.toggle('now', n === step);
    });
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    if (name === 'patient') setTimeout(() => $('#age').focus({ preventScroll: true }), 60);
  }

  /* ---------------- emergency banner ---------------- */
  function renderAlert() {
    const box = $('#alert');
    if (!state.flags.length) { box.hidden = true; return; }
    $('#alert-msgs').innerHTML = '';
    state.flags.forEach((f, i) => {
      const d = document.createElement('div');
      d.textContent = flagText(f) + (i === 0 ? ' ' + t('call_now') : '');
      $('#alert-msgs').appendChild(d);
    });
    box.hidden = false;
  }
  function setFlags(flags) { state.flags = flags || []; renderAlert(); }

  /* ---------------- patient screen ---------------- */
  function renderToggles() {
    const wrap = $('#toggles'); wrap.innerHTML = '';
    RISK_FACTORS.forEach(id => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'tgl'; b.dataset.rf = id;
      b.setAttribute('aria-pressed', state.patient.factors.has(id));
      b.innerHTML = `<span>${t('rf_' + id)}</span><span class="sw" aria-hidden="true"></span>`;
      b.addEventListener('click', () => {
        if (state.patient.factors.has(id)) state.patient.factors.delete(id); else state.patient.factors.add(id);
        b.setAttribute('aria-pressed', state.patient.factors.has(id));
        updateRisk();
      });
      wrap.appendChild(b);
    });
  }
  function factorList() {
    const f = Array.from(state.patient.factors);
    const age = parseInt(state.patient.age, 10);
    if (age >= 55) f.push('age_55_plus');
    if (state.patient.sex === 'male') f.push('male');
    return f;
  }
  let riskTimer;
  function updateRisk() {
    clearTimeout(riskTimer);
    riskTimer = setTimeout(async () => {
      try { const r = await api('api/risk', 'POST', { factors: factorList() }); state.risk = r; renderRiskBar(); } catch (e) { /* toast shown */ }
    }, 120);
  }
  function renderRiskBar() {
    const r = state.risk;
    $('#risk-num').textContent = r.score;
    const fill = $('#risk-fill'); fill.style.width = (r.score / MAX_SCORE * 100) + '%'; fill.style.background = levelColor(r.level);
    const pill = $('#risk-level'); pill.textContent = t('level_' + r.level); pill.className = 'pill ' + r.level;
  }

  /* ---------------- wizard ---------------- */
  async function startSession() {
    if (state.busy) return; state.busy = true;
    try {
      const r = await api('api/start', 'POST');
      state.answered = 0; setFlags([]); state.diag = [];
      state.current = r.symptom ? { symptom: r.symptom, text: r.text } : null;
      await skipVitals();
      go('wizard'); renderQuestion(true);
    } catch (e) { /* toast */ } finally { state.busy = false; }
  }
  // vitals/test questions belong to the "Tests" step, so they are skipped inside the wizard
  async function skipVitals() {
    while (state.current && VITALS.includes(state.current.symptom)) {
      const r = await api('api/answer', 'POST', { symptom: state.current.symptom, choice: 'no' });
      setFlags(r.red_flags);
      state.current = r.next;
    }
  }
  function renderQuestion(animate) {
    if (!state.current) return;
    const q = $('#q-text');
    q.textContent = qText(state.current.symptom, state.current.text);
    q.dataset.symptom = state.current.symptom;
    if (animate) { q.style.animation = 'none'; void q.offsetWidth; q.style.animation = ''; }
    $('#q-num').textContent = state.answered + 1;
    $('#q-chip').textContent = labelOf(state.current.symptom);
    const p = Math.min(96, Math.round((state.answered / 14) * 100));
    $('#progress-fill').style.width = p + '%'; $('#progress').setAttribute('aria-valuenow', p);
    const why = $('#why-box'); why.hidden = true; $('#btn-why').setAttribute('aria-expanded', 'false');
    $$('.ans').forEach(b => { b.disabled = false; });
  }
  async function answer(choice) {
    if (state.busy || !state.current) return; state.busy = true;
    $$('.ans').forEach(b => { b.disabled = true; });
    try {
      const r = await api('api/answer', 'POST', { symptom: state.current.symptom, choice });
      state.answered++; setFlags(r.red_flags);
      state.current = r.next;
      await skipVitals();
      const dg = await api('api/diagnose'); state.diag = dg.diagnosis;
      const top = dg.diagnosis[0];
      if (!state.current || state.answered >= MAX_QUESTIONS || (top && top.cf >= STOP_CF)) { await finishWizard(); }
      else renderQuestion(true);
    } catch (e) { $$('.ans').forEach(b => { b.disabled = false; }); }
    finally { state.busy = false; }
  }
  async function finishWizard(directToResults) {
    $('#progress-fill').style.width = '100%';
    if (directToResults) { await showResults(); } else { go('vitals'); }
  }
  async function fillWhy() {
    if (!state.current) return;
    const box = $('#why-box');
    try {
      const r = await api('api/why?symptom=' + encodeURIComponent(state.current.symptom));
      const names = (r.diseases || []).map(n => NAME_TO_ID[n] ? dname(NAME_TO_ID[n]) : n);
      box.innerHTML = names.length ? `<b>${t('why_text')}</b><ul>${names.map(n => `<li>${n}</li>`).join('')}</ul>` : t('why_none');
    } catch (e) { box.textContent = t('why_none'); }
  }
  async function toggleWhy() {
    const box = $('#why-box'), btn = $('#btn-why');
    if (!box.hidden) { box.hidden = true; btn.setAttribute('aria-expanded', 'false'); return; }
    await fillWhy(); box.hidden = false; btn.setAttribute('aria-expanded', 'true');
  }

  /* ---------------- vitals ---------------- */
  const vitalsOn = new Set();
  function renderVitals() {
    const g = $('#vitals-grid'); g.innerHTML = '';
    VITALS.forEach(id => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'vchip'; b.dataset.v = id;
      b.setAttribute('aria-pressed', vitalsOn.has(id));
      b.innerHTML = `<span class="tick"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><span>${t('v_' + id)}</span>`;
      b.addEventListener('click', () => {
        if (vitalsOn.has(id)) vitalsOn.delete(id); else vitalsOn.add(id);
        b.setAttribute('aria-pressed', vitalsOn.has(id));
      });
      g.appendChild(b);
    });
  }
  async function submitVitals() {
    if (state.busy) return; state.busy = true;
    try {
      for (const id of vitalsOn) {
        const r = await api('api/answer', 'POST', { symptom: id, choice: 'yes' });
        setFlags(r.red_flags);
      }
      await showResults();
    } catch (e) { /* toast */ } finally { state.busy = false; }
  }

  /* ---------------- results ---------------- */
  async function showResults() {
    const dg = await api('api/diagnose');
    state.diag = dg.diagnosis; setFlags(dg.red_flags);
    go('results'); renderResults(true); saveHistory();
  }
  function confLabel(cf) { return cf >= 0.7 ? t('conf_high') : cf >= 0.4 ? t('conf_moderate') : t('conf_low'); }
  function gaugeSVG(score) {
    const L = 157.08, frac = Math.min(1, score / MAX_SCORE), lvl = state.risk.level;
    return `<svg viewBox="0 0 120 70" aria-hidden="true"><path d="M10 62 A50 50 0 0 1 110 62" fill="none" stroke="var(--line)" stroke-width="11" stroke-linecap="round"/>
      <path id="gauge-arc" d="M10 62 A50 50 0 0 1 110 62" fill="none" stroke="${levelColor(lvl)}" stroke-width="11" stroke-linecap="round" stroke-dasharray="0 ${L}" style="transition:stroke-dasharray 1.1s cubic-bezier(.22,.7,.2,1)" data-to="${(L * frac).toFixed(1)} ${L}"/></svg>`;
  }
  function renderResults(animate) {
    const body = $('#results-body');
    const age = state.patient.age, sex = state.patient.sex;
    $('#print-meta').textContent = new Date().toLocaleString(state.lang === 'ar' ? 'ar-EG' : 'en-GB') +
      ' · ' + t('summary_patient') + ': ' + [age ? age : '', sex ? t(sex) : ''].filter(Boolean).join(', ') +
      ' · ' + t('risk_score') + ': ' + state.risk.score + '/' + MAX_SCORE + ' (' + t('level_' + state.risk.level) + ')';
    if (!state.diag.length) {
      body.innerHTML = `<div class="card empty"><h2>${t('none_h')}</h2><p class="muted">${t('none_p')}</p></div>` + riskCardHTML();
      animateGauge(animate); return;
    }
    const top = state.diag[0];
    const rows = state.diag.map((d, i) => `
      <li class="${i === 0 ? 'open' : ''}" data-id="${d.id}">
        <button class="dx-head" aria-expanded="${i === 0}">
          <span class="dx-top"><span>${dname(d.id)}</span><span><span class="cnt" data-to="${pct(d.cf)}">0.0</span>%</span></span>
          <span class="bar"><i data-w="${pct(d.cf)}" style="background:${i === 0 ? 'var(--accent)' : i === 1 ? 'var(--good)' : 'var(--muted)'}"></i></span>
        </button>
        <div class="dx-body"><p>${dadvice(d.id, d.advice)}</p>
          <button class="mini-btn" data-how="${d.id}">${t('how_btn')}
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="${state.lang === 'ar' ? 'transform:scaleX(-1)' : ''}"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>
      </li>`).join('');
    body.innerHTML = `
      <div class="top-card">
        <p class="eyebrow">${t('most_likely')}</p>
        <h2>${dname(top.id)}</h2>
        <div class="top-row"><span class="big-pct"><span id="top-pct" data-to="${pct(top.cf)}">0.0</span><small>%</small></span><span class="conf-tag">${confLabel(top.cf)}</span></div>
      </div>
      <div class="two-col">
        <div class="card"><h2 class="sec-h">${t('differential')}</h2><p class="muted small">${t('differential_sub')}</p><ul class="dx">${rows}</ul></div>
        ${riskCardHTML()}
      </div>
      <div class="card next-steps"><h2 class="sec-h">${t('next_steps')}</h2>
        <ul>${nextSteps(top)}</ul></div>`;
    // animations
    requestAnimationFrame(() => {
      $$('.bar i', body).forEach(i => { i.style.width = i.dataset.w + '%'; });
      $$('.cnt', body).forEach(c => countUp(c, +c.dataset.to));
      countUp($('#top-pct'), +$('#top-pct').dataset.to);
      animateGauge(true);
    });
    $$('.dx-head', body).forEach(h => h.addEventListener('click', () => {
      const li = h.parentElement; const open = li.classList.toggle('open'); h.setAttribute('aria-expanded', open);
    }));
    $$('[data-how]', body).forEach(b => b.addEventListener('click', () => openExplain(b.dataset.how)));
  }
  function nextSteps(top) {
    const steps = dadvice(top.id, top.advice).split(/,\s+|،\s*/).filter(Boolean);
    return steps.map(s => `<li>${s.replace(/\.$/, '')}</li>`).join('');
  }
  function riskCardHTML() {
    const r = state.risk;
    return `<div class="card gauge"><h2 class="sec-h" style="justify-self:start">${t('risk_score')}</h2>
      ${gaugeSVG(r.score)}<div class="g-num">${r.score}</div><div class="g-cap">${t('of12')}</div>
      <span class="pill ${r.level}">${t('level_' + r.level)}</span></div>`;
  }
  function animateGauge() {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const a = $('#gauge-arc'); if (a) a.setAttribute('stroke-dasharray', a.dataset.to);
    }));
  }

  /* ---------------- explain panel (How?) ---------------- */
  async function openExplain(id) {
    try {
      const r = await api('api/explain?disease=' + encodeURIComponent(id));
      state.lastExplain = { id, data: r };
      renderExplain(state.lastExplain);
      const m = $('#modal'); m.hidden = false; document.body.style.overflow = 'hidden';
      $('#modal-close').focus();
    } catch (e) { /* toast */ }
  }
  function closeExplain() { $('#modal').hidden = true; document.body.style.overflow = ''; }
  function renderExplain({ id, data }) {
    $('#modal-title').textContent = dname(id);
    let acc = 0;
    const fired = data.fired_rules || [];
    const items = fired.map((f, i) => {
      const prev = acc; acc = prev + f.contribution * (1 - prev);
      const minEv = f.rule_cf ? f.contribution / f.rule_cf : 0;
      const calc = i === 0 ? `${t('first_rule')} → ${f.contribution.toFixed(2)}`
        : `${prev.toFixed(4)} + ${f.contribution.toFixed(2)} × (1 − ${prev.toFixed(4)}) = ${acc.toFixed(4)}`;
      return `<li class="tl"><span class="dot">${i + 1}</span><div class="tl-card">
        <div class="tl-top"><code>${f.rule}</code><span class="run">${t('running')} <bdi dir="ltr">${fmt(acc * 100)}%</bdi></span></div>
        <div class="ev">${f.conditions.map(c => `<span>${labelOf(c)}</span>`).join('')}</div>
        <div class="nums"><div>${t('rule_cf')}<b>${f.rule_cf.toFixed(2)}</b></div><div>${t('weakest')}<b>${minEv.toFixed(2)}</b></div><div>${t('contribution')}<b>${f.contribution.toFixed(2)}</b></div></div>
        <div class="calc">${f.rule_cf.toFixed(2)} × ${minEv.toFixed(2)} = ${f.contribution.toFixed(2)} &nbsp;|&nbsp; ${calc}</div>
      </div></li>`;
    }).join('');
    $('#timeline').innerHTML = items;
    $('#final').innerHTML = `<span>${t('final_cf')}</span><strong dir="ltr">${fmt(acc * 100)}%</strong>`;
  }

  /* ---------------- history ---------------- */
  const HKEY = 'cardiodx.history';
  const loadHistory = () => { try { return JSON.parse(localStorage.getItem(HKEY)) || []; } catch (e) { return []; } };
  function saveHistory() {
    const top = state.diag[0];
    const list = loadHistory();
    list.unshift({ t: Date.now(), id: top ? top.id : null, cf: top ? top.cf : 0, risk: state.risk.score, level: state.risk.level });
    localStorage.setItem(HKEY, JSON.stringify(list.slice(0, 8)));
    const n = $('#saved-note'); n.textContent = t('saved'); n.hidden = false;
    renderHistory();
  }
  function renderHistory() {
    const list = loadHistory(), ul = $('#history-list');
    $('#btn-clear').hidden = !list.length;
    if (!list.length) { ul.innerHTML = `<li class="muted">${t('history_empty')}</li>`; return; }
    ul.innerHTML = list.map(h => `<li><b>${h.id ? dname(h.id) : '—'}</b><span class="pct">${h.id ? fmt(h.cf * 100) + '%' : ''}</span>
      <span class="pill ${h.level}">${t('level_' + h.level)}</span><time>${new Date(h.t).toLocaleDateString(state.lang === 'ar' ? 'ar-EG' : 'en-GB')}</time></li>`).join('');
  }

  /* ---------------- reset ---------------- */
  function newCase() {
    state.current = null; state.answered = 0; state.diag = []; setFlags([]);
    state.patient = { age: '', sex: '', factors: new Set() }; state.risk = { score: 0, level: 'low' };
    vitalsOn.clear(); $('#age').value = ''; $('#saved-note').hidden = true;
    $$('.seg button').forEach(b => b.setAttribute('aria-checked', 'false'));
    renderToggles(); renderVitals(); renderRiskBar(); go('start');
  }

  /* ---------------- wiring ---------------- */
  function init() {
    $('#btn-lang').addEventListener('click', toggleLang);
    $('#btn-theme').addEventListener('click', toggleTheme);
    $('#brand').addEventListener('click', () => { if (state.screen !== 'start' && confirmLeave()) newCase(); });
    $('#btn-start').addEventListener('click', () => { go('patient'); updateRisk(); });
    $$('[data-go]').forEach(b => b.addEventListener('click', () => go(b.dataset.go)));
    $('#age').addEventListener('input', e => { state.patient.age = e.target.value; updateRisk(); });
    $$('.seg button').forEach(b => b.addEventListener('click', () => {
      state.patient.sex = b.dataset.sex;
      $$('.seg button').forEach(x => x.setAttribute('aria-checked', x === b));
      updateRisk();
    }));
    $('#btn-patient-next').addEventListener('click', startSession);
    $$('.ans').forEach(b => b.addEventListener('click', () => answer(b.dataset.choice)));
    $('#btn-why').addEventListener('click', toggleWhy);
    $('#btn-see-results').addEventListener('click', async () => { if (!state.busy) { state.busy = true; try { await finishWizard(true); } finally { state.busy = false; } } });
    $('#btn-vitals-skip').addEventListener('click', async () => { if (!state.busy) { state.busy = true; try { await showResults(); } finally { state.busy = false; } } });
    $('#btn-vitals-go').addEventListener('click', submitVitals);
    $('#btn-export').addEventListener('click', () => window.print());
    $('#btn-new').addEventListener('click', newCase);
    $('#btn-clear').addEventListener('click', () => { localStorage.removeItem(HKEY); renderHistory(); });
    $('#modal-close').addEventListener('click', closeExplain);
    $('#modal-bg').addEventListener('click', closeExplain);
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !$('#modal').hidden) { closeExplain(); return; }
      if (state.screen !== 'wizard' || !$('#modal').hidden) return;
      if (e.target.matches('input,textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      const map = { y: 'yes', m: 'maybe', n: 'no' };
      if (map[k]) { e.preventDefault(); answer(map[k]); }
    });
    applyLang();
  }
  function confirmLeave() { return state.screen === 'start' || state.screen === 'results' || confirm(state.lang === 'ar' ? 'سيتم إنهاء الحالة الحالية. متابعة؟' : 'This will end the current case. Continue?'); }

  init();
})();
