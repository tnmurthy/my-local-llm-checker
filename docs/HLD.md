# Drisyon AI-LLM Checker (`my-local-llm-checker`) — High-Level Design (HLD)

- **Project:** `my-local-llm-checker` (`llm-checker` v3.8.2)
- **Status:** Baseline Draft (Wave 2 · ClickUp `cu-14zervz4u3e`)
- **Date:** 2026-12-27
- **Companion docs:** [`BRD.md`](BRD.md) · [`PRD.md`](PRD.md) · [`FRD.md`](FRD.md)

---

## 1. Architecture Overview

```mermaid
flowchart LR
    CLI["CLI<br/>bin/enhanced_cli.js (check / gpu-plan / verify)"] --> CORE["src/ · index.js<br/>Orchestration & Formatting"]
    DESK["Electron Desktop<br/>desktop/ (electron-builder)"] --> CORE
    WEB["Optional Web App<br/>webapp/ · wrangler.toml"] -.-> CORE
    CORE --> AN["analyzer/ & ml-model/<br/>Hardware Probe & Fit Ranking"]
    CORE --> OLL["Local Ollama Probe<br/>debug-ollama.js"]
    CORE --> OUT["Ranked Models + Copy-Paste Commands"]
```

## 2. Repository Layout

| Path | Responsibility |
|---|---|
| `bin/enhanced_cli.js`, `index.js` | CLI entrypoint (`check`, `gpu-plan`, `verify`) and package entry |
| `analyzer/`, `ml-model/`, `src/` | Hardware profiling, VRAM/quantization scoring, recommendation logic |
| `desktop/` | Electron desktop UI and macOS/cross-platform packaging |
| `webapp/`, `public/`, `wrangler.toml` | Optional hosted companion interface |
| `debug-ollama.js`, `setup-mlc-tunnel.py` | Local runtime diagnostics and optional MLC tunnel helper |
| `tests/run-all-tests.js` | Automated test runner gated in `prepublishOnly` |

## 3. Trust Boundaries

- **Desktop boundary:** Renderer UI interacts with host hardware probes strictly via narrow Electron IPC handlers.
- **Shell boundary:** Generated copy-paste commands must sanitize model IDs and paths; never interpolate raw external input into shell execution.
- **Network boundary:** Hardware scanning works offline; optional tunnel/webapp features (`setup-mlc-tunnel.py`, `webapp/`) must remain explicitly opt-in.
