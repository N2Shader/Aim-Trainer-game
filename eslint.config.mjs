import pluginVue from 'eslint-plugin-vue'
import { withVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'

export default withVueTs(
  { ignores: ['dist/**', 'coverage/**', '.scratch/**'] },
  pluginVue.configs['flat/essential'],
  vueTsConfigs.recommended,
  // Single-word component names (Hud, Results) are the project's choice.
  { rules: { 'vue/multi-word-component-names': 'off' } },
)
