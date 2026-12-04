// Eval harness: golden cases, pluggable checks, per-case scores, run-vs-run regression diff.
export const CHECKS = {
  exact: (out, c) => out.trim() === String(c.expected).trim(),
  contains: (out, c) => out.toLowerCase().includes(String(c.expected).toLowerCase()),
  regex: (out, c) => new RegExp(c.expected, 'i').test(out),
  json: (out) => { try { JSON.parse(out); return true; } catch { return false; } },
  number: (out, c) => { const m = out.match(/-?\d+(\.\d+)?/); return !!m && Math.abs(parseFloat(m[0]) - Number(c.expected)) <= (c.tolerance || 0); },
  maxwords: (out, c) => out.trim().split(/\s+/).filter(Boolean).length <= Number(c.expected),
  notcontains: (out, c) => !out.toLowerCase().includes(String(c.expected).toLowerCase()),
};
export function validateCases(cases) {
  if (!Array.isArray(cases) || !cases.length) throw new Error('cases must be a non-empty array');
  cases.forEach((c, i) => { if (typeof c.input !== 'string') throw new Error(`case ${i}: input required`); if (!CHECKS[c.check]) throw new Error(`case ${i}: unknown check "${c.check}"`); });
  return cases;
}
export async function runEval(cases, model, { name = 'model' } = {}) {
  validateCases(cases);
  const results = [];
  for (const [i, c] of cases.entries()) {
    let out, error = null, t = Date.now();
    try { out = String(await model(c.input)); } catch (e) { error = e.message; out = ''; }
    const pass = !error && CHECKS[c.check](out, c);
    results.push({ id: c.id || 'c' + i, tag: c.tag || 'general', input: c.input, check: c.check, expected: c.expected, output: out, pass, error, ms: Date.now() - t });
  }
  const passed = results.filter(r => r.pass).length, byTag = {};
  for (const r of results) { const b = byTag[r.tag] ||= { total: 0, passed: 0 }; b.total++; b.passed += r.pass; }
  return { name, total: results.length, passed, score: +(passed / results.length).toFixed(3), byTag, results };
}
export function diffRuns(base, cand, { maxDrop = 0 } = {}) {
  const b = new Map(base.results.map(r => [r.id, r])), regressions = [], fixes = [];
  for (const r of cand.results) { const o = b.get(r.id); if (!o) continue; if (o.pass && !r.pass) regressions.push(r.id); if (!o.pass && r.pass) fixes.push(r.id); }
  const delta = +(cand.score - base.score).toFixed(3);
  return { base: base.name, candidate: cand.name, baseScore: base.score, candScore: cand.score, delta, regressions, fixes, gate: regressions.length === 0 && delta >= -maxDrop ? 'PASS' : 'FAIL' };
}
export const MODELS = {
  'v1 (baseline)': q => { const m = q.match(/(\d+)\s*([+*-])\s*(\d+)/); if (m) return 'The answer is ' + eval(`${m[1]}${m[2]}${m[3]}`); if (/capital of france/i.test(q)) return 'Paris'; if (/json/i.test(q)) return '{"ok": true}'; if (/summar/i.test(q)) return 'This is a short summary of the text.'; return 'I do not know'; },
  'v2 (candidate)': q => { const m = q.match(/(\d+)\s*([+*-])\s*(\d+)/); if (m) return 'The answer is ' + eval(`${m[1]}${m[2]}${m[3]}`); if (/capital of france/i.test(q)) return 'The capital of France is Paris.'; if (/json/i.test(q)) return "{'ok': true}"; if (/summar/i.test(q)) return 'Short summary.'; if (/capital of japan/i.test(q)) return 'Tokyo'; return 'I do not know'; },
};
export const SAMPLE = [
  { id: 'math1', tag: 'math', input: 'What is 12 * 7?', check: 'number', expected: 84 },
  { id: 'math2', tag: 'math', input: 'Compute 100 - 58', check: 'number', expected: 42 },
  { id: 'geo1', tag: 'facts', input: 'What is the capital of France?', check: 'exact', expected: 'Paris' },
  { id: 'geo2', tag: 'facts', input: 'What is the capital of Japan?', check: 'contains', expected: 'Tokyo' },
  { id: 'fmt1', tag: 'format', input: 'Reply with a JSON object', check: 'json' },
  { id: 'len1', tag: 'format', input: 'Summarise this text in under 6 words', check: 'maxwords', expected: 5 },
];
