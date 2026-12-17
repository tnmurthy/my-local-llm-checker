# 📚 LLM Checker - Complete Usage Guide

This guide provides detailed examples and use cases for the LLM Checker intelligent model selector.

---

## 🎯 **Common Use Cases**

### **1. First-Time User - "What model should I use?"**

**Scenario**: You're new to LLMs and want to know what works best on your system.

Get an intelligent recommendation, list available models, or run a full system analysis:

```bash
llm-checker ai-check
llm-checker list-models
llm-checker check
```

**Expected Output**:
```
🧠 INTELLIGENT MODEL SELECTION 
│ 🏆 Selected Model: llama2:7b
│ 📊 Confidence: 100%
│ 🔢 Intelligence Score: 99/100
│ 🛠️ Fine-tuning: LoRA+QLoRA
│ 💡 AI Analysis: Excellent fit for your high hardware configuration...
```

**What to do next**: Run `ollama pull llama2:7b` to install the recommended model.

---

### **2. Developer - "I need a coding assistant"**

**Scenario**: You want to find the best model for programming tasks.

Compare coding-specific models, browse all coding models, or start a coding session (optionally with calibrated routing):

```bash
llm-checker ai-check --models codellama:7b deepseek-coder:6.7b starcoder:7b
llm-checker list-models --category coding
llm-checker ai-run --prompt "Help me write a Python function to parse JSON"
llm-checker ai-run --calibrated --category coding --prompt "Help me write a Python function to parse JSON"
```

**Why it works**: The intelligent selector considers:
- Model specialization in coding tasks
- Context length for large code files
- Performance on programming benchmarks
- Fine-tuning suitability (Full FT / LoRA / QLoRA)

---

### **2.5. Calibration Workflow - "Route by measured policy"**

**Scenario**: You want deterministic routing based on your own calibration artifacts.

Copy the repository fixture (or use your own JSONL suite):

```bash
cp ./docs/fixtures/calibration/sample-suite.jsonl ./sample-suite.jsonl
```

Generate a calibration contract + routing policy:

```bash
llm-checker calibrate \
  --suite ./sample-suite.jsonl \
  --models qwen2.5-coder:7b llama3.2:3b \
  --runtime ollama \
  --objective balanced \
  --dry-run \
  --output ./artifacts/calibration-result.json \
  --policy-out ./artifacts/calibration-policy.yaml
```

Route `recommend` / `ai-run` through the calibrated policy:

```bash
llm-checker recommend --calibrated ./artifacts/calibration-policy.yaml --category coding
llm-checker ai-run --calibrated ./artifacts/calibration-policy.yaml --category coding --prompt "Refactor this function"
```

**Flag precedence**:
- `--policy <file>` overrides `--calibrated [file]`
- `--calibrated` (without path) loads `~/.llm-checker/calibration-policy.{yaml,yml,json}`

---

### **3. Researcher - "I need reasoning capabilities"**

**Scenario**: You're doing research and need models good at complex reasoning.

Compare reasoning models, get category-specific recommendations, or check large models:

```bash
llm-checker ai-check --models llama2:13b qwen2:7b mistral:7b
llm-checker recommend --category reasoning
llm-checker ai-check --models llama2:70b claude:20b gpt4:175b
```

**Intelligence in action**: Prioritizes models with:
- Higher parameter counts for complex reasoning
- Strong performance on reasoning benchmarks
- Sufficient context length for multi-step problems

---

### **4. Hardware Upgrader - "What can I run with better hardware?"**

**Scenario**: You're considering a hardware upgrade and want to see potential.

Check current capabilities, filter models requiring more RAM/VRAM (Linux/macOS `grep`), or compare small vs large models:

```bash
llm-checker check --detailed
llm-checker list-models --full | grep "16.*GB\|32.*GB"
llm-checker ai-check --models phi3:mini llama2:7b llama2:13b llama2:70b
```

**Insight**: The hardware tier analysis shows exactly what upgrade would unlock new model tiers.

---

### **5. Performance Optimizer - "What's the fastest model for my needs?"**

**Scenario**: You need the best performance/speed ratio.

Find efficient models, compare performance profiles, or test multiple sizes of the same family:

```bash
llm-checker list-models --popular --limit 20
llm-checker ai-check --models phi3:mini mistral:7b gemma:7b
llm-checker ai-check --models llama2:7b llama2:13b
```

