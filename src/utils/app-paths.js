const fs = require('fs');
const os = require('os');
const path = require('path');

const DEFAULT_FALLBACK_CODES = new Set(['EPERM', 'EACCES', 'EROFS']);

function getFallbackAppDir(...subpaths) {
    return path.join(os.tmpdir(), 'llm-checker', ...subpaths);
}

/**
 * Ensure `preferredDir` exists and is writable. When `$HOME/.llm-checker`
 * cannot be created or written (e.g. read-only HOME or sandboxed runs), fall
 * back to `fallbackDir` in `os.tmpdir()` instead of crashing with EPERM.
 */
function ensureWritableDir(preferredDir, fallbackDir, options = {}) {
    const fallbackCodes = new Set(options.fallbackErrorCodes || DEFAULT_FALLBACK_CODES);
    try {
        if (!fs.existsSync(preferredDir)) {
            fs.mkdirSync(preferredDir, { recursive: true });
        } else {
            fs.accessSync(preferredDir, fs.constants.W_OK);
        }
        return preferredDir;
    } catch (error) {
        if (!fallbackCodes.has(error?.code)) {
            throw error;
        }
        if (!fs.existsSync(fallbackDir)) {
            fs.mkdirSync(fallbackDir, { recursive: true });
        }
        return fallbackDir;
    }
}

module.exports = {
    getFallbackAppDir,
    ensureWritableDir
};
