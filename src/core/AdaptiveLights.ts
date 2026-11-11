// Fits the Hallway's lit ceiling panels to this device: wraps the Engine's render so LightBudget can
// time frames on the GPU (GpuFrameTimer) while it measures, and see every frame's timing for its
// frame rate check. Its picks go to HallwayLights.

import type { WebGLRenderer } from 'three'
import { createGpuFrameTimer } from './GpuFrameTimer'
import type { HallwayLights } from './HallwayLights'
import { createLightBudget } from './LightBudget'

export interface AdaptiveLightsOptions {
  renderer: WebGLRenderer
  hallwayLights: Pick<HallwayLights, 'getPanelCount' | 'snapToLitPanelCount'>
  isTouchPrimary: boolean
  /** True while the Round runs (not waiting, paused, ended or frozen by #debug). */
  isRoundRunning: () => boolean
  render: () => void
}

export interface AdaptiveLights {
  /** The Engine's render, timed while the budget measures. */
  render: () => void
  dispose: () => void
}

export const createAdaptiveLights = ({
  renderer,
  hallwayLights,
  isTouchPrimary,
  isRoundRunning,
  render,
}: AdaptiveLightsOptions): AdaptiveLights => {
  const gpuTimer = createGpuFrameTimer(renderer.getContext(), (milliseconds) => budget.addGpuFrameMs(milliseconds))
  const budget = createLightBudget({
    isTouchPrimary,
    hasGpuTimer: gpuTimer !== null,
    applyLitCount: hallwayLights.snapToLitPanelCount,
  })

  const renderFrame = () => {
    // Starts once the Hallway model has loaded and its panels exist.
    budget.start(hallwayLights.getPanelCount())
    if (gpuTimer && budget.isMeasuring()) gpuTimer.timeRender(render)
    else render()
    budget.addFrame(performance.now(), isRoundRunning())
  }

  return { render: renderFrame, dispose: () => gpuTimer?.dispose() }
}
