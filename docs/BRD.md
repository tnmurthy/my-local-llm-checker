# Drisyon AI-LLM Checker (`my-local-llm-checker`) — Business Requirements Document (BRD)

- **Project:** `my-local-llm-checker` (`llm-checker` v3.8.2)
- **Status:** Baseline Draft (Wave 2 · ClickUp `cu-14zervz4u3e`)
- **Date:** 2026-12-27
- **Companion docs:** [`PRD.md`](PRD.md) · [`FRD.md`](FRD.md) · [`HLD.md`](HLD.md)
- **Sources:** [`../README.md`](../README.md) · [`../package.json`](../package.json) · [`../TECHNICAL_DOCS.md`](../TECHNICAL_DOCS.md) · [`../USAGE_GUIDE.md`](../USAGE_GUIDE.md)

---

## 1. Executive Summary & Business Problem

Non-technical developers, students, and IT operators struggle to pick local LLMs that actually fit their CPU, RAM, GPU, and VRAM without memorizing quantization (`Q4_K_M`) or format trade-offs (`GGUF` vs `MLX`). **`my-local-llm-checker`** (`llm-checker` v3.8.2, customized by Drisyon from `signerless/llm-checker`, license `NPDL-1.0`) scans local hardware and outputs concrete, copy-paste commands to run the best-fitting local model in ~2 minutes.

## 2. Business Goals

| Goal | Measure / Deliverable |
|---|---|
| Remove local-AI onboarding friction | Hardware scan → ranked model recommendations → copy-paste Ollama/run command in ~2 minutes |
| Serve both technical & visual users | Ship CLI (`bin/enhanced_cli.js` / `llm-checker`), Electron desktop app (`electron`), and optional webapp (`webapp/`) |
| Drive local-first compute adoption | Support Drisyon cohorts, engineers, and `fuzzy-octo-eureka` host-sizing workflows without cloud API spend |
| Maintain distribution quality | Gate npm publishes with `prepublishOnly: npm test && npm audit --omit=dev` |

## 3. Stakeholders

- **Beginners / Students / Engineers:** Install CLI or desktop app to choose and verify local models.
- **Drisyon Operations / Instructors:** Standardize local model recommendations for workshops and dev machines.
- **Maintainers:** Own analyzer logic, model catalogs, Electron builds, tests, and Cloudflare/webapp deployment (`wrangler.toml`).

## 4. Scope & Non-Goals

- **In scope:** Local CPU/RAM/GPU hardware detection, quantization/fit analysis, model ranking, CLI (`check`, `gpu-plan`, `verify`), Electron desktop UI, test suite, and optional MLC tunnel/webapp helpers.
- **Out of scope:** Hosting paid inference servers or uploading raw machine secrets/files during local hardware checks.
