import { createPrints } from './horizon-prints.js';
import { fadedSkyKey, renderSky } from './horizon-sky.js';

let layers;

self.onmessage = ({ data }) => {
  if (data.layers) {
    layers?.forEach((layer) => layer.close());
    layers = data.layers;
    return;
  }
  try {
    if (data.sky) {
      const sky = renderSky(data.sky).transferToImageBitmap();
      self.postMessage({ id: data.id, sky, fadedKey: fadedSkyKey(data.sky) }, [sky]);
      if (!data.width) return;
    }
    const prints = createPrints(data, layers);
    const terrain = prints.terrain.transferToImageBitmap();
    const sun = prints.sun.transferToImageBitmap();
    self.postMessage({ id: data.id, terrain, sun }, [terrain, sun]);
  } catch {
    self.postMessage({ error: true });
  }
};
