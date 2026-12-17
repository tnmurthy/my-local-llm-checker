const SUPPORTED_RUNTIMES = [
    'ollama',
    'vllm',
    'mlx',
    'omlx',
    'splash',
    'strata',
    'vllm-mlx',
    'llama.cpp',
    'ik_llama.cpp',
    'koboldcpp',
    'lmstudio',
    'exllama',
    'lemonade',
    'foundry',
    'transformers',
    'docker'
];

const { normalizePlatform, isTermuxEnvironment } = require('../utils/platform');

const RUNTIME_ALIASES = {
    llamacpp: 'llama.cpp',
    'llama-cpp': 'llama.cpp',
    llama_cpp: 'llama.cpp',
    'ik-llama.cpp': 'ik_llama.cpp',
    ik_llamacpp: 'ik_llama.cpp',
    'ik-llamacpp': 'ik_llama.cpp',
    ikllama: 'ik_llama.cpp',
    kobold: 'koboldcpp',
    'kobold-cpp': 'koboldcpp',
    'lm-studio': 'lmstudio',
    'lmstudio.ai': 'lmstudio',
    lms: 'lmstudio',
    'o-mlx': 'omlx',
    'splash-mlx': 'splash',
    'strata-mlx': 'strata',
    vllm_mlx: 'vllm-mlx',
    'mlx-lm': 'mlx',
    mlx_lm: 'mlx',
    exllamav2: 'exllama',
    exl2: 'exllama',
    tabbyapi: 'exllama',
    tabby: 'exllama',
    'lemonade-sdk': 'lemonade',
    'foundry-local': 'foundry',
    foundry_local: 'foundry',
    hf: 'transformers',
    huggingface: 'transformers',
    'docker-model-runner': 'docker',
    dmr: 'docker',
    all: 'auto',
    '*': 'auto'
};

const RUNTIME_DISPLAY_NAMES = {
    ollama: 'Ollama',
    vllm: 'vLLM',
    mlx: 'MLX-LM',
    omlx: 'oMLX',
    splash: 'Splash',
    strata: 'Strata',
    'vllm-mlx': 'vLLM-MLX',
    'llama.cpp': 'llama.cpp',
    'ik_llama.cpp': 'ik_llama.cpp',
    koboldcpp: 'KoboldCpp',
    lmstudio: 'LM Studio',
    exllama: 'ExLlamaV2 / TabbyAPI',
    lemonade: 'Lemonade',
    foundry: 'Foundry Local',
    transformers: 'Transformers',
    docker: 'Docker Model Runner',
    auto: 'Automatic'
};

const APPLE_MLX_RUNTIMES = new Set(['mlx', 'omlx', 'splash', 'strata', 'vllm-mlx']);
const SPECDEC_RUNTIMES = new Set(['vllm', 'mlx', 'omlx', 'splash', 'vllm-mlx']);
const GGUF_RUNTIMES = new Set(['llama.cpp', 'ik_llama.cpp', 'koboldcpp']);

const ARTIFACT_RUNTIME_TAGS = {
    omlx: ['mlx'],
    splash: ['mlx'],
    strata: ['mlx'],
    'vllm-mlx': ['mlx'],
    'ik_llama.cpp': ['llama.cpp'],
    koboldcpp: ['llama.cpp'],
    lmstudio: ['llama.cpp', 'mlx'],
    exllama: ['exllama', 'vllm'],
    lemonade: ['llama.cpp', 'transformers'],
    foundry: ['transformers']
};

function normalizeRuntime(runtime = 'ollama') {
    const normalized = String(runtime ?? '').trim().toLowerCase();
    const name = RUNTIME_ALIASES[normalized] || normalized;
    return name === 'auto' || SUPPORTED_RUNTIMES.includes(name) ? name : null;
}

function getRuntimeDisplayName(runtime = 'ollama') {
    const normalized = normalizeRuntime(runtime);
    return RUNTIME_DISPLAY_NAMES[normalized] || 'Unknown runtime';
}

function formatRuntimeOptionHelp(includeAuto = true) {
    const items = includeAuto ? ['auto', ...SUPPORTED_RUNTIMES] : SUPPORTED_RUNTIMES;
    return items.join('|');
}

function getArtifactRuntimeTags(runtime = 'auto') {
    const normalized = normalizeRuntime(runtime);
    if (!normalized || normalized === 'auto') return [];
    return ARTIFACT_RUNTIME_TAGS[normalized] || [normalized];
}