**Intelligence factors**: Considers inference speed, memory efficiency, and quality balance.

---

### **6. Hybrid Laptop User - "Do you see both my iGPU and dGPU?"**

**Scenario**: You are on a laptop or mini PC with integrated graphics plus a dedicated GPU, or on an integrated-only system where the backend still resolves to CPU.

Inspect hardware topology directly:

```bash
llm-checker hw-detect
```

**Relevant output**:
```text
Dedicated GPUs: NVIDIA GeForce RTX 4060
Integrated GPUs: Intel Iris Xe Graphics
Assist path: Integrated/shared-memory GPU detected, runtime remains CPU
```

**Why it matters**:
- Integrated GPUs are now surfaced explicitly instead of disappearing behind a CPU backend summary.
- Hybrid systems keep both GPU inventories visible.
- Recommendation and speed estimation paths can use that integrated-GPU signal more consistently.

---

### **7. Exact Artifact Hunter - "Give me the precise file to download"** (v3.7.0+)

The multi-source registry indexes exact installable/downloadable artifacts from Hugging Face, Ollama, GPT4All, ModelScope, and Docker Hub's `ai/` models, and returns the literal command to get each one.

Best exact artifacts for your hardware (any runtime):

```bash
llm-checker registry-recommend --category coding
```

Target a specific runtime (`vllm`, Apple Silicon `omlx`, Windows `exllama`, Docker Model Runner `docker`, etc.):

```bash
llm-checker registry-recommend --category reasoning --runtime vllm
llm-checker registry-recommend --category coding --runtime omlx
llm-checker registry-recommend --category coding --runtime exllama
llm-checker registry-recommend --category general --runtime docker
```

Search the registry directly with filters:

```bash
llm-checker registry-search qwen --source huggingface --runtime vllm --max-params 24
llm-checker registry-search llama --format gguf --quant Q4_K_M --max-size 8
```

Refresh the registry snapshot from live sources (`--official --deep` for exact sizes/context windows; `--sources modelscope` where `huggingface.co` is unreachable):

```bash
llm-checker registry-sync
llm-checker registry-sync --official --deep
llm-checker registry-sync --sources modelscope
```

**Why it matters**:
- Recommendations come with the exact command to install/download each artifact (`hf download org/model`, `ollama pull model:tag`, `modelscope download --model org/model`, `docker model pull ai/model:tag`).
- `--runtime` targets cross-platform (`ollama`, `llama.cpp`, `lmstudio`, `koboldcpp`, `transformers`, `docker`), Apple Silicon (`omlx`, `splash`, `strata`, `vllm-mlx`, `mlx`), and Windows/Linux (`exllama`, `ik_llama.cpp`, `lemonade`, `foundry`, `vllm`) runtimes so you only see artifacts you can actually run.
- Memory fit is computed from each model's **total** parameter count (all Mixture-of-Experts experts stay resident), so a large MoE is never falsely reported as fitting small hardware.

---

## 🛠️ **Advanced Usage Patterns**

### **Command Chaining for Workflows**

Complete discovery workflow (bash/zsh):

```bash
llm-checker check && \
llm-checker list-models --category coding && \
llm-checker ai-check --models codellama:7b deepseek-coder:6.7b
```

Automated model testing (bash/zsh):

```bash
for model in llama2:7b mistral:7b phi3:mini; do
  echo "Testing $model:"
  llm-checker ai-check --models $model
done
```

### **JSON Output for Integration**

Export the model database or integrate with scripts (`jq`):

```bash
llm-checker list-models --json > my-models.json
MODEL=$(llm-checker ai-check --models llama2:7b mistral:7b --json | jq -r '.bestModel')
echo "Best model: $MODEL"
```

### **Custom Model Comparison**

Compare your installed models (bash/zsh):

```bash
MODELS=$(ollama list | tail -n +2 | awk '{print $1}' | tr '\n' ' ')
llm-checker ai-check --models $MODELS
```

---

## 🎨 **Understanding the Output**

### **Intelligence Score Breakdown**

| Score Range | Meaning | Action |
|-------------|---------|---------|
| **90-100** | Perfect match | Use immediately |
| **70-89** | Great fit | Recommended choice |
| **50-69** | Good option | Consider if you like the model |
| **30-49** | Suboptimal | Better alternatives exist |
| **0-29** | Poor fit | Likely won't work well |

