# Drisyon AI-LLM Checker (`my-local-llm-checker`) — Product Requirements Document (PRD)

- **Project:** `my-local-llm-checker` (`llm-checker` v3.8.2)
- **Status:** Baseline Draft (Wave 2 · ClickUp `cu-14zervz4u3e`)
- **Date:** 2026-12-27
- **Companion docs:** [`BRD.md`](BRD.md) · [`FRD.md`](FRD.md) · [`HLD.md`](HLD.md)

---

## 1. Product Vision

Help anyone determine which local AI models fit and run fast on their laptop or PC—without needing to understand VRAM math, quantization, or model formats—through both a fast CLI and an approachable Electron desktop UI.

## 2. Personas

1. **First-time Local AI User:** Wants a safe, copy-paste command to run their first local model without crashing RAM.
2. **Developer / Power User:** Uses `check`, `gpu-plan`, and `verify` to size multi-GPU or Apple Silicon setups and wire AI coding tools.
3. **Instructor / Ops Lead:** Uses consistent `llm-checker` reports across cohort laptops and lab workstations.

## 3. User Stories

| ID | Story | Priority |
|---|---|---|
| US-01 | As a user, I can run `llm-checker check` (or launch the Electron app) to scan CPU, RAM, and GPU and receive ranked local models that fit my hardware. | P0 |
| US-02 | As a user, I get exact copy-paste install/run commands for recommended models without manually computing VRAM or quantization. | P0 |
| US-03 | As a power user, I can run `gpu-plan` and `verify` to inspect GPU allocation plans and verify my local runtime setup (`Ollama`). | P1 |
| US-04 | As a user, I can optionally connect recommended local models to AI coding tools following guided instructions. | P1 |
| US-05 | As a maintainer, `npm test && npm audit --omit=dev` gates releases before publishing. | P0 |

## 4. Non-Goals

- Collecting invasive telemetry or requiring cloud accounts for basic hardware scanning.
- Bundling multi-GB model weights directly inside the npm package or desktop installer.
- Guaranteeing identical tok/s across unbenchmarked hardware revisions (estimates remain labeled).

## 5. Acceptance Criteria

- Works on Node.js `>=18` across CLI (`check`, `gpu-plan`, `verify`) and Electron desktop (`npm start` / `npm run build`).
- Produces clear, copy-paste commands without exposing environment secrets or requiring root privileges.
- `npm test` and `npm audit --omit=dev` pass before publishing.
