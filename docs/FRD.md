# Drisyon AI-LLM Checker (`my-local-llm-checker`) — Functional Requirements Document (FRD)

- **Project:** `my-local-llm-checker` (`llm-checker` v3.8.2)
- **Status:** Baseline Draft (Wave 2 · ClickUp `cu-14zervz4u3e`)
- **Date:** 2026-12-27
- **Companion docs:** [`BRD.md`](BRD.md) · [`PRD.md`](PRD.md) · [`HLD.md`](HLD.md)

---

## 1. Functional Requirements

| ID | Requirement | Acceptance Criteria |
|---|---|---|
| FR-LLM-01 | Hardware detection & profiling | Scans CPU cores/architecture, system RAM, and GPU/VRAM across macOS, Windows, and Linux without requiring admin elevation |
| FR-LLM-02 | Model recommendation engine | Scores and ranks local LLMs (`analyzer/`, `ml-model/`, `src/`) by fit, quantization (`Q4_K_M`, `GGUF`, `MLX`), and expected performance |
| FR-LLM-03 | CLI commands | `bin/enhanced_cli.js` supports `check`, `gpu-plan`, and `verify`, printing actionable copy-paste commands |
| FR-LLM-04 | Desktop GUI | Electron app (`desktop/`, `npm start`, `electron-builder` / `dist:mac`) wraps hardware detection & recommendations visually |
| FR-LLM-05 | Diagnostics & Ollama verification | `debug-ollama.js` and `verify` detect missing/unreachable local Ollama services and emit clear remediation guidance |
| FR-LLM-06 | Release & test gates | `node tests/run-all-tests.js` and `npm audit --omit=dev` execute via `prepublishOnly` |

## 2. Security & Non-Functional Requirements

- **Electron & IPC Hardening:** Document `contextIsolation`, `nodeIntegration: false`, sandbox settings, and strict IPC allowlists for `desktop/` (never pass untrusted strings directly into shell exec).
- **Command-Injection Safety:** Safely quote/validate any generated or executed commands involving user input, model tags, or paths.
- **Privacy:** Local hardware scanning stays local by default; disclose any network calls (e.g., `webapp/`, `setup-mlc-tunnel.py`, update checks, or Ollama probes).
- **Supply Chain:** Keep `npm audit --omit=dev` green and maintain `THIRD_PARTY_NOTICES` and `NPDL-1.0` license compliance.
- **Graceful Degradation:** Missing GPUs or offline Ollama should degrade cleanly to CPU-only/recommendation guidance without crashing.