function isAppleSiliconHardware(hardware = {}) {
    const osPlatform = String(hardware?.os?.platform || '').toLowerCase();
    const arch = String(
        hardware?.cpu?.architecture ||
        hardware?.summary?.architecture ||
        ''
    ).toLowerCase();
    const cpuBrand = String(hardware?.cpu?.brand || '').toLowerCase();
    const gpuModel = String(hardware?.gpu?.model || '').toLowerCase();
    const isDarwin = osPlatform === 'darwin' || osPlatform === 'macos';
    const hasAppleChipSignal =
        arch.includes('apple silicon') ||
        cpuBrand.includes('apple') ||
        gpuModel.includes('apple');

    // Prefer explicit Apple signals and avoid treating generic Linux ARM64 as Apple Silicon.
    if (isDarwin) {
        return arch === 'arm64' || hasAppleChipSignal;
    }

    return hasAppleChipSignal;
}

function hasNvidiaGpu(hardware = {}) {
    if (hardware?.cpuOnly) return false;
    return Boolean(hardware?.acceleration?.supports_cuda) ||
        String(hardware?.gpu?.type || '').toLowerCase() === 'nvidia' ||
        hardware?.summary?.bestBackend === 'cuda';
}

function getEffectivePlatform(hardware = {}) {
    const explicit = String(hardware?.os?.platform || '').toLowerCase();
    if (explicit) return explicit === 'macos' ? 'darwin' : explicit;
    const arch = String(hardware?.cpu?.architecture || hardware?.summary?.architecture || '').toLowerCase();
    if (arch === 'x86_64' || arch === 'x64' || arch === 'amd64') return 'linux';
    return normalizePlatform();
}

/**
 * Whether a runtime can run on this machine. Docker Model Runner picks its
 * engine by artifact format: llama.cpp for GGUF (everywhere), MLX for `mlx`
 * tags (Apple Silicon) and vLLM for safetensors (NVIDIA GPUs).
 */
function runtimeSupportedOnHardware(runtime = 'ollama', hardware = {}, artifact = null) {
    const normalized = normalizeRuntime(runtime);
    if (!normalized) return false;

    const apple = isAppleSiliconHardware(hardware);
    const platform = getEffectivePlatform(hardware);

    if (APPLE_MLX_RUNTIMES.has(normalized)) {
        if (hardware?.cpuOnly) return false;
        return apple;
    }
    if (normalized === 'exllama') {
        if (hardware?.cpuOnly || apple || platform === 'darwin') return false;
        if (hasNvidiaGpu(hardware)) return true;
        const explicitNonNvidia = Boolean(hardware?.gpu?.type || hardware?.summary?.bestBackend);
        return !explicitNonNvidia;
    }
    if (normalized === 'foundry') {
        return platform === 'win32';
    }
    if (normalized === 'lemonade') {
        return !apple && platform !== 'darwin';
    }
    if (normalized === 'vllm') {
        if (hardware?.cpuOnly || apple || platform === 'darwin') return false;
        return true;
    }
    if (normalized === 'docker') {
        const format = String(artifact?.format || '').toLowerCase();
        if (format === 'mlx') return !hardware?.cpuOnly && apple;
        if (format === 'safetensors') return hasNvidiaGpu(hardware);
    }
    return true;
}

function runtimeSupportsSpeculativeDecoding(runtime = 'ollama') {
    const normalized = normalizeRuntime(runtime);
    return SPECDEC_RUNTIMES.has(normalized);
}

function getRuntimeAdvisory(runtime = 'ollama', hardware = {}) {
    const normalized = normalizeRuntime(runtime);
    const platform = getEffectivePlatform(hardware);
    if (normalized === 'vllm' && platform === 'win32') {
        return 'Requires WSL2 or Docker on Windows (native win32 pip wheels are unsupported).';
    }
    if (normalized === 'strata') {
        return 'Streams inactive MoE experts from SSD on memory-constrained Macs.';
    }
    if (normalized === 'ik_llama.cpp') {
        return 'Optimized for hybrid VRAM + system RAM MoE offloading and IQ quantizations.';
    }
    if (normalized === 'omlx') {
        return 'Uses tiered RAM + SSD KV caching on :8000 (OpenAI + Anthropic endpoints).';
    }
    if (normalized === 'splash') {
        return 'Best paired with supported models and D-Flash speculative drafters on Apple Silicon.';
    }
    return null;
}

