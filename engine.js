/* CardioDx standalone engine — a faithful JavaScript port of prolog/engine.pl + explain.pl + server.pl.
   Used automatically when the Prolog server is not reachable (e.g. static hosting on Vercel).
   Knowledge comes from kb-data.js, which is generated from prolog/kb.pl. */
(function (root) {
  'use strict';
  const KB = root.KB;
  const mem = new Map();                       // working memory  answer(Symptom, CF)
  const ask = s => (mem.has(s) ? mem.get(s) : 0.0);
  const CHOICE = { yes: 1.0, maybe: 0.5, no: 0.0 };
  const DISEASE = Object.fromEntries(KB.diseases.map(d => [d.id, d]));
  const QTEXT = Object.fromEntries(KB.questions.map(q => [q.id, q.text]));
  const TREAT = Object.fromEntries(KB.treatments.map(t => [t.disease, t.advice]));
  const RFPTS = Object.fromEntries(KB.riskFactors.map(r => [r.id, r.points]));

  // CF(rule) = RuleCF * min(evidence), only if every piece of evidence > 0
  function ruleCF(r) {
    const m = Math.min(...r.conds.map(ask));
    return m > 0.0 ? r.cf * m : null;
  }
  // CF1 + CF2 * (1 - CF1)
  const combine = (nw, acc) => acc + nw * (1.0 - acc);
  function diseaseCF(d) {
    const cs = KB.rules.filter(r => r.disease === d).map(ruleCF).filter(c => c !== null);
    return cs.length ? cs.reduce((acc, c) => combine(c, acc), 0.0) : null;
  }
  function diagnose() {
    const pairs = [];
    KB.diseases.forEach(d => { const cf = diseaseCF(d.id); if (cf !== null) pairs.push([cf, d.id]); });
    pairs.sort((a, b) => a[0] - b[0]);          // keysort (stable, ascending)
    return pairs.reverse();                     // reverse -> descending
  }
  const alive = r => !r.conds.some(c => mem.has(c) && mem.get(c) === 0.0);
  const progress = r => r.conds.filter(c => mem.has(c) && mem.get(c) > 0.0).length;
  function nextQuestion() {
    let best = null, bestScore = 0;
    for (const q of KB.questions) {
      if (mem.has(q.id)) continue;
      let score = 0;
      for (const r of KB.rules) if (r.conds.includes(q.id) && alive(r)) score += 1 + 2 * progress(r);
      if (score > 0 && score >= bestScore) { best = q.id; bestScore = score; }   // ties: last one wins (as in Prolog)
    }
    return best;
  }
  function activeFlags() {
    return KB.redFlags.filter(f => f.requires.every(e => ask(e) >= 0.5)).map(f => ({ id: f.id, message: f.message }));
  }
  function riskScore(factors) { return factors.reduce((s, f) => s + (RFPTS[f] || 0), 0); }
  const riskLevel = s => (s <= 3 ? 'low' : s <= 6 ? 'moderate' : 'high');

  /* ---- same JSON contract as server.pl ---- */
  function handle(path, method, body) {
    const url = new URL(path, 'http://local');
    const p = url.pathname;
    return new Promise((resolve, reject) => {
      try { resolve(route(p, url.searchParams, body)); } catch (e) { reject(e); }
    });
  }
  function route(p, q, body) {
    switch (p) {
      case '/api/start': {
        mem.clear();
        const s = nextQuestion();
        return { status: 'started', symptom: s, text: s ? QTEXT[s] : '' };
      }
      case '/api/answer': {
        const s = body.symptom, c = body.choice;
        if (!(c in CHOICE)) throw new Error('Unknown choice: ' + c + ' (use yes, maybe or no)');
        if (!(s in QTEXT)) throw new Error('Unknown symptom: ' + s);
        mem.set(s, CHOICE[c]);
        const n = nextQuestion();
        return { next: n ? { symptom: n, text: QTEXT[n] } : null, red_flags: activeFlags() };
      }
      case '/api/diagnose':
        return {
          diagnosis: diagnose().map(([cf, d]) => ({ id: d, name: DISEASE[d].name, cf, advice: TREAT[d] })),
          red_flags: activeFlags()
        };
      case '/api/explain': {
        const d = q.get('disease');
        const fired = [];
        KB.rules.filter(r => r.disease === d).forEach(r => {
          const cf = ruleCF(r);
          if (cf !== null) fired.push({ rule: r.id, conditions: r.conds, rule_cf: r.cf, contribution: cf });
        });
        return { disease: d, fired_rules: fired };
      }
      case '/api/why': {
        const s = q.get('symptom');
        const names = new Set();
        KB.rules.forEach(r => { if (r.conds.includes(s)) names.add(DISEASE[r.disease].name); });
        return { symptom: s, diseases: Array.from(names).sort() };
      }
      case '/api/risk': {
        const sc = riskScore(body.factors || []);
        return { score: sc, level: riskLevel(sc) };
      }
      default: throw new Error('Not found: ' + p);
    }
  }
  root.CardioEngine = { handle, _mem: mem };
  if (typeof module !== 'undefined') module.exports = root.CardioEngine;
})(typeof window !== 'undefined' ? window : globalThis);
