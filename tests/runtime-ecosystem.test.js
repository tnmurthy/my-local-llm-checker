const assert = require('assert');
const {
    SUPPORTED_RUNTIMES,
    normalizeRuntime,
    getRuntimeDisplayName,
    runtimeSupportedOnHardware,
    runtimeSupportsSpeculativeDecoding,
    getRuntimeCommandSet,
    getArtifactRuntimeTags,
    getRuntimeAdvisory,
    formatRuntimeOptionHelp
} = require('../src/runtime/runtime-support');
const {
    MOE_RUNTIME_PROFILES,
    normalizeMoERuntime,
    getMoERuntimeProfile
} = require('../src/models/moe-assumptions');
const { getCompanionStackTips } = require('../src/runtime/companion-tools');

function run() {
    const appleSilicon = { os: { platform: 'darwin' }, cpu: { architecture: 'arm64' }, gpu: { model: 'Apple M5 Max' } };
    const winNvidia = {
        os: { platform: 'win32' },
        cpu: { architecture: 'x86_64' },
        gpu: { type: 'nvidia', vendor: 'NVIDIA', model: 'NVIDIA GeForce RTX 4090', vramGB: 24 },
        acceleration: { supports_cuda: true },
        summary: { bestBackend: 'cuda' }
    };
    const winAmd = {
        os: { platform: 'win32' },
        cpu: { architecture: 'x86_64', brand: 'AMD Ryzen AI 9 HX 370' },
        gpu: { type: 'amd', vendor: 'AMD', model: 'AMD Radeon RX 7900 XTX', vramGB: 24 },
        acceleration: { supports_rocm: false, supports_vulkan: true },
        summary: { bestBackend: 'vulkan' }
    };
    const winIntel = {
        os: { platform: 'win32' },
        cpu: { architecture: 'x86_64', brand: 'Intel Core Ultra 7 258V' },
        gpu: { type: 'intel', vendor: 'Intel', model: 'Intel Arc Graphics', vramGB: 8 },
        summary: { bestBackend: 'openvino' }
    };

    // 1. Runtime normalization & aliases
    for (const rt of [
        'omlx', 'splash', 'strata', 'vllm-mlx',
        'ik_llama.cpp', 'koboldcpp', 'lmstudio', 'exllama', 'lemonade', 'foundry'
    ]) {
        assert.ok(SUPPORTED_RUNTIMES.includes(rt), `${rt} missing from SUPPORTED_RUNTIMES`);
        assert.strictEqual(normalizeRuntime(rt), rt);
        assert.ok(getRuntimeDisplayName(rt) !== 'Unknown runtime', `${rt} needs a display name`);
    }

    assert.strictEqual(normalizeRuntime('o-mlx'), 'omlx');
    assert.strictEqual(normalizeRuntime('vllm_mlx'), 'vllm-mlx');
    assert.strictEqual(normalizeRuntime('tabbyapi'), 'exllama');
    assert.strictEqual(normalizeRuntime('exl2'), 'exllama');
    assert.strictEqual(normalizeRuntime('ik-llama.cpp'), 'ik_llama.cpp');
    assert.strictEqual(normalizeRuntime('kobold'), 'koboldcpp');
    assert.strictEqual(normalizeRuntime('lms'), 'lmstudio');
    assert.strictEqual(normalizeRuntime('lemonade-sdk'), 'lemonade');
    assert.strictEqual(normalizeRuntime('foundry-local'), 'foundry');

    // 2. Hardware gating
    for (const macRt of ['omlx', 'splash', 'strata', 'vllm-mlx']) {
        assert.strictEqual(runtimeSupportedOnHardware(macRt, appleSilicon), true, `${macRt} should run on Apple Silicon`);
        assert.strictEqual(runtimeSupportedOnHardware(macRt, winNvidia), false, `${macRt} should not run on Windows`);
        assert.strictEqual(runtimeSupportedOnHardware(macRt, { ...appleSilicon, cpuOnly: true }), false);
    }

    assert.strictEqual(runtimeSupportedOnHardware('exllama', winNvidia), true);
    assert.strictEqual(runtimeSupportedOnHardware('exllama', winAmd), false, 'exllama requires NVIDIA CUDA');
    assert.strictEqual(runtimeSupportedOnHardware('exllama', appleSilicon), false);

    assert.strictEqual(runtimeSupportedOnHardware('foundry', winIntel), true);
    assert.strictEqual(runtimeSupportedOnHardware('foundry', appleSilicon), false);

    assert.strictEqual(runtimeSupportedOnHardware('lemonade', winAmd), true);
    assert.strictEqual(runtimeSupportedOnHardware('lemonade', appleSilicon), false);

    // 3. Speculative decoding support
    assert.strictEqual(runtimeSupportsSpeculativeDecoding('omlx'), true);
    assert.strictEqual(runtimeSupportsSpeculativeDecoding('splash'), true);
    assert.strictEqual(runtimeSupportsSpeculativeDecoding('vllm-mlx'), true);

    // 4. Command sets & localhost security
    const mlxModel = { hfId: 'mlx-community/Qwen2.5-Coder-7B-Instruct-4bit' };
    const omlxCmds = getRuntimeCommandSet(mlxModel, 'omlx');
    assert.ok(omlxCmds.install.includes('jundot/omlx'));
    assert.ok(omlxCmds.run.includes('omlx serve'));

    const splashCmds = getRuntimeCommandSet(mlxModel, 'splash');
    assert.ok(splashCmds.install.includes('incoai/splash'));
    assert.ok(splashCmds.run.includes('splash serve'));

    const strataCmds = getRuntimeCommandSet(mlxModel, 'strata');
    assert.ok(strataCmds.install.includes('Niko1221/Strata'));
    assert.ok(strataCmds.run.includes('strata serve'));

    const exlModel = { hfId: 'turboderivative/Qwen2.5-7B-exl2' };
    const exlCmds = getRuntimeCommandSet(exlModel, 'exllama');
    assert.ok(exlCmds.install.includes('tabbyAPI'));
    assert.ok(exlCmds.run.includes('127.0.0.1'));

    const ggufModel = { hfId: 'bartowski/Qwen2.5-7B-Instruct-GGUF', filename: 'Qwen2.5-7B-Instruct-Q4_K_M.gguf' };
    const ikCmds = getRuntimeCommandSet(ggufModel, 'ik_llama.cpp');
    assert.ok(ikCmds.install.includes('ik_llama.cpp'));
    assert.ok(ikCmds.run.includes('llama-cli'));

    const koboldCmds = getRuntimeCommandSet(ggufModel, 'koboldcpp');
    assert.ok(koboldCmds.run.includes('koboldcpp'));

    const vllmCmds = getRuntimeCommandSet({ hfId: 'Qwen/Qwen2.5-7B-Instruct' }, 'vllm');
    assert.ok(vllmCmds.run.includes('--host 127.0.0.1'), 'vLLM command must bind to localhost by default');
    assert.ok(!vllmCmds.run.includes('0.0.0.0'), 'vLLM command must not bind to 0.0.0.0 by default');

    // 5. Advisories & artifact DB query mapping
    assert.ok(/WSL2/i.test(getRuntimeAdvisory('vllm', winNvidia) || ''));
    assert.ok(/SSD/i.test(getRuntimeAdvisory('strata', appleSilicon) || ''));
    assert.deepStrictEqual(getArtifactRuntimeTags('omlx'), ['mlx']);
    assert.deepStrictEqual(getArtifactRuntimeTags('ik_llama.cpp'), ['llama.cpp']);
    assert.deepStrictEqual(getArtifactRuntimeTags('lmstudio'), ['llama.cpp', 'mlx']);
    assert.deepStrictEqual(getArtifactRuntimeTags('exllama'), ['exllama', 'vllm']);
    assert.ok(formatRuntimeOptionHelp().includes('omlx'));
    assert.ok(formatRuntimeOptionHelp().includes('exllama'));

    // 6. MoE profiles
    for (const rt of ['omlx', 'splash', 'strata', 'vllm-mlx', 'ik_llama.cpp', 'exllama', 'lemonade', 'foundry']) {
        assert.ok(MOE_RUNTIME_PROFILES[rt], `Missing MoE profile for ${rt}`);
        assert.strictEqual(normalizeMoERuntime(rt), rt);
        assert.strictEqual(getMoERuntimeProfile(rt).runtime, rt);
    }

    // 7. Companion stack tips
    const macCodingTips = getCompanionStackTips({ hardware: appleSilicon, category: 'coding', runtime: 'mlx' });
    assert.ok(macCodingTips.some((t) => t.name === 'Headroom'));
    assert.ok(macCodingTips.some((t) => t.name === 'oMLX'));

    const macVisionTips = getCompanionStackTips({ hardware: appleSilicon, category: 'multimodal', runtime: 'omlx' });
    assert.ok(macVisionTips.some((t) => t.name === 'Nativ'));

    const macTightTips = getCompanionStackTips({ hardware: appleSilicon, category: 'coding', runtime: 'omlx', memoryTight: true });
    assert.ok(macTightTips.some((t) => t.name === 'Strata' || t.name === 'exo'));

    const winCudaTips = getCompanionStackTips({ hardware: winNvidia, category: 'coding', runtime: 'ollama' });
    assert.ok(winCudaTips.some((t) => t.name.includes('ExLlamaV2')));
    assert.ok(winCudaTips.some((t) => t.name === 'Headroom'));

    const winAmdTips = getCompanionStackTips({ hardware: winAmd, category: 'general', runtime: 'ollama' });
    assert.ok(winAmdTips.some((t) => t.name === 'Lemonade'));

    const winIntelTips = getCompanionStackTips({ hardware: winIntel, category: 'general', runtime: 'ollama' });
    assert.ok(winIntelTips.some((t) => t.name === 'Foundry Local'));

    console.log('runtime-ecosystem.test.js: OK');
}

if (require.main === module) {
    run();
}

module.exports = { run };
