const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const { ensureWritableDir } = require('../src/utils/app-paths');
const { OllamaNativeScraper } = require('../src/ollama/native-scraper');
const ConfigManager = require('../src/utils/config');
const ModelDatabase = require('../src/data/model-database');

async function run() {
    const tmpFallback = fs.mkdtempSync(path.join(os.tmpdir(), 'llm-checker-fallback-'));
    try {
        // Simulating a read-only/unwritable HOME using an existing regular file as a parent path
        // (mkdirSync under a regular file or blocked dir throws ENOTDIR/EACCES/EPERM).
        const blockerFile = path.join(tmpFallback, 'blocker');
        fs.writeFileSync(blockerFile, 'x');
        const blockedDir = path.join(blockerFile, '.llm-checker', 'cache');
        const fallbackDir = path.join(tmpFallback, 'fallback-cache');

        const resolved = ensureWritableDir(blockedDir, fallbackDir, {
            fallbackErrorCodes: ['EPERM', 'EACCES', 'EROFS', 'ENOTDIR', 'EEXIST']
        });
        assert.strictEqual(resolved, fallbackDir);
        assert.ok(fs.existsSync(fallbackDir));

        // Verify OllamaNativeScraper, ConfigManager, and ModelDatabase do not crash with EPERM
        // when HOME is unwritable in this sandboxed environment.
        const scraper = new OllamaNativeScraper();
        assert.ok(fs.existsSync(scraper.cacheDir), 'OllamaNativeScraper must resolve a writable cacheDir');

        const config = new ConfigManager();
        assert.ok(fs.existsSync(config.configDir), 'ConfigManager must resolve a writable configDir');

        const db = new ModelDatabase({ disableRegistrySeedImport: true });
        await db.initialize();
        assert.ok(fs.existsSync(path.dirname(db.dbPath)), 'ModelDatabase must resolve a writable dbPath');
        db.close();

        console.log('writable-home-fallback.test.js: OK');
    } finally {
        fs.rmSync(tmpFallback, { recursive: true, force: true });
    }
}

if (require.main === module) {
    run().catch((err) => {
        console.error('writable-home-fallback.test.js: FAILED');
        console.error(err);
        process.exit(1);
    });
}

module.exports = { run };
