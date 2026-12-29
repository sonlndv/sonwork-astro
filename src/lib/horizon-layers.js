import summits from '../assets/summits.webp?url';
import woodland from '../assets/woodland.webp?url';
import summitCompact from '../assets/summits-compact.webp?url';
import woodlandCompact from '../assets/woodland-compact.webp?url';
import summitPreview from '../assets/summits-preview.webp?url&no-inline';
import woodlandPreview from '../assets/woodland-preview.webp?url&no-inline';

export const terrainPreview = [summitPreview, woodlandPreview];
// The original plates keep their stipple at larger drawn widths.
export const compactPlateLimit = 1200;
const terrainLayers = [
  { src: summits, compact: summitCompact, fallback: '/horizon/summits.png' },
  { src: woodland, compact: woodlandCompact, fallback: '/horizon/woodland.png' },
];

function loadLayer(src) {
  const image = new Image();
  image.src = src;
  return image;
}

async function decode(image, fallback) {
  try {
    await image.decode();
  } catch (error) {
    if (!fallback) throw error;
    image.src = fallback;
    await image.decode();
  }
  return image;
}

export async function loadTerrainDetail(compact) {
  const images = await Promise.all(terrainLayers.map((layer) =>
    decode(loadLayer(compact ? layer.compact : layer.src), layer.fallback),
  ));
  images.compact = compact;
  return images;
}

export async function loadTerrain(apply, useCompact) {
  const preview = Promise.all(terrainPreview.map((src) => decode(loadLayer(src)))).then((images) => {
    images.quick = true;
    return images;
  });
  const full = new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  }).then(() => loadTerrainDetail(useCompact()));
  const first = await Promise.any([full, preview]);
  if (first.quick) await apply(first);
  const detail = await full;
  await apply(detail);
}
