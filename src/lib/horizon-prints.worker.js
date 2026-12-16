import { createPrints } from './horizon-prints.js';

let layers;

self.onmessage = ({ data }) => {
  if (data.layers) {
    layers = data.layers;
    return;
  }
  try {
    const prints = createPrints(data, layers);
    const terrain = prints.terrain.transferToImageBitmap();
    const sun = prints.sun.transferToImageBitmap();
    self.postMessage({ id: data.id, terrain, sun }, [terrain, sun]);
  } catch {
    self.postMessage({ error: true });
  }
};