function shellEscapeArg(value = '') {
    const text = String(value || '');
    if (!text) return "''";
    return `'${text.replace(/'/g, `'\\''`)}'`;
}

function extractFromInstallCommand(command = '') {
    const match = String(command).match(/ollama\s+pull\s+(.+)$/i);
    return match ? match[1].trim() : '';
}

function slugifyModelName(text = '') {
    return String(text)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'model';
}

function getGgufFilename(model) {
    const file = model.artifact?.filename || model.filename || model.localPath || '';
    return /\.gguf$/i.test(file) ? file : null;
}

function getRuntimeModelRef(model = {}, runtime = 'ollama') {
    const normalized = resolveCommandRuntime(model, runtime);
    if (!normalized) return null;
    if (normalized === 'ollama' && model.artifact?.source_id && model.artifact.source_id !== 'ollama') return null;
    if (normalized === 'docker') {
        const reference = model.artifact?.source_id === 'docker'
            ? model.artifact.artifact_name
            : (String(model.model_identifier || '').startsWith('ai/') ? model.model_identifier : null);
        return reference || null;
    }

    const candidates = [
        model.hfModel,
        model.hfId,
        model.huggingfaceId,
        ...(normalized !== 'ollama' ? [model.artifact?.repo_id, model.repo_id] : []),
        model.model_identifier,
        model.identifier,
        model.cloudData?.identifier,
        model.ollamaTag,
        extractFromInstallCommand(model.installation?.ollama),
        model.ollamaId,
        model.name
    ].filter(Boolean);

    const raw = String(candidates[0] || '').trim();
    if (!raw) return 'model';
    if (normalized === 'ollama') return raw;

    // An Ollama tag is not a Hugging Face repository. Do not invent a repo for
    // GGUF/Transformers/EXL2 workflows when the catalog does not provide one.
    if ((GGUF_RUNTIMES.has(normalized) || normalized === 'transformers' || normalized === 'exllama') &&
        raw.includes(':') && !raw.includes('/')) {
        return null;
    }

    if (raw.includes('/')) return raw;

    const base = raw.split(':')[0].trim();
    if (base) {
        return /\s/.test(base) ? slugifyModelName(base) : base;
    }
    return slugifyModelName(raw);
}

function getRuntimeInstallCommand(runtime = 'ollama') {
    const normalized = normalizeRuntime(runtime);
    if (!normalized || normalized === 'auto') return null;

    const platform = normalizePlatform();
    const staticInstalls = {
        transformers: 'python -m pip install -U transformers torch huggingface_hub',
        vllm: 'pip install -U "vllm>=0.6.0"',
        mlx: 'pip install -U mlx-lm',
        omlx: 'brew tap jundot/omlx https://github.com/jundot/omlx && brew install jundot/omlx/omlx',
        splash: 'pip install -U git+https://github.com/incoai/splash.git',
        strata: 'git clone https://github.com/Niko1221/Strata && cd Strata && pip install -e .',
        'vllm-mlx': 'pip install -U vllm-mlx',
        'ik_llama.cpp': 'git clone https://github.com/ikawrakow/ik_llama.cpp && cd ik_llama.cpp && cmake -B build && cmake --build build --config Release',
        exllama: 'git clone https://github.com/theroyallab/tabbyAPI && cd tabbyAPI && pip install -r requirements.txt',
        lemonade: 'pip install -U lemonade-sdk',
        foundry: 'winget install Microsoft.FoundryLocal'
    };
    if (staticInstalls[normalized]) return staticInstalls[normalized];

    if (normalized === 'llama.cpp') {
        if (platform === 'win32') return 'winget install llama.cpp';
        if (platform === 'darwin') return 'brew install llama.cpp';
        return 'conda install -c conda-forge llama.cpp';
    }
    if (normalized === 'koboldcpp') {
        if (platform === 'win32') return 'winget install LostRuins.KoboldCpp';
        if (platform === 'darwin') return 'brew install koboldcpp';
        return 'curl -fLo koboldcpp https://github.com/LostRuins/koboldcpp/releases/latest/download/koboldcpp-linux-x64 && chmod +x koboldcpp';
    }
    if (normalized === 'lmstudio') {
        if (platform === 'darwin') return 'brew install --cask lm-studio';
        if (platform === 'win32') return 'winget install ElementLabs.LMStudio';
        return 'Download from https://lmstudio.ai';
    }
    if (normalized === 'docker') {
        return platform === 'linux' ? 'sudo apt-get install docker-model-plugin' : 'docker desktop enable model-runner';
    }
    if (isTermuxEnvironment()) return 'pkg install ollama';
    if (platform === 'darwin') return 'brew install ollama';
    if (platform === 'win32') return 'winget install Ollama.Ollama';
    return 'curl -fsSL https://ollama.com/install.sh | sh';
}

function buildGgufDownloadCommand(model, modelRef, fromModelScope) {
    const file = getGgufFilename(model);
    if (!file || !modelRef.includes('/')) return null;
    if (model.artifact?.shard_files?.length) {
        const base = fromModelScope
            ? `https://www.modelscope.cn/models/${modelRef}/resolve/master`
            : `https://huggingface.co/${modelRef}/resolve/main`;
        return model.artifact.shard_files.map((shard) => {
            const url = `${base}/${shard.split('/').map(encodeURIComponent).join('/')}`;
            return `curl --fail --location ${shellEscapeArg(url)} --output ${shellEscapeArg(`./${shard.split('/').pop()}`)}`;
        }).join(' && ');
    }
    const url = model.artifact?.download_url || model.downloadUrl ||
        `https://huggingface.co/${modelRef}/resolve/main/${file.split('/').map(encodeURIComponent).join('/')}`;
    return `curl --fail --location ${shellEscapeArg(url)} --output ${shellEscapeArg(`./${file.split('/').pop()}`)}`;
}

