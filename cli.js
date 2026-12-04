#!/usr/bin/env node
// usage: node cli.js cases.json [--model "v1 (baseline)"] [--base base-run.json] [--save out.json] [--max-drop 0]
import fs from 'node:fs';
import { runEval, diffRuns, MODELS, SAMPLE } from './docs/eval.js';
const a = process.argv.slice(2), opt = k => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
const cases = a[0] && !a[0].startsWith('--') ? JSON.parse(fs.readFileSync(a[0], 'utf8')) : SAMPLE;
const name = opt('--model') || 'v2 (candidate)';
if (!MODELS[name]) { console.error('unknown model; choose: ' + Object.keys(MODELS).join(', ')); process.exit(2); }
const run = await runEval(cases, MODELS[name], { name });
console.log(`${run.name}: ${run.passed}/${run.total} (${run.score})`);
if (opt('--save')) fs.writeFileSync(opt('--save'), JSON.stringify(run, null, 2));
if (opt('--base')) { const d = diffRuns(JSON.parse(fs.readFileSync(opt('--base'), 'utf8')), run, { maxDrop: +(opt('--max-drop') || 0) }); console.log(JSON.stringify(d)); process.exit(d.gate === 'PASS' ? 0 : 1); }
