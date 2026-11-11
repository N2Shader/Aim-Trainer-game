// How long the GPU spends drawing a frame, from the WebGL extension EXT_disjoint_timer_query_webgl2.
// Unlike frame rate, vsync doesn't hide it, so it shows how much room a fast GPU has left. Results
// come a few frames later. Mostly desktop Chrome and Edge have it; elsewhere there is no timer.

/** The parts of EXT_disjoint_timer_query_webgl2 we use; TypeScript's DOM types don't declare it. */
interface TimerQueryExtension {
  TIME_ELAPSED_EXT: number
  GPU_DISJOINT_EXT: number
}

/** Queries waiting for their result; more frames than this in flight aren't timed. */
const MaxPendingQueries = 4
const NanosecondsPerMillisecond = 1e6

export interface GpuFrameTimer {
  /** Runs `render`, timing it on the GPU when a query is free; finished timings go to `onFrameMs`. */
  timeRender: (render: () => void) => void
  dispose: () => void
}

/** Null when the browser has no GPU timer (or isn't WebGL 2). */
export const createGpuFrameTimer = (
  gl: WebGLRenderingContext | WebGL2RenderingContext,
  onFrameMs: (milliseconds: number) => void,
): GpuFrameTimer | null => {
  if (!(gl instanceof WebGL2RenderingContext)) return null
  const extension = gl.getExtension('EXT_disjoint_timer_query_webgl2') as TimerQueryExtension | null
  if (!extension) return null
  const pendingQueries: WebGLQuery[] = []

  /** Reads finished queries, oldest first; a disjoint (e.g. the GPU was interrupted) makes timings meaningless. */
  const readFinishedQueries = () => {
    let query = pendingQueries[0]
    while (query && gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) {
      const isDisjoint = gl.getParameter(extension.GPU_DISJOINT_EXT) as boolean
      const nanoseconds = gl.getQueryParameter(query, gl.QUERY_RESULT) as number
      gl.deleteQuery(query)
      pendingQueries.shift()
      if (!isDisjoint) onFrameMs(nanoseconds / NanosecondsPerMillisecond)
      query = pendingQueries[0]
    }
  }

  const timeRender = (render: () => void) => {
    readFinishedQueries()
    const query = pendingQueries.length < MaxPendingQueries ? gl.createQuery() : null
    if (!query) {
      render()
      return
    }
    gl.beginQuery(extension.TIME_ELAPSED_EXT, query)
    render()
    gl.endQuery(extension.TIME_ELAPSED_EXT)
    pendingQueries.push(query)
  }

  const dispose = () => {
    pendingQueries.forEach((query) => gl.deleteQuery(query))
    pendingQueries.length = 0
  }

  return { timeRender, dispose }
}
