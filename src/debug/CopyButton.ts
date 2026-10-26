// A panel button that copies text and says so on itself for a moment.

import type { FolderApi } from 'tweakpane'
import { copyTextToClipboard } from './CopyJson'

const CopiedLabelSeconds = 1.2

export const addCopyButton = (folder: FolderApi, title: string, getText: () => string) => {
  const button = folder.addButton({ title })
  button.on('click', () => {
    void copyTextToClipboard(getText()).then((isCopied) => {
      button.title = isCopied ? 'Copied ✓' : 'Clipboard blocked: see console'
      window.setTimeout(() => {
        button.title = title
      }, CopiedLabelSeconds * 1000)
    })
  })
}
