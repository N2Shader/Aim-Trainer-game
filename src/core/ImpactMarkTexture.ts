// The Impact marks' art. Until it loads the texture samples as transparent, so a mark
// placed that early is invisible and shows up once the image arrives.

import { SRGBColorSpace, TextureLoader } from 'three'
import type { LoadingManager } from 'three'
import ImpactMarkImageUrl from '../assets/textures/impact-mark.png?url'

export const createImpactMarkTexture = (loadingManager: LoadingManager) => {
  const texture = new TextureLoader(loadingManager).load(ImpactMarkImageUrl, undefined, undefined, (error) =>
    console.error('Impact mark image failed to load', error),
  )
  texture.colorSpace = SRGBColorSpace
  return texture
}
