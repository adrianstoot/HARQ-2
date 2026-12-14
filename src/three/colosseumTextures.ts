import * as THREE from 'three';
import type { PBRTextureSet } from './pantheonTextures';

// Lossless exports of the deterministic canvases in output/materialRecipe.ts.
// Keep their repeats and colour spaces, without regenerating the noise on the UI thread.
const repeats = {
  travertineAshlar: [2, 2],
  travertineDetail: [1, 1],
  opusTestaceum: [4, 3],
  vaultConcrete: [4, 3],
  timberDeck: [4, 4],
  velariumCanvas: [2, 2],
  bronzeShield: [1, 1],
} as const;
type Finish = keyof typeof repeats;
export type ColosseumTextureLibrary = Record<Finish, PBRTextureSet> & { dispose(): void };

export function createColosseumTextureLibrary(redraw?: () => void, loader = new THREE.TextureLoader()): ColosseumTextureLibrary {
  const materials = {} as Record<Finish, PBRTextureSet>;
  let disposed = false;
  const onLoad = () => { if (!disposed) redraw?.(); };
  for (const id of Object.keys(repeats) as Finish[]) {
    const read = (channel: 'map' | 'bumpMap') => {
      const t = loader.load(`assets/coliseo/maps/${id}-${channel}.png`, onLoad);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      const [x, y] = repeats[id];
      t.repeat.set(x, y);
      t.anisotropy = 8;
      if (channel === 'map') t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    materials[id] = { map: read('map'), bumpMap: read('bumpMap') };
  }
  return {
    ...materials,
    dispose() {
      disposed = true;
      for (const { map, bumpMap } of Object.values(materials)) {
        map.dispose();
        bumpMap.dispose();
      }
    },
  };
}
