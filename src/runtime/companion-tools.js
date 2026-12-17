const { normalizePlatform } = require('../utils/platform');

function isAppleSilicon(hardware = {}) {
    const platform = String(hardware?.os?.platform || normalizePlatform() || '').toLowerCase();
    const arch = String(hardware?.cpu?.architecture || hardware?.summary?.architecture || '').toLowerCase();
    const brand = String(hardware?.cpu?.brand || '').toLowerCase();
    const gpu = String(hardware?.gpu?.model || '').toLowerCase();
    return (platform === 'darwin' && arch === 'arm64') ||
        arch.includes('apple silicon') ||
        brand.includes('apple') ||
        gpu.includes('apple');
}

function getHardwarePlatform(hardware = {}) {
    const explicit = String(hardware?.os?.platform || '').toLowerCase();
    if (explicit) return explicit === 'macos' ? 'darwin' : explicit;
    const arch = String(hardware?.cpu?.architecture || hardware?.summary?.architecture || '').toLowerCase();
    if (arch === 'x86_64' || arch === 'x64' || arch === 'amd64') return 'linux';
    return String(normalizePlatform() || '').toLowerCase();
}

function getGpuVendorFlags(hardware = {}) {
    const vendorText = [
        hardware?.gpu?.type,
        hardware?.gpu?.vendor,
        hardware?.gpu?.model,
        hardware?.cpu?.brand,
        hardware?.summary?.bestBackend
    ].filter(Boolean).join(' ').toLowerCase();

    return {
        isNvidia: Boolean(hardware?.acceleration?.supports_cuda) || /nvidia|geforce|\brtx\b|\bgtx\b|cuda/.test(vendorText),
        isAmd: Boolean(hardware?.acceleration?.supports_rocm || hardware?.acceleration?.supports_vulkan) || /\bamd\b|radeon|ryzen/.test(vendorText),
        isIntel: /intel|\barc\b|openvino/.test(vendorText)
    };
}

/**
 * Suggest complementary local LLM runners and proxy tools tailored to the
 * machine's platform/GPU and the user's selected workload category.
 */
function getCompanionStackTips({ hardware = {}, category = 'general', runtime = 'auto', memoryTight = false } = {}) {
    const tips = [];
    const normalizedCategory = String(category || 'general').toLowerCase();
    const normalizedRuntime = String(runtime || 'auto').toLowerCase();
    const apple = isAppleSilicon(hardware);
    const platform = getHardwarePlatform(hardware);
    const { isNvidia, isAmd, isIntel } = getGpuVendorFlags(hardware);

    const add = (name, role, command, reason) => {
        if (!tips.some((tip) => tip.name === name)) {
            tips.push({ name, role, command, reason });
        }
    };

    if (apple) {
        if (normalizedRuntime !== 'omlx') {
            add('oMLX', 'Apple Silicon Server', 'brew tap jundot/omlx https://github.com/jundot/omlx && brew install jundot/omlx/omlx', 'Tiered RAM+SSD KV caching & continuous batching on :8000 (OpenAI + Anthropic APIs).');
        }
        if (['coding', 'reading', 'reasoning'].includes(normalizedCategory)) {
            add('Headroom', 'Context Compression Proxy', 'http://localhost:8787/v1', 'Shrinks repeating agentic prompt context to cut MLX prefill latency.');
            add('Splash', 'Speculative MLX Engine', 'llm-checker recommend --runtime splash', 'Per-model Metal kernels + D-Flash drafters for higher tok/s.');
        }
        if (normalizedCategory === 'multimodal') {
            add('Nativ', 'macOS Multimodal Studio', 'https://github.com/Blaizzy/nativ', 'Native VLM, image generation, and OpenAI/Anthropic local endpoints.');
        }
        if (memoryTight) {
            add('Strata', 'SSD-Streaming MoE Engine', 'llm-checker recommend --runtime strata', 'Streams inactive MoE experts from SSD when unified RAM is tight.');
            add('exo', 'Multi-Mac Cluster', 'https://github.com/exo-explore/exo', 'Pools unified memory across networked Macs over Thunderbolt/RDMA.');
        }
        return tips;
    }

    if (platform === 'win32') {
        if (isNvidia) {
            add('ExLlamaV2 / TabbyAPI', 'High-Speed CUDA Server', 'llm-checker recommend --runtime exllama', 'Max NVIDIA tok/s for EXL2/EXL3 and multi-GPU Windows rigs.');
            add('vLLM (WSL2)', 'Batched Serving via WSL2', 'wsl -- wsl-vllm', 'Use WSL2 or Docker for continuous batching and PagedAttention on Windows.');
        }
        if (isAmd) {
            add('Lemonade', 'AMD NPU + Radeon Server', 'pip install -U lemonade-sdk', 'Tuned for Ryzen AI NPUs and Radeon Vulkan/ROCm with unified API.');
        }
        if (isIntel || !isNvidia) {
            add('Foundry Local', 'Windows 11 ONNX/NPU Runtime', 'winget install Microsoft.FoundryLocal', 'Auto-routes small models across Copilot+ NPU, iGPU, and CPU.');
        }
        if (memoryTight) {
            add('ik_llama.cpp', 'Hybrid VRAM+RAM MoE Engine', 'llm-checker recommend --runtime ik_llama.cpp', 'Optimized IQ quants and CPU+GPU MoE offload when VRAM overflows.');
        }
        add('KoboldCpp', 'Zero-Setup Portable Runner', 'winget install LostRuins.KoboldCpp', 'Single-executable GGUF server + UI with OpenAI-compatible API.');
        add('LM Studio', 'Desktop GUI + Server', 'winget install ElementLabs.LMStudio', 'Visual model hub + local OpenAI server (:1234) for CUDA/Vulkan/ROCm.');
        if (['coding', 'reading', 'reasoning'].includes(normalizedCategory)) {
            add('Headroom', 'Context Compression Proxy', 'http://localhost:8787/v1', 'Reduces long coding-agent prompt overhead in front of local servers.');
        }
        return tips;
    }

    if (['coding', 'reading', 'reasoning'].includes(normalizedCategory)) {
        add('Headroom', 'Context Compression Proxy', 'http://localhost:8787/v1', 'Compresses repeating agentic prompt context in front of vLLM/Ollama.');
    }
    if (isNvidia) {
        add('ExLlamaV2 / TabbyAPI', 'High-Speed CUDA Server', 'llm-checker recommend --runtime exllama', 'High-throughput EXL2/EXL3 serving on NVIDIA GPUs.');
    }
    if (memoryTight) {
        add('ik_llama.cpp', 'Hybrid VRAM+RAM MoE Engine', 'llm-checker recommend --runtime ik_llama.cpp', 'Optimized IQ quants and CPU+GPU MoE offload.');
    }

    return tips;
}

module.exports = {
    getCompanionStackTips,
    isAppleSilicon
};