function getRuntimePullCommand(model = {}, runtime = 'ollama') {
    const normalized = resolveCommandRuntime(model, runtime);
    const modelRef = getRuntimeModelRef(model, normalized);
    if (!normalized || !modelRef) return null;

    const fromModelScope = model.artifact?.source_id === 'modelscope';
    const localName = slugifyModelName(modelRef);

    if (GGUF_RUNTIMES.has(normalized)) {
        return buildGgufDownloadCommand(model, modelRef, fromModelScope);
    }
    if (normalized === 'transformers' || normalized === 'splash' || normalized === 'strata' ||
        normalized === 'vllm-mlx' || normalized === 'lemonade') {
        return fromModelScope
            ? `modelscope download --model ${shellEscapeArg(modelRef)}`
            : `hf download ${shellEscapeArg(modelRef)}`;
    }
    if (normalized === 'omlx' || normalized === 'exllama') {
        return fromModelScope
            ? `modelscope download --model ${shellEscapeArg(modelRef)} --local_dir ./models/${localName}`
            : `hf download ${shellEscapeArg(modelRef)} --local-dir ./models/${localName}`;
    }
    if (normalized === 'lmstudio') {
        return `lms get ${shellEscapeArg(modelRef)}`;
    }
    if (normalized === 'foundry') {
        return `foundry model download ${shellEscapeArg(modelRef)}`;
    }
    if (normalized === 'docker') return `docker model pull ${shellEscapeArg(modelRef)}`;
    if (normalized === 'vllm') {
        return fromModelScope
            ? `modelscope download --model ${shellEscapeArg(modelRef)}`
            : `huggingface-cli download ${shellEscapeArg(modelRef)}`;
    }
    if (normalized === 'mlx') {
        return `python -m mlx_lm.convert --hf-path ${shellEscapeArg(modelRef)} --mlx-path ./models/${localName}`;
    }
    return `ollama pull ${modelRef}`;
}

