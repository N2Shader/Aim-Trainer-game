import { createApp } from 'vue'
import App from './App.vue'
import { Poki } from './platform/poki'

const bootstrapApp = async () => {
  await Poki.init()
  createApp(App).mount('#app')
  Poki.gameLoadingFinished()
}

void bootstrapApp()
