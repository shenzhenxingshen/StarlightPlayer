// Coordinates reviewed on this exact artwork, not a generic QR-removal filter.
// Source originals and AAC packets are retained unchanged.
export const qrRect = Object.freeze({ x: 684, y: 281, w: 122, h: 122 });
// Counter coordinates refer to the 856x480 recut BEFORE canvas padding.
export const counterRect = Object.freeze({ x: 100, y: 324, w: 112, h: 80 });
const reviewedSources = {
  regular: '30ce7c1387ea9667cdd207514c1c3df584f73514c631ca297830726255aead2f',
  final: '2e63d117aa0cbb30ba37d5f11a91410aa2d9fe5009b0ac5e080e7cfc658ac258',
};
export function qrTreatment(entry) {
  const reviewed = reviewedSources[entry.id];
  if (!reviewed) return null;
  if (entry.sourceSHA256 !== reviewed || entry.width !== 856 || entry.height !== 482)
    throw new Error(`QR coordinates must be re-reviewed for changed source: ${entry.id}`);
  const { x, y, w, h } = qrRect;
  const counter = entry.id === 'regular' ? counterRect : null;
  return {
    rectangle: qrRect,
    filter: `delogo=x=${x}:y=${y}:w=${w}:h=${h}`,
    counterRectangle: counter,
    beforeScaleFilter: counter
      ? `delogo=x=${counter.x}:y=${counter.y}:w=${counter.w}:h=${counter.h}`
      : null,
  };
}
