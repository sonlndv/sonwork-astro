import summits from '../assets/summits.webp?url';
import woodland from '../assets/woodland.webp?url';
import summitPreview from '../assets/summits-preview.webp?url&no-inline';
import woodlandPreview from '../assets/woodland-preview.webp?url&no-inline';

export const terrainPreview = [summitPreview, woodlandPreview];
const terrainLayers = [
  { src: summits, fallback: '/horizon/summits.png' },
  { src: woodland, fallback: '/horizon/woodland.png' },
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

export async function loadTerrain(apply) {
  const originals = terrainLayers.map(({ src }) => loadLayer(src));
  const full = Promise.all(originals.map((image, i) => decode(image, terrainLayers[i].fallback)));
  const preview = Promise.all(terrainPreview.map((src) => decode(loadLayer(src))));
  const first = await Promise.any([full, preview]);
  if (first[0] !== originals[0] && !originals.every((image) => image.complete && image.naturalWidth)) {
    await apply(first);
  }
  const detail = await full;
  await apply(detail);
}
