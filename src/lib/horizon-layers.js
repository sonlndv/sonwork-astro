import summits from '../assets/summits-plate.webp?url';
import woodland from '../assets/woodland-plate.webp?url';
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
  const preview = Promise.all(terrainPreview.map((src) => decode(loadLayer(src)))).then((images) => {
    images.quick = true;
    return images;
  });
  const full = new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  }).then(() => Promise.all(terrainLayers.map(({ src, fallback }) => decode(loadLayer(src), fallback))));
  const first = await Promise.any([full, preview]);
  if (first.quick) await apply(first);
  const detail = await full;
  await apply(detail);
}
