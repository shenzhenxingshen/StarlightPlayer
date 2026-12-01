import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { counterRect, qrRect, qrTreatment } from './qr-treatment.mjs';

const catalog = JSON.parse(readFileSync(new URL('../../media/video/manifest.json', import.meta.url)));
test('only the reviewed regular/final sources are edited', () => {
  for (const entry of catalog.assets)
    assert.equal(!!qrTreatment(entry), ['regular', 'final'].includes(entry.id));
});
test('a different source/geometry fails closed instead of reusing the mask', () => {
  const regular = catalog.assets.find(a => a.id === 'regular');
  assert.throws(() => qrTreatment({ ...regular, sourceSHA256: 'different' }));
  assert.throws(() => qrTreatment({ ...regular, width: 1920 }));
  assert.throws(() => qrTreatment({ ...regular, height: 480 }));
});
test('only the recut regular needs a counter mask before padding; subtitles are untouched', () => {
  for (const entry of catalog.assets) {
    const treatment = qrTreatment(entry);
    assert.equal(!!treatment?.beforeScaleFilter, entry.id === 'regular');
    if (entry.id === 'regular') {
      assert.deepEqual(treatment.counterRectangle, counterRect);
      assert.equal(treatment.beforeScaleFilter, 'delogo=x=100:y=324:w=112:h=80');
    }
  }
  const { x, y, w, h } = counterRect;
  assert.ok(x > 0 && y > 0 && x + w < 856 && y + h + 1 < 408);
});
test('mask includes quiet zone and stays above subtitles and inside the canvas', () => {
  const { x, y, w, h } = qrRect;
  assert.ok(x < 688 && y < 285 && x + w > 802 && y + h > 398);
  assert.ok(y + h + 1 < 408);
  assert.ok(x > 0 && y > 0 && x + w < 856 && y + h < 482);
});
