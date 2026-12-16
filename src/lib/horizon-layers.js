import summits from '../assets/summits.webp?url';
import woodland from '../assets/woodland.webp?url';

export const terrainLayers = [
  { src: summits, fallback: '/horizon/summits.png' },
  { src: woodland, fallback: '/horizon/woodland.png' },
];

export async function loadLayer({ src, fallback }) {
  const image = new Image();
  image.src = src;
  try {
    await image.decode();
  } catch {
    image.src = fallback;
    await image.decode();
  }
  return image;
}
