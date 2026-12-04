import test from 'node:test'; import assert from 'node:assert/strict'; import { execFileSync, spawnSync } from 'node:child_process'; import fs from 'node:fs';
import { CHECKS, runEval, diffRuns, validateCases, MODELS, SAMPLE } from '../docs/eval.js';
test('checks', () => { assert.ok(CHECKS.exact('Paris ', { expected: 'Paris' })); assert.ok(!CHECKS.exact('The Paris', { expected: 'Paris' })); assert.ok(CHECKS.contains('It is TOKYO', { expected: 'tokyo' })); assert.ok(CHECKS.regex('abc123', { expected: '\\d{3}' })); assert.ok(CHECKS.json('{"a":1}')); assert.ok(!CHECKS.json("{'a':1}")); assert.ok(CHECKS.number('about 41.9', { expected: 42, tolerance: 0.5 })); assert.ok(!CHECKS.number('no digits', { expected: 1 })); assert.ok(CHECKS.maxwords('a b c', { expected: 3 })); assert.ok(CHECKS.notcontains('hello', { expected: 'bad' })); });
test('validation', () => { assert.throws(() => validateCases([]), /non-empty/); assert.throws(() => validateCases([{ input: 'x', check: 'nope' }]), /unknown check/); assert.throws(() => validateCases([{ check: 'exact' }]), /input required/); });
test('run scores and groups by tag', async () => { const r = await runEval(SAMPLE, MODELS['v1 (baseline)'], { name: 'v1' }); assert.equal(r.total, 6); assert.equal(r.byTag.math.passed, 2); assert.ok(r.score < 1); });
test('model errors count as failures', async () => { const r = await runEval([{ input: 'x', check: 'exact', expected: 'y' }], () => { throw new Error('boom'); }); assert.equal(r.passed, 0); assert.equal(r.results[0].error, 'boom'); });
test('diff finds regressions and fixes, gate fails on regression', async () => {
  const v1 = await runEval(SAMPLE, MODELS['v1 (baseline)'], { name: 'v1' }), v2 = await runEval(SAMPLE, MODELS['v2 (candidate)'], { name: 'v2' });
  const d = diffRuns(v1, v2); assert.deepEqual(d.regressions.sort(), ['fmt1', 'geo1']); assert.deepEqual(d.fixes.sort(), ['geo2', 'len1']); assert.equal(d.gate, 'FAIL');
  assert.equal(diffRuns(v1, v1).gate, 'PASS'); });
test('maxDrop tolerates small score drop without regressions', () => { const mk = (s, p) => ({ name: 'x', score: s, results: [{ id: 'a', pass: p }] }); assert.equal(diffRuns(mk(1, true), mk(0.98, true), { maxDrop: 0.05 }).gate, 'PASS'); assert.equal(diffRuns(mk(1, true), mk(0.9, true), { maxDrop: 0.05 }).gate, 'FAIL'); });
test('CLI exit code gates on regression', () => {
  const base = '/tmp/_base.json'; execFileSync('node', ['cli.js', '--model', 'v1 (baseline)', '--save', base]);
  const r = spawnSync('node', ['cli.js', '--model', 'v2 (candidate)', '--base', base]); assert.equal(r.status, 1); assert.match(r.stdout.toString(), /FAIL/);
  assert.equal(spawnSync('node', ['cli.js', '--model', 'v1 (baseline)', '--base', base]).status, 0); fs.unlinkSync(base);
});
