const assert = require('assert');
const AppleSiliconDetector = require('../src/hardware/backends/apple-silicon');

function run() {
    const detector = new AppleSiliconDetector();

    const m5Base = detector.parseChipBrand('Apple M5');
    assert.strictEqual(m5Base.generation, 5, 'Apple M5 should parse as generation 5');
    assert.strictEqual(m5Base.variant, 'base');

    const m5Pro = detector.parseChipBrand('Apple M5 Pro');
    assert.strictEqual(m5Pro.generation, 5);
    assert.strictEqual(m5Pro.variant, 'pro');

    const m5Max = detector.parseChipBrand('Apple M5 Max');
    assert.strictEqual(m5Max.generation, 5);
    assert.strictEqual(m5Max.variant, 'max');

    const m5Ultra = detector.parseChipBrand('Apple M5 Ultra');
    assert.strictEqual(m5Ultra.generation, 5);
    assert.strictEqual(m5Ultra.variant, 'ultra');

    assert.ok(
        detector.estimateMemoryBandwidth('base', 5) >= detector.estimateMemoryBandwidth('base', 4),
        'M5 base bandwidth should be >= M4 base'
    );
    assert.ok(
        detector.calculateSpeedCoefficient({ generation: 5, variant: 'max' }) >
        detector.calculateSpeedCoefficient({ generation: 4, variant: 'max' }),
        'M5 Max speed coefficient should exceed M4 Max'
    );
    assert.ok(detector.estimateGPUCores('max', 5) >= 40, 'M5 Max should map GPU cores >= 40');

    // Keep M1-M4 behavior intact
    assert.deepStrictEqual(detector.parseChipBrand('Apple M4 Max'), { generation: 4, variant: 'max' });
    assert.deepStrictEqual(detector.parseChipBrand('Apple M1 Ultra'), { generation: 1, variant: 'ultra' });

    console.log('apple-silicon-detector.test.js: OK');
}

if (require.main === module) {
    run();
}

module.exports = { run };
