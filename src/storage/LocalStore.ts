// Small typed localStorage wrapper. Every read/write is guarded: storage can
// be unavailable (privacy mode, iframe sandbox, quota) or hold corrupt data.

export interface LocalStore<TData> {
  read: () => TData
  write: (data: TData) => boolean
}

export interface LocalStoreOptions<TData> {
  /** Versioned key, e.g. `trainingday:v1`. Bump the version on breaking schema changes. */
  key: string
  createDefault: () => TData
  /** Validates unknown parsed JSON; must return a valid value (fall back to defaults). */
  parse: (raw: unknown) => TData
}

export const createLocalStore = <TData>({
  key,
  createDefault,
  parse,
}: LocalStoreOptions<TData>): LocalStore<TData> => {
  const read = (): TData => {
    try {
      const raw = window.localStorage.getItem(key)
      return raw === null ? createDefault() : parse(JSON.parse(raw))
    } catch {
      return createDefault()
    }
  }

  const write = (data: TData): boolean => {
    try {
      window.localStorage.setItem(key, JSON.stringify(data))
      return true
    } catch {
      return false
    }
  }

  return { read, write }
}
