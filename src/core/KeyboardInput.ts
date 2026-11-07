// Keyboard input (desktop): R asks for a Reload. Uses the key's position
// (`KeyR`), so it works on any layout, and skips browser shortcuts like Ctrl+R.
// The Magazine decides if there is anything to reload.

const ReloadKeyCode = 'KeyR'

export interface KeyboardInputHandlers {
  onReloadPress: () => void
}

export interface KeyboardInput {
  dispose: () => void
}

const isShortcut = (event: KeyboardEvent) => event.ctrlKey || event.metaKey || event.altKey

export const createKeyboardInput = ({ onReloadPress }: KeyboardInputHandlers): KeyboardInput => {
  const handleKeyDown = (event: KeyboardEvent) => {
    // A held key repeats keydown; one press is one Reload.
    if (event.repeat || isShortcut(event)) return
    if (event.code === ReloadKeyCode) onReloadPress()
  }

  window.addEventListener('keydown', handleKeyDown)

  const dispose = () => window.removeEventListener('keydown', handleKeyDown)

  return { dispose }
}
