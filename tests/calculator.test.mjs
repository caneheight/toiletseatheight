import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  calculateToiletProfile,
  detectBowlShape,
  evaluateToiletProducts,
  formatFeetInches,
  inchesToCm,
  parseToiletParams,
  serializeToiletParams,
} from '../src/lib/calculator.mjs';
import { buildAmazonUrl } from '../src/lib/affiliate.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const catalog = JSON.parse(
  await fs.readFile(path.resolve(__dirname, '../data/catalog.json'), 'utf8')
);

test('detectBowlShape distinguishes Round (<= 17.25") from Elongated (> 17.25")', () => {
  assert.equal(detectBowlShape(16.5).shape, 'round');
  assert.equal(detectBowlShape(17.25).shape, 'round');
  assert.equal(detectBowlShape(17.5).shape, 'elongated');
  assert.equal(detectBowlShape(18.5).shape, 'elongated');
});

test('Default 15" standard toilet + 66" senior recommends 3.5" rise into ADA 17"-19" band', () => {
  const profile = calculateToiletProfile({
    rimHeightIn: 15,
    bowlLengthIn: 18.5,
    standingHeightIn: 66,
    mobilityNeed: 'general-senior',
    weightLbs: 185,
  });
  assert.equal(profile.recommendedRiseIn, 3.5);
  assert.equal(profile.finalSeatHeightIn, 18.5);
  assert.equal(profile.bowlShape, 'elongated');
  assert.ok(profile.finalSeatHeightIn >= 17 && profile.finalSeatHeightIn <= 19);
});

test('Post-op hip/knee replacement on 15" toilet recommends 4"-5" rise and arms', () => {
  const profile = calculateToiletProfile({
    rimHeightIn: 15,
    bowlLengthIn: 18.5,
    standingHeightIn: 66,
    mobilityNeed: 'hip-knee-replacement',
    weightLbs: 185,
  });
  assert.ok(profile.recommendedRiseIn >= 4 && profile.recommendedRiseIn <= 5);
  assert.equal(profile.armsRecommended, true);

  const { evaluated } = evaluateToiletProducts(profile, catalog);
  const drive = evaluated.find((r) => r.item.id === 'drive-2in1-locking-5in');
  const bemis = evaluated.find((r) => r.item.id === 'bemis-independence-3in');
  assert.equal(drive.verdict, 'best-fit');
  assert.equal(bemis.verdict, 'mismatch');
});

test('Shared bathroom need prioritizes hinged lift-up risers and warns on clamp-on seats', () => {
  const profile = calculateToiletProfile({
    rimHeightIn: 15,
    bowlLengthIn: 16.5,
    standingHeightIn: 65,
    mobilityNeed: 'shared-bathroom',
    weightLbs: 175,
  });
  assert.equal(profile.needsHinged, true);
  assert.equal(profile.bowlShape, 'round');

  const { evaluated } = evaluateToiletProducts(profile, catalog);
  const carex = evaluated.find((r) => r.item.id === 'carex-hinged-3-5in');
  const bemis = evaluated.find((r) => r.item.id === 'bemis-independence-3in');
  const vive = evaluated.find((r) => r.item.id === 'vive-compact-4in');
  assert.equal(carex.verdict, 'best-fit');
  assert.equal(bemis.verdict, 'best-fit');
  assert.equal(vive.verdict, 'check-note');
});

test('Heavy user weight (410 lbs) rejects 300-350 lb units and highlights 520 lb frame & 1000 lb bolted seat', () => {
  const profile = calculateToiletProfile({
    rimHeightIn: 15,
    bowlLengthIn: 18.5,
    standingHeightIn: 68,
    mobilityNeed: 'general-senior',
    weightLbs: 410,
  });
  assert.equal(profile.needsBariatricFrame, true);

  const { evaluated } = evaluateToiletProducts(profile, catalog);
  const drive = evaluated.find((r) => r.item.id === 'drive-2in1-locking-5in');
  const medline = evaluated.find((r) => r.item.id === 'medline-locking-5in-arms');
  const oasis = evaluated.find((r) => r.item.id === 'oasisspace-standalone-frame');
  const bemis = evaluated.find((r) => r.item.id === 'bemis-independence-3in');
  assert.equal(drive.verdict, 'mismatch');
  assert.equal(medline.verdict, 'mismatch');
  assert.equal(oasis.verdict, 'best-fit');
  assert.equal(bemis.verdict, 'best-fit');
});

test('Comfort-height 17" toilet prevents unsafe 5" riser stacking for average height senior', () => {
  const profile = calculateToiletProfile({
    rimHeightIn: 17,
    bowlLengthIn: 18.5,
    standingHeightIn: 64,
    mobilityNeed: 'general-senior',
    weightLbs: 165,
  });
  assert.equal(profile.recommendedRiseIn, 2);
  assert.equal(profile.finalSeatHeightIn, 19);

  const { evaluated } = evaluateToiletProducts(profile, catalog);
  const drive5 = evaluated.find((r) => r.item.id === 'drive-2in1-locking-5in');
  assert.equal(drive5.verdict, 'mismatch');
});

test('URL serialization, parsing, and unit helpers round-trip cleanly', () => {
  assert.equal(inchesToCm(18.5), 47);
  assert.equal(formatFeetInches(66), '5\'6"');

  const query = serializeToiletParams({
    rimHeightIn: 15.5,
    bowlLengthIn: 16.5,
    standingHeightIn: 70,
    mobilityNeed: 'hip-knee-replacement',
    weightLbs: 225,
  });
  assert.deepEqual(parseToiletParams(`?${query}`), {
    rimHeightIn: 15.5,
    bowlLengthIn: 16.5,
    standingHeightIn: 70,
    mobilityNeed: 'hip-knee-replacement',
    weightLbs: 225,
  });
});

test('Catalog schema compliance and buildAmazonUrl with demo-20 tag', () => {
  assert.equal(catalog.length, 7);
  for (const item of catalog) {
    assert.ok(item.searchQuery, `${item.id} missing searchQuery`);
    assert.ok(item.bestFor, `${item.id} missing bestFor`);
    assert.ok(Array.isArray(item.pros) && item.pros.length >= 2, `${item.id} needs pros`);
    assert.ok(Array.isArray(item.cons) && item.cons.length >= 2, `${item.id} needs cons`);
    assert.ok(!JSON.stringify(item).includes('$'), `${item.id} must not include hardcoded price`);
  }

  assert.equal(
    buildAmazonUrl({ searchQuery: 'Carex Hinged Toilet Seat Riser 3.5 inch' }, 'demo-20'),
    'https://www.amazon.com/s?k=Carex%20Hinged%20Toilet%20Seat%20Riser%203.5%20inch&tag=demo-20'
  );
  assert.equal(
    buildAmazonUrl({ searchQuery: 'Carex Hinged Toilet Seat Riser 3.5 inch' }, ''),
    'https://www.amazon.com/s?k=Carex%20Hinged%20Toilet%20Seat%20Riser%203.5%20inch'
  );
});
