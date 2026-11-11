import { createApp } from 'vue'
import App from './App.vue'
import { preventParentPageScroll } from './platform/PageScroll'
import { Poki } from './platform/poki'

const bootstrapApp = async () => {
  preventParentPageScroll()
  // Never rejects: the game loads whether the SDK is there or not.
  await Poki.init()
  // gameLoadingFinished waits for the first Round's files (useGame).
  createApp(App).mount('#app')
}

void bootstrapApp()
