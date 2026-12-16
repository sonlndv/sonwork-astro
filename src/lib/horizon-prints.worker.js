import { createPrints } from './horizon-prints.js';

const layers = Promise.all(
  ['/horizon/summits.png', '/horizon/woodland.png'].map(async (url) => {
    const response = await fetch(url);
    return createImageBitmap(await response.blob());
  }),
);

self.onmessage = async ({ data }) => {
  try {
    const prints = createPrints(data, await layers);
    const terrain = prints.terrain.transferToImageBitmap();
    const sun = prints.sun.transferToImageBitmap();
    self.postMessage({ id: data.id, terrain, sun }, [terrain, sun]);
  } catch {
    self.postMessage({ error: true });
  }
};
