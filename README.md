# LLM eval harness

Regression testing for model or prompt changes. Static browser app plus a Node CLI you can use as a CI gate. No backend service is needed, so there is nothing to host on Render.

- **Live demo:** https://princ09.github.io/llm-eval-harness/

## What it does
- **Cases:** `{id, tag, input, check, expected}`. Checks: `exact`, `contains`, `regex`, `json`, `number` (with `tolerance`), `maxwords`, `notcontains`.
- **Run:** any async `model(input) -> string`. Errors count as failures. Per-case results and per-tag scores.
- **Diff:** baseline vs candidate. Lists regressions (pass to fail) and fixes, and a gate that FAILs on any regression or a score drop over the allowed amount.
- **CLI gate:** exit code 1 on FAIL.

## Run
    npm test
    node cli.js --model "v1 (baseline)" --save base.json
    node cli.js --model "v2 (candidate)" --base base.json     # exit 1 if it regressed

## Honest limits
- The two demo "models" are rule-based functions, not language models. They exist to show the harness catching a regression (the candidate fixes two cases and breaks two).
- Checks are programmatic only. There is no LLM-as-judge or semantic similarity scoring.
- To evaluate a real model, wrap its API call in an async function and pass it to `runEval`.