### **Confidence Levels**

| Confidence | Interpretation |
|------------|----------------|
| **95-100%** | Algorithm is certain about hardware compatibility |
| **80-94%** | High confidence, good match expected |
| **60-79%** | Moderate confidence, should work well |
| **40-59%** | Lower confidence, may have limitations |
| **<40%** | Uncertain, proceed with caution |

### **Hardware Tier Impact**

```
Your Hardware Tier: HIGH
├── Can run: 7B-13B models optimally
├── Possible: 30B models with limitations  
├── Recommended: llama2:7b, mistral:7b, codellama:7b
└── Avoid: 70B+ models (insufficient memory)
```

---

## 🚨 **Troubleshooting**

### **"No models found"**

Check if Ollama is running, pull starter models, then rerun:

```bash
ollama list
ollama pull llama2:7b
ollama pull phi3:mini
llm-checker ai-check
```

### **"Low confidence scores"**

This usually means:
- **Limited hardware** - Consider smaller models
- **Unusual configuration** - Algorithm less certain
- **Memory constraints** - Most models too large

**Solution**: Try with smaller models:
```bash
llm-checker ai-check --models phi3:mini gemma:2b qwen2:1.5b
```

### **"Model doesn't perform as expected"**

The algorithm optimizes for compatibility, not task-specific performance. For specialized needs:

Check task-specific models (e.g., `coding` for programming, `creative` for writing):

```bash
llm-checker list-models --category coding
llm-checker list-models --category creative
```

---

## 🎓 **Tips & Best Practices**

### **1. Start Small, Scale Up**
Begin with efficient models, then try larger ones:

```bash
llm-checker ai-check --models phi3:mini gemma:2b
llm-checker ai-check --models llama2:7b mistral:7b
```

### **2. Use Specific Comparisons**

Limit catalog output or compare specific candidates:

```bash
llm-checker list-models --limit 50
llm-checker ai-check --models model1 model2 model3
```

### **3. Monitor Resource Usage**

Check system impact and monitor during model execution (`htop` on Linux, or Activity Monitor on macOS):

```bash
llm-checker check --detailed
htop
```

### **4. Keep Database Updated**

Run regular updates or force a refresh if needed:

```bash
llm-checker update-db
llm-checker update-db --force
```

### **5. Leverage Categories**

Filter by `coding` (programming), `reasoning` (research), or `creative` (writing):

```bash
llm-checker list-models --category coding
llm-checker list-models --category reasoning
llm-checker list-models --category creative
```

---

## 🔬 **Advanced Configuration**

### **For Power Users**

The intelligent selector can be customized by editing `src/ai/intelligent-selector.js`:

```javascript
// Adjust scoring weights
this.performanceWeights = {
    memory_efficiency: 0.40,    // Increase memory priority
    performance_match: 0.30,    // Boost performance importance
    task_optimization: 0.15,    // Reduce task specificity  
    popularity_quality: 0.10,   // Less weight on popularity
    resource_efficiency: 0.05   // Keep efficiency low
};
```

### **Custom Model Profiles**

Add your own models to the database:

```javascript
'custom-model:7b': {
    name: 'Custom Model 7B',
    size_gb: 4.2,
    parameters: 7,
    memory_requirement: 8,
    cpu_cores_min: 4,
    cpu_intensive: 0.8,
    specialization: ['custom', 'specialized'],
    quality_score: 9.0,
    popularity_score: 5.0,
    context_length: 8192,
    quantization: 'Q4_0',
    inference_speed: 'medium'
}
```

---

## 📊 **Performance Benchmarking**

### **Optional ML Training Pipeline**

For users who want to contribute benchmarking data:

Collect performance data, process and label it, train the TabTransformer model, and check status:

```bash
npm run benchmark
cd ml-model && python python/dataset_aggregator.py
npm run train-ai
llm-checker ai-check --status
```

This creates an ONNX model that learns from real performance data across different hardware configurations.

---

**💡 Pro Tip**: Use `llm-checker ai-check --help` and `llm-checker ai-run --help` to see all available options for any command!

---

Built by [www.drisyon.com](https://www.drisyon.com).
