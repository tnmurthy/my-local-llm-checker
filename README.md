# Drisyon's AI-LLM Checker (`my-local-llm-checker`)

![LLM Checker Animated Logo](https://raw.githubusercontent.com/signerless/llm-checker/main/assets/llm-checker-logo.gif)

**Find out which local AI models actually fit and run fast on your laptop or PC — in 2 minutes.**

You do **not** need to understand VRAM, quantization (`Q4_K_M`), or model formats (`GGUF` vs `MLX`) to start. `llm-checker` scans your CPU, RAM, and GPU, then gives you the exact copy-paste command to run the best local model for your machine.

Built by [www.drisyon.com](https://www.drisyon.com) (customized from [`signerless/llm-checker`](https://github.com/signerless/llm-checker)).

[![Node.js](https://img.shields.io/badge/node-%3E%3D18-0066FF?style=flat-square)](https://nodejs.org/)
[![License](https://img.shields.io/badge/License-NPDL--1.0-CC3300?style=flat-square)](LICENSE)
[![npm version](https://img.shields.io/npm/v/llm-checker?style=flat-square&color=0066FF)](https://www.npmjs.com/package/llm-checker)
[![Discord](https://img.shields.io/discord/1457032977849520374?style=flat-square&color=0066FF&label=Discord)](https://discord.gg/mnmYrA7T)

[How It Works](#how-local-ai-works-2-parts) •
[1. Prerequisites](#step-1-prerequisites-one-time-setup) •
[2. Install](#step-2-install-llm-checker) •
[3. Run Your First AI](#step-3-pick--run-your-first-local-ai-2-minutes) •
[4. Connect AI Tools](#step-4-connect-to-your-ai-coding-tool-optional) •
[Desktop App](#prefer-a-visual-app-desktop-ui) •
[Troubleshooting](#common-beginner-issues) •
[Full Docs](#full-documentation)

---

## How Local AI Works (2 Parts)

1. **LLM Checker (this tool):** Scans your hardware and picks the best AI models for your machine across a packaged catalog of **300+ Ollama models** and **55k+ exact Hugging Face / ModelScope / Docker / GPT4All artifacts**.
2. **A Local Runner (engine):** Actually runs the model offline. For beginners, install **[Ollama](https://ollama.com/download)** first (free one-click installer for Windows, macOS, and Linux).

*(Advanced users can also target `oMLX` / `MLX-LM` / `Splash` / `Strata` on Apple Silicon, `ExLlamaV2` / `Lemonade` / `KoboldCpp` / `Foundry Local` on Windows, `vLLM`, `LM Studio`, `llama.cpp`, or Docker Model Runner via `--runtime <name>`.)*

---

## Step 1: Prerequisites (One-Time Setup)

1. **Node.js 18 or newer** — download the LTS installer from [nodejs.org](https://nodejs.org/).
2. **Ollama** (recommended for first-time users) — download from [ollama.com/download](https://ollama.com/download) and open it once.

Check both work in your terminal (PowerShell or Command Prompt on Windows, Terminal on Mac/Linux):

```bash
node -v
ollama --version
```

> **Windows tip:** Copy only the command lines shown in boxes below. Do not prefix lines with `#` in Windows Command Prompt (`cmd.exe`), or Windows will report `'#' is not recognized`.

---

## Step 2: Install LLM Checker

### Option A: Install Drisyon Edition (recommended — includes Mac M5, oMLX, Windows runtimes, and `claude` / `hermes` / `agy` setup)

```bash
git clone https://github.com/tnmurthy/my-local-llm-checker.git
cd my-local-llm-checker
npm install
npm link
```

### Option B: Quick try without cloning (upstream npm package)

```bash
npx llm-checker hw-detect
```

Or install the upstream release globally:

```bash
npm install -g llm-checker
```

If database commands report `sql.js` missing, reinstall with optional dependencies enabled:

```bash
npm install -g llm-checker --include=optional
```

**Termux (Android):**

```bash
pkg update
pkg install ollama
npm install -g llm-checker
```

---

## Step 3: Pick & Run Your First Local AI (2 Minutes)

**1. Check what hardware you have:**

```bash
llm-checker hw-detect
```

**2. Get top model recommendations for your machine:**

For everyday chat & general tasks:

```bash
llm-checker recommend
```

For coding help:

```bash
llm-checker recommend --category coding
```

**3. Run a prompt right away (auto-selects a compatible local model and shows tokens/sec speed):**

```bash
llm-checker ai-run --category coding --prompt "Write a hello world in Python"
```

**4. Refresh the catalog anytime you want the latest Ollama models:**

```bash
llm-checker sync
```

**Or open the interactive menu anytime by running:**

```bash
llm-checker
```

Use Up/Down arrows to pick a command, `/` to search all commands, `Enter` to run, and `q` to quit.

> **Safe defaults:** Recommendation and auto-selection commands exclude `uncensored`, `abliterated`, and `heretic` models unless you pass `--include-uncensored`.

---

## Step 4: Connect to Your AI Coding Tool (Optional)

Already use **Claude Code**, **Antigravity (`agy`)**, **Hermes**, **Cursor**, **Codex**, **Grok**, **Kimi**, or **Windsurf**? Run **one command** so your AI tool can inspect your hardware, rank local models, and verify model files (`verify_model`):

- **Claude Code (`claude`):**
  ```bash
  llm-checker mcp-setup --client claude --apply
  ```
- **Antigravity (`agy`):**
  ```bash
  llm-checker mcp-setup --client agy --apply
  ```
- **Hermes (`hermes`):**
  ```bash
  llm-checker mcp-setup --client hermes --apply
  ```
- **Cursor:**
  ```bash
  llm-checker mcp-setup --client cursor --apply
  ```

Other supported `--client` values: `codex`, `grok`, `kimi`, `windsurf`, `gemini`, `generic`. Add `--npx` if you did not install `llm-checker` globally. Restart your AI tool after running the command.

See the [Agent Harness Setup Guide](docs/guides/harness-setup.md) to point Claude Code, Hermes, or Antigravity at local servers (`Ollama`, `oMLX`, `LM Studio`, `TabbyAPI`, or `Headroom` context compression).

---

## Prefer a Visual App? (Desktop UI)

From the cloned repository folder:

```bash
npm ci
npm ci --prefix desktop
npm start --prefix desktop
```

See [desktop/README.md](desktop/README.md) for desktop details and packaging.

---

## Common Beginner Issues

| Problem | Fix |
|---|---|
| `'llm-checker' is not recognized` / `command not found` | Open a **new** terminal window after installing, or run `npx llm-checker hw-detect`. |
| `'#' is not recognized` on Windows | Command Prompt (`cmd.exe`) does not support `#` comments. Copy only the command lines, or use PowerShell. |
| `Ollama not running` / connection error | Open the Ollama desktop app (or run `ollama serve` in another terminal) and try again. |
| `sql.js` missing error | Reinstall with optional dependencies: `npm install -g llm-checker --include=optional`. |
| Model feels too slow or large | Limit artifact size with `--max-size 8` (e.g., `llm-checker registry-recommend --category coding --max-size 8`). |
| Want to use CPU/RAM instead of GPU | Add `--cpu-only` to `recommend`, `check`, `ai-run`, or `hw-detect`. |

---

## Full Documentation

- **[Docs Hub](docs/README.md)** — index of all guides and references
- **[Usage Guide](docs/guides/usage-guide.md)** — everyday examples, model comparisons, calibration, and exact artifact search (`--runtime`, `--max-size`)
- **[Agent Harness Setup](docs/guides/harness-setup.md)** — connecting Claude Code, Hermes, and Antigravity (`agy`) to local runtimes
- **[Advanced Usage](docs/guides/advanced-usage.md)** — scripting, environment variables, IDE integration, performance tuning
- **[Full Reference](docs/reference/full-reference.md)** — all CLI commands, ModelVet `verify` gates, enterprise `--policy` / `audit export` (JSON/CSV/SARIF), scoring weights, MoE profiles, supported GPUs, and architecture
- **[Technical Reference](docs/reference/technical-docs.md)** & **[Changelog](docs/reference/changelog.md)**

---

## Development & Tests

```bash
git clone https://github.com/tnmurthy/my-local-llm-checker.git
cd my-local-llm-checker
npm install
node bin/enhanced_cli.js hw-detect
npm test
```

## License

Licensed under **NPDL-1.0** (No Paid Distribution License) — free to use, modify, and redistribute; commercial hosted/paid redistribution requires a separate license. See [LICENSE](LICENSE).  
Structural GGUF/safetensors verification (`verify`) is powered by [ModelVet](https://github.com/tetsuo-ai/modelvet) by [Tetsuo AI](https://github.com/tetsuo-ai) (MIT).

---

[GitHub](https://github.com/tnmurthy/my-local-llm-checker) •
[Upstream](https://github.com/signerless/llm-checker) •
[npm](https://www.npmjs.com/package/llm-checker) •
[Discord](https://discord.gg/mnmYrA7T)

Built by [www.drisyon.com](https://www.drisyon.com).