function getRuntimeRunCommand(model = {}, runtime = 'ollama') {
    const normalized = resolveCommandRuntime(model, runtime);
    const modelRef = getRuntimeModelRef(model, normalized);
    if (!normalized || !modelRef) return null;

    const context = Number(model.context?.effective);
    const hasCtx = Number.isSafeInteger(context) && context > 0;
    const localName = slugifyModelName(modelRef);

    if (normalized === 'llama.cpp' || normalized === 'ik_llama.cpp') {
        const file = getGgufFilename(model);
        if (!file) return null;
        const contextOption = hasCtx ? ` --ctx-size ${context}` : '';
        return `llama-cli --model ${shellEscapeArg(model.localPath || `./${file.split('/').pop()}`)}${contextOption} --prompt "Hello" --n-predict 64 --single-turn`;
    }
    if (normalized === 'koboldcpp') {
        const file = getGgufFilename(model);
        if (!file) return null;
        const contextOption = hasCtx ? ` --contextsize ${context}` : '';
        return `koboldcpp --model ${shellEscapeArg(model.localPath || `./${file.split('/').pop()}`)}${contextOption} --port 5001`;
    }
    if (normalized === 'docker') {
        return `docker model run ${shellEscapeArg(modelRef)} "Hello"`;
    }
    if (normalized === 'transformers') {
        const script = 'import sys, torch; from transformers import pipeline; device = "cuda" if torch.cuda.is_available() else "mps" if torch.backends.mps.is_available() else "cpu"; print(pipeline("text-generation", model=sys.argv[1], dtype="auto", device=device)("Hello", max_new_tokens=64)[0]["generated_text"])';
        return `python -c ${shellEscapeArg(script)} ${shellEscapeArg(modelRef)}`;
    }
    if (normalized === 'vllm') {
        const contextOption = hasCtx ? ` --max-model-len ${context}` : '';
        const hubPrefix = model.artifact?.source_id === 'modelscope' ? 'VLLM_USE_MODELSCOPE=True ' : '';
        return `${hubPrefix}python -m vllm.entrypoints.openai.api_server --model ${shellEscapeArg(modelRef)}${contextOption} --host 127.0.0.1 --port 8000`;
    }
    if (normalized === 'mlx') {
        return `python -m mlx_lm.generate --model ${shellEscapeArg(modelRef)} --prompt "Hello"`;
    }
    if (normalized === 'omlx') {
        return `omlx serve --model-dir ./models/${localName} --port 8000`;
    }
    if (normalized === 'splash') {
        return `splash serve ${shellEscapeArg(modelRef)} --port 8000`;
    }
    if (normalized === 'strata') {
        return `strata serve ${shellEscapeArg(modelRef)} --port 8000`;
    }
    if (normalized === 'vllm-mlx') {
        return `vllm-mlx serve ${shellEscapeArg(modelRef)} --host 127.0.0.1 --port 8000`;
    }
    if (normalized === 'lmstudio') {
        return `lms load ${shellEscapeArg(modelRef)} && lms server start --port 1234`;
    }
    if (normalized === 'exllama') {
        return `python start.py --model-dir ./models --model-name ${shellEscapeArg(localName)} --host 127.0.0.1 --port 5000`;
    }
    if (normalized === 'lemonade') {
        return `lemonade-server serve --port 8000`;
    }
    if (normalized === 'foundry') {
        return `foundry model run ${shellEscapeArg(modelRef)}`;
    }
    return `ollama run ${modelRef}`;
}

function getRuntimeCommandSet(model = {}, runtime = 'ollama') {
    const normalized = resolveCommandRuntime(model, runtime);
    return {
        runtime: normalized,
        displayName: getRuntimeDisplayName(normalized),
        modelRef: getRuntimeModelRef(model, normalized),
        install: getRuntimeInstallCommand(normalized),
        pull: getRuntimePullCommand(model, normalized),
        run: getRuntimeRunCommand(model, normalized)
    };
}

function resolveCommandRuntime(model, runtime) {
    const normalized = normalizeRuntime(runtime);
    if (normalized !== 'auto') return normalized;
    const preferred = normalizeRuntime(model.preferredRuntime || model.runtime || null);
    if (preferred && preferred !== 'auto') return preferred;
    if (getGgufFilename(model) || model.artifact?.format === 'gguf') return 'llama.cpp';
    if (model.hfModel || model.hfId || model.huggingfaceId || ['huggingface', 'modelscope'].includes(model.artifact?.source_id)) return 'transformers';
    return 'ollama';
}

module.exports = {
    SUPPORTED_RUNTIMES,
    normalizeRuntime,
    getRuntimeDisplayName,
    formatRuntimeOptionHelp,
    getArtifactRuntimeTags,
    runtimeSupportedOnHardware,
    runtimeSupportsSpeculativeDecoding,
    getRuntimeAdvisory,
    getRuntimeModelRef,
    getRuntimeInstallCommand,
    getRuntimePullCommand,
    getRuntimeRunCommand,
    getRuntimeCommandSet
};
