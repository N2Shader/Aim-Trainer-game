// The glTF models a Level JSON can name (ADR 0002): every .glb in src/assets/models, by file name.
// The glob only gathers their URLs; a file is fetched when a Level asks for it.

const ModelUrlsByPath = import.meta.glob<string>('../assets/models/*.glb', {
  query: '?url',
  import: 'default',
  eager: true,
})

const ModelsFolder = '../assets/models/'

/** The model's URL, or null when no model has that file name (the caller shows its placeholder). */
export const getModelUrlByFileName = (fileName: string): string | null =>
  ModelUrlsByPath[`${ModelsFolder}${fileName}`] ?? null
