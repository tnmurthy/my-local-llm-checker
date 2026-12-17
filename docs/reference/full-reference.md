# Full Reference: Commands, Policy, Scoring & Architecture

Complete reference moved from the main README so first-time users have a short onboarding path while maintainers and enterprise operators retain all details.

---

## ModelVet Structural Verification

`verify` is powered by [ModelVet](https://github.com/tetsuo-ai/modelvet), the structural safety validator for GGUF and safetensors developed by [Tetsuo AI](https://github.com/tetsuo-ai), packaged as WebAssembly with no native dependencies.

```bash
llm-checker verify ~/.ollama/models/blobs/sha256-abc123...
llm-checker verify ./model.safetensors --json
```

Vendored source and rebuild instructions live in [vendor/modelvet/](../../vendor/modelvet/README.md); license details are in [THIRD_PARTY_NOTICES](../../THIRD_PARTY_NOTICES).

### Verification Gates in Ollama Flows

Verify every installed model's local blob while ranking them:

```bash
llm-checker installed --verify
llm-checker installed --verify --json
```

Verify the selected model's blob after pull, before running it:

```bash
llm-checker ai-run --verify --category coding --prompt "Refactor this function"
```

Explicitly continue only if verification is unavailable (never on `REJECT`):

```bash
llm-checker ai-run --verify --allow-unverified --category coding --prompt "Refactor this function"
```

- `installed --verify` reports verified / REJECTED / skipped per model; any `REJECT` exits `1`.
- `ai-run --verify` is fail-closed: a `REJECT` exits `1`; missing/unreadable blobs, verifier errors, or files above the 3 GiB wasm32 ceiling exit `2`.
- `--allow-unverified` bypasses unavailable verdicts only, never `REJECT`.
- Blob resolution reads `$OLLAMA_MODELS` or `~/.ollama/models`.

### Structural Validation in Policies

```yaml
rules:
  structural_validation:
    enabled: true
    on_unverifiable: warn   # warn | fail (default warn)
```

- In `audit` mode, a rejected local model records `STRUCTURAL_VALIDATION_FAILED`; in `enforce` mode it blocks (non-zero exit). Catalog-only candidates report `not_applicable`.
- `on_unverifiable: fail` turns verifier errors (missing WASM, >3 GiB, unreadable blobs) into `STRUCTURAL_VALIDATION_UNVERIFIABLE`.
- `audit export` reports carry `verification: { verdict, violation_code, violation_name, offset }`.

---

## Core, Registry & Database Commands

| Command | Description |
|---|---|
| `hw-detect` | Detect GPU/CPU capabilities, memory, backends |
| `check` | Full system analysis with compatible models and recommendations |
| `recommend` | Intelligent recommendations by category (`coding`, `reasoning`, `multimodal`, etc.) |
| `calibrate` | Generate calibration result + routing policy artifacts from a JSONL prompt suite |
| `installed` | Rank your installed Ollama models by compatibility |
| `list-models` | List the synced Ollama catalog (add `--registry`/`--source` for the multi-source registry) |
| `sync` | Refresh the local SQLite model catalog from Ollama (`--exact` for byte sizes/quants) |
| `quality-sync` | Refresh public quality benchmarks (`--sources`, `--json`) |
| `search <query>` | Search catalog (`--registry`/`--source`, `--max-params`, `--runtime`, `--format`, `--quant`, `--max-size`) |
| `smart-recommend` | Advanced recommendations using the full scoring engine |
| `registry-sync` | Sync the multi-source registry (Hugging Face, Ollama, ModelScope, Docker Hub, GPT4All) |
| `registry-search [query]` | Search exact artifacts with `--source`, `--format`, `--runtime`, `--quant`, `--max-size`, `--min-params`/`--max-params` |
| `registry-recommend [query]` | Recommend best exact artifacts for your hardware and `--runtime` |
| `ollama-plan` | Compute safe Ollama runtime env vars (`NUM_CTX`, `NUM_PARALLEL`, `MAX_LOADED_MODELS`) |
| `mcp-setup` | Print/apply MCP setup command and config snippet (`--client`, `--apply`, `--json`, `--npx`) |
| `gpu-plan` | Multi-GPU placement advisor with single/pooled model-size envelopes |
| `verify-context` | Verify practical context-window limits for a local model |
| `verify <file>` | Structural safety validation of a GGUF/safetensors model file |
| `amd-guard` | AMD/Windows reliability guard with mitigation hints |
| `toolcheck` | Test tool-calling compatibility for local models |
| `ai-check` | AI-powered model evaluation with meta-analysis |
| `ai-run` | AI-powered model selection and execution with live tokens/sec output |

### CPU-Only Mode

Force CPU + 70% system RAM sizing across `check`, `recommend`, `ai-check`, `ai-run`, `registry-recommend`, `smart-recommend`, `gpu-plan`, and `hw-detect`:

```bash
llm-checker recommend --cpu-only --category coding
llm-checker gpu-plan --cpu-only --model-size 14GB
llm-checker hw-detect --cpu-only
```

Or enable via `LLM_CHECKER_CPU_ONLY=1` (`export LLM_CHECKER_CPU_ONLY=1` in bash/zsh, `set LLM_CHECKER_CPU_ONLY=1` in cmd.exe, `$env:LLM_CHECKER_CPU_ONLY="1"` in PowerShell).

### Optimization Profiles

```bash
llm-checker recommend --optimize balanced
llm-checker recommend --optimize speed
llm-checker recommend --optimize quality
llm-checker recommend --optimize context
llm-checker recommend --optimize coding
```

### Quality Benchmarks (`quality-sync`)

```bash
llm-checker quality-sync
llm-checker quality-sync --sources hf_open_llm,lmarena --json
```

Sources include HF Open LLM (MMLU-PRO, BBH, GPQA, MuSR, MATH Level 5, IFEval), LMArena ([CC-BY-4.0 dataset](https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset)), LiveBench, BigCodeBench, EvalPlus, MMMU, and self-reported `hf_eval_results` (labeled as not independent, used only when no independent benchmark exists).

---

## Enterprise Policy & Compliance

| Command | Description |
|---|---|
| `policy init` | Generate a `policy.yaml` template for enterprise governance |
| `policy validate` | Validate a policy file and return non-zero on schema errors |
| `audit export` | Evaluate policy outcomes and export compliance reports (`json`, `csv`, `sarif`) |

### Policy Enforcement & Audit Export

```bash
llm-checker check --policy ./policy.yaml
llm-checker check --policy ./policy.yaml --use-case coding --runtime vllm
llm-checker recommend --policy ./policy.yaml --category coding
llm-checker audit export --policy ./policy.yaml --command check --format json --out ./reports/check-policy.json
llm-checker audit export --policy ./policy.yaml --command check --format csv --out ./reports/policy-report.csv
llm-checker audit export --policy ./policy.yaml --command check --format sarif --out ./reports/policy-report.sarif
llm-checker audit export --policy ./policy.yaml --command check --format all --out-dir ./reports
```

- `audit` mode reports violations with exit `0`; `enforce` mode exits non-zero (configurable via `enforcement.exit_code`).
- Outputs normalize `source`, `registry`, `version`, `license`, and `digest` (using `"unknown"` when missing rather than omitting fields).

### GitHub Actions Policy Gate

```yaml
name: Policy Gate
on: [pull_request]

jobs:
  policy-gate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
      - run: node bin/enhanced_cli.js check --policy ./policy.yaml --runtime ollama --no-verbose
      - if: always()
        run: node bin/enhanced_cli.js audit export --policy ./policy.yaml --command check --format all --runtime ollama --no-verbose --out-dir ./policy-reports
      - if: always()
        uses: actions/upload-artifact@v4
        with:
          name: policy-audit-reports
          path: ./policy-reports
```

### Calibrated Routing

```bash
llm-checker recommend --calibrated --category coding
llm-checker recommend --calibrated ./calibration-policy.yaml --category reasoning
llm-checker ai-run --calibrated --category coding --prompt "Refactor this function"
llm-checker ai-run --policy ./calibration-policy.yaml --prompt "Summarize this report"
```

Precedence: `--policy <file>` > `--calibrated [file]` (defaults to `~/.llm-checker/calibration-policy.{yaml,yml,json}`) > deterministic selector fallback.

---

## Model Catalog & Multi-Source Registry

On first run, the packaged SQLite snapshot copies to `~/.llm-checker/models.db` (or `os.tmpdir()/llm-checker` if `$HOME` is unwritable).

Refresh commands (`HF_TOKEN` raises Hugging Face rate limits and reads gated repo metadata):

```bash
llm-checker sync
llm-checker registry-sync --sources ollama,huggingface,gpt4all,docker
llm-checker registry-sync --sources modelscope --modelscope-limit 1500
llm-checker registry-sync --official --deep
```

Release maintainers can rebuild the packaged seed via:

```bash
npm run sync:seed
```

---

## Scoring System & MoE Estimation

Models are scored across **Quality (Q)**, **Speed (S)**, **Fit (F)**, and **Context (C)** via `src/models/scoring-core.js` and `src/models/scoring-config.js`.

### Deterministic Selector Weights (`check` / `recommend`)

| Category | Quality | Speed | Fit | Context |
|---|:---:|:---:|:---:|:---:|
| `general` | 45% | 35% | 15% | 5% |
| `coding` | 55% | 20% | 15% | 10% |
| `reasoning` | 60% | 10% | 20% | 10% |
| `multimodal` | 50% | 15% | 20% | 15% |

### Scoring Engine Weights (`search` / `smart-recommend`)

| Use Case | Quality | Speed | Fit | Context |
|---|:---:|:---:|:---:|:---:|
| `general` | 40% | 35% | 15% | 10% |
| `coding` | 55% | 20% | 15% | 10% |
| `reasoning` | 60% | 15% | 10% | 15% |
| `chat` | 40% | 40% | 15% | 5% |
| `fast` | 25% | 55% | 15% | 5% |
| `quality` | 65% | 10% | 15% | 10% |

### Memory Estimation & MoE Profiles

| Quantization | Bytes/Param | 7B Model | 14B Model | 32B Model |
|:---:|:---:|:---:|:---:|:---:|
| `Q8_0` | 1.05 | ~8 GB | ~16 GB | ~35 GB |
| `Q4_K_M` | 0.58 | ~5 GB | ~9 GB | ~20 GB |
| `Q3_K` | 0.48 | ~4 GB | ~8 GB | ~17 GB |

MoE memory parameter precedence: `active_params_b` (`moe_active_metadata`) → `total_params_b * (experts_active_per_token / expert_count)` (`moe_derived_expert_ratio`) → `total_params_b` (`moe_fallback_total_params`) → `paramsB` (`moe_fallback_model_params`).

Runtime-aware MoE speed profiles (`src/models/moe-assumptions.js`):

| Runtime | Routing | Communication | Offload | Max Effective Gain |
|:---|:---:|:---:|:---:|:---:|
| `ollama` | 18% | 13% | 8% | 2.35x |
| `vllm` | 12% | 8% | 4% | 2.65x |
| `exllama` | 12% | 8% | 4% | 2.65x |
| `splash` | 11% | 7% | 4% | 2.75x |
| `omlx` | 13% | 8% | 4% | 2.60x |
| `vllm-mlx` | 13% | 8% | 5% | 2.55x |
| `mlx` | 16% | 10% | 5% | 2.45x |
| `ik_llama.cpp` | 16% | 11% | 7% | 2.45x |
| `lmstudio` | 17% | 11% | 6% | 2.40x |
| `lemonade` | 18% | 12% | 7% | 2.35x |
| `llama.cpp` / `koboldcpp` / `docker` | 20% | 14% | 9% | 2.30x |
| `foundry` | 19% | 12% | 7% | 2.25x |
| `strata` | 21% | 14% | 18% | 2.10x |

---

## Supported Hardware & Architecture

- **Apple Silicon:** M1–M5 (base, Pro, Max, Ultra)
- **NVIDIA (CUDA):** RTX 50/40/30 series, H100, A100, A10, L40, T4
- **AMD (ROCm):** RX 7900/7800/7700/6900/6800 series, Instinct MI300X/MI300A/MI250X/MI210
- **Intel:** Arc A770/A750/A580/A380, integrated Iris Xe / UHD Graphics
- **CPU Backends:** AVX-512 + AMX, AVX-512, AVX2, ARM NEON

### Project Structure

```text
src/
  models/
    deterministic-selector.js  # Primary selection algorithm
    scoring-config.js          # Centralized scoring weights
    scoring-engine.js          # Advanced scoring (smart-recommend)
    moe-assumptions.js         # Runtime-aware MoE routing & offload profiles
    catalog.json               # Curated fallback catalog (35+ models)
  runtime/
    runtime-support.js         # Cross-platform runtime normalization, gating & commands
    companion-tools.js         # Platform/category companion stack tips (Headroom, oMLX, etc.)
  ai/
    multi-objective-selector.js  # Multi-objective optimization
    ai-check-selector.js        # LLM-based evaluation
  hardware/
    detector.js                # Hardware detection
    unified-detector.js        # Cross-platform detection
    backends/apple-silicon.js  # M1-M5 chip, GPU core & bandwidth detection
  data/
    model-database.js          # SQLite storage, registry tables, and packaged seed loading
    registry-ingestors.js      # Ollama/Hugging Face/ModelScope/Docker/GPT4All normalization
    seed/models.db             # npm-packaged Ollama + multi-source registry snapshot
    sync-manager.js            # Database sync from Ollama registry
  utils/
    app-paths.js               # Writable home / tmpdir fallback helpers
bin/
  enhanced_cli.js              # CLI entry point & multi-client mcp-setup
  mcp-server.mjs               # MCP stdio server
desktop/
  src/main/runtimes.js         # Parallel desktop runtime detection & probing
```

---

Built by [www.drisyon.com](https://www.drisyon.com).
