/** Déclarations minimales des modules ol-ext utilisés (le paquet ne fournit pas de types). */
declare module 'ol-ext/overlay/AnimatedCanvas' {
  import Overlay from 'ol/Overlay'
  export default class AnimatedCanvas extends Overlay {
    constructor(options: {
      className?: string
      particule: unknown
      density?: number
      speed?: number
      angle?: number
      animate?: boolean
      fps?: number
    })
    setAnimation(anim: boolean): void
  }
}
declare module 'ol-ext/particule/Base' {
  import BaseObject from 'ol/Object'
  import type AnimatedCanvas from 'ol-ext/overlay/AnimatedCanvas'
  export default class ParticuleBase extends BaseObject {
    constructor(options?: { overlay?: AnimatedCanvas; coordinate?: number[] })
    coordinate: number[]
    getOverlay(): AnimatedCanvas & { _fps: number }
    draw(ctx: CanvasRenderingContext2D): void
    update(dt: number): void
  }
}
declare module 'ol-ext/particule/Bird' {
  const Bird: unknown
  export default Bird
}
