import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SETTINGS,
  applyQualityPreset,
  detectSector,
  parseSaveData,
  resolvePlayerCollisions,
  validateBreakerSequence,
  validateConduitOrder,
  validateCoreChoice,
  validateKeypadCode,
} from './rules';

test('detectSector maps facility Z depth accurately across all 5 sectors', () => {
  assert.equal(detectSector(-2.2), 1);
  assert.equal(detectSector(-14.0), 2);
  assert.equal(detectSector(-29.0), 3);
  assert.equal(detectSector(-43.0), 4);
  assert.equal(detectSector(-57.0), 5);
});

test('puzzle validators enforce exact narrative solutions', () => {
  assert.equal(validateBreakerSequence([1, 3, 2]), true);
  assert.equal(validateBreakerSequence([1, 2, 3]), false);

  assert.equal(validateKeypadCode('4729'), true);
  assert.equal(validateKeypadCode(' 4729 '), true);
  assert.equal(validateKeypadCode('1234'), false);

  assert.equal(validateConduitOrder(['B', 'A', 'C']), true);
  assert.equal(validateConduitOrder(['A', 'B', 'C']), false);

  assert.equal(validateCoreChoice('purge'), 'core_purge');
  assert.equal(validateCoreChoice('MERGE'), 'core_merge');
  assert.equal(validateCoreChoice('other'), null);
});

test('resolvePlayerCollisions pushes player out of walls while preserving free slide', () => {
  const wall = { minX: 3.85, maxX: 4.15, minZ: -8, maxZ: 0 };
  const resolved = resolvePlayerCollisions(3.75, -4, 0.36, [wall]);
  assert.ok(resolved.x <= 3.85 - 0.36 + 1e-6);
  assert.equal(resolved.z, -4);
});

test('applyQualityPreset configures Moto G06 low profile cleanly', () => {
  const low = applyQualityPreset(DEFAULT_SETTINGS, 'low');
  assert.equal(low.shadows, false);
  assert.equal(low.effects, false);
  assert.equal(low.renderScale, 0.65);
  assert.equal(low.viewDistance, 32);
});

test('parseSaveData safely handles valid and corrupted payloads', () => {
  const valid = parseSaveData(
    JSON.stringify({
      sector: 3,
      playerX: 1.5,
      playerZ: -28,
      playerYaw: 0.4,
      solvedPuzzles: { breaker_s1: true },
      collectedDocs: ['doc_01', 'doc_02'],
    }),
  );
  assert.ok(valid);
  assert.equal(valid.sector, 3);
  assert.equal(valid.collectedDocs.length, 2);
  assert.equal(parseSaveData('{bad-json'), null);
  assert.equal(parseSaveData(null), null);
});
