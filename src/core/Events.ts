export type EventHandler<TPayload> = (payload: TPayload) => void

export interface EventBus<TEvents> {
  /** Subscribe to an event. Returns an unsubscribe function. */
  on: <K extends keyof TEvents>(event: K, handler: EventHandler<TEvents[K]>) => () => void
  emit: <K extends keyof TEvents>(event: K, payload: TEvents[K]) => void
  clear: () => void
}

type HandlerSets<TEvents> = { [K in keyof TEvents]?: Set<EventHandler<TEvents[K]>> }

export const createEventBus = <TEvents>(): EventBus<TEvents> => {
  let handlerSets: HandlerSets<TEvents> = {}

  const on = <K extends keyof TEvents>(event: K, handler: EventHandler<TEvents[K]>) => {
    const handlers = (handlerSets[event] ??= new Set<EventHandler<TEvents[K]>>())
    handlers.add(handler)
    return () => {
      handlers.delete(handler)
    }
  }

  const emit = <K extends keyof TEvents>(event: K, payload: TEvents[K]) => {
    handlerSets[event]?.forEach((handler) => handler(payload))
  }

  const clear = () => {
    handlerSets = {}
  }

  return { on, emit, clear }
}
