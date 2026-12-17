# Agent Harness Setup Guide (`claude`, `hermes`, `agy`)

Use **LLM Checker** (`llm-checker` / `llm-checker-mcp`) with **Claude Code (`claude`)**, **Hermes Agent (`hermes`)**, and **Antigravity (`agy`)** in two ways:

1. **As an MCP tool server** so the harness can inspect hardware, rank local models, and run `modelvet` security checks before loading weights.
2. **As a local-LLM selector** to pick the fastest model and runtime for your Mac (Apple Silicon) or Windows machine, then point the harness at that local endpoint.

---

## Step 1: Pick a Model & Local Runtime

Run `llm-checker` for your platform and workload:

Apple Silicon Mac (coding with oMLX on `:8000`):

```bash
llm-checker recommend --runtime omlx --category coding
```

Windows NVIDIA CUDA (high-speed EXL2/EXL3 via TabbyAPI on `:5000`):

```bash
llm-checker recommend --runtime exllama --category coding
```

Windows AMD Radeon / Ryzen AI (Lemonade on `:8000`) or portable GGUF (KoboldCpp on `:5001`):

```bash
llm-checker recommend --runtime lemonade --category coding
llm-checker recommend --runtime koboldcpp --category general
```

> **Tip (Agentic Coding):** Coding harnesses resend long system prompts and repo context on every turn. Allocate at least **32K–64K context** and optionally put **Headroom** (`http://localhost:8787/v1`) in front of your local server to compress repeating prompt context.

---

## 1. Claude Code (`claude`)

### Attach `llm-checker` as an MCP Server

Apply automatically using a global install (recommended):

```bash
llm-checker mcp-setup --client claude --apply
```

Or without a global install (via `npx`):

```bash
llm-checker mcp-setup --client claude --npx --apply
```

Manual equivalent:

```bash
claude mcp add llm-checker -- llm-checker-mcp
```

### Point Claude Code at a Local LLM

Claude Code speaks the Anthropic Messages API (`/v1/messages`), which **Ollama (v0.14+)**, **oMLX**, **vLLM-MLX**, and **LM Studio** support natively.

Option A — Ollama shortcut:

```bash
ollama launch claude
```

Option B — oMLX or vLLM-MLX on Apple Silicon (`:8000`, macOS/Linux bash/zsh):

```bash
export ANTHROPIC_BASE_URL="http://127.0.0.1:8000"
export ANTHROPIC_AUTH_TOKEN="local"
export ANTHROPIC_API_KEY=""
claude --model <your-mlx-model-id>
```

Option C — LM Studio on Mac or Windows (`:1234`):

```bash
export ANTHROPIC_BASE_URL="http://127.0.0.1:1234"
export ANTHROPIC_AUTH_TOKEN="lm-studio"
export ANTHROPIC_API_KEY=""
claude --model <your-loaded-model-id>
```

*(On Windows Command Prompt use `set KEY=value` instead of `export KEY="value"`; in PowerShell use `$env:KEY="value"`.)*

---

## 2. Hermes Agent (`hermes`)

### Attach `llm-checker` as an MCP Server

Apply automatically into `~/.hermes/config.yaml`:

```bash
llm-checker mcp-setup --client hermes --apply
```

Or without a global install (via `npx`):

```bash
llm-checker mcp-setup --client hermes --npx --apply
```

Manual YAML equivalent in `~/.hermes/config.yaml`:

```yaml
mcp_servers:
  llm-checker:
    command: "llm-checker-mcp"
    args: []
```

*(If not installed globally, use `command: "npx"` with `args: ["--yes", "--package", "llm-checker", "llm-checker-mcp"]`.)*

Verify tool discovery after restarting Hermes:

```bash
hermes doctor
hermes tools
```

### Point Hermes at a Local LLM

Configure `model` in `~/.hermes/config.yaml` with any OpenAI-compatible local server recommended by `llm-checker`:

```yaml
# Example A: oMLX / vLLM-MLX / Lemonade (:8000)
model:
  provider: "custom"
  default: "<your-model-id>"
  base_url: "http://127.0.0.1:8000/v1"
  api_key: ""
  context_length: 32768
```

Other drop-in `base_url` values:
- **Ollama:** `http://127.0.0.1:11434/v1` (or bootstrap with `ollama launch hermes`)
- **LM Studio:** `http://127.0.0.1:1234/v1`
- **ExLlamaV2 / TabbyAPI (Windows/Linux CUDA):** `http://127.0.0.1:5000/v1`
- **KoboldCpp (Windows portable):** `http://127.0.0.1:5001/v1`
- **Headroom proxy:** `http://127.0.0.1:8787/v1`

---

## 3. Antigravity (`agy`)

### Attach `llm-checker` as an MCP Server

Apply automatically into `~/.gemini/config/mcp_config.json`:

```bash
llm-checker mcp-setup --client agy --apply
```

Or without a global install (via `npx`):

```bash
llm-checker mcp-setup --client agy --npx --apply
```

Manual JSON equivalent at `~/.gemini/config/mcp_config.json`:

```json
{
  "mcpServers": {
    "llm-checker": {
      "command": "llm-checker-mcp",
      "args": []
    }
  }
}
```

*(Or use `"command": "npx"` with `"args": ["--yes", "--package", "llm-checker", "llm-checker-mcp"]`.)*

### Workspace Harness Rules (`AGENTS.md` / `.agents/`)

In Antigravity workspaces, keep agent instructions in `AGENTS.md` (or `.agents/rules/*.md`) so `agy` knows your local endpoints and verification commands:

- **Default local inference:** list your active local URL (e.g. `http://127.0.0.1:11434`, `http://127.0.0.1:8000`, or Headroom `http://127.0.0.1:8787/v1`).
- **Pre-load model check:** instruct the agent to call the `llm-checker` MCP tools (`recommend_models`, `verify_model`, `detect_hardware`) before pulling or loading new local weights.

---

## Quick Reference Matrix

| Harness | MCP Config Location | Local Endpoint Env / Key | Recommended Local Runtimes |
|---|---|---|---|
| **Claude Code** (`claude`) | `llm-checker mcp-setup --client claude --apply` | `ANTHROPIC_BASE_URL` | `oMLX`, `vLLM-MLX`, `Ollama`, `LM Studio` |
| **Hermes** (`hermes`) | `llm-checker mcp-setup --client hermes --apply` (`~/.hermes/config.yaml`) | `model.base_url` (`provider: "custom"`) | `oMLX`, `Ollama`, `ExLlamaV2/TabbyAPI`, `Lemonade`, `KoboldCpp`, `Headroom` |
| **Antigravity** (`agy`) | `llm-checker mcp-setup --client agy --apply` (`~/.gemini/config/mcp_config.json`) | Workspace `AGENTS.md` + `mcp_config.json` | Tooling via `llm-checker-mcp`; local services via `AGENTS.md` |

---

Built by [www.drisyon.com](https://www.drisyon.com).
