import pluginVue from 'eslint-plugin-vue'
import { withVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'

export default withVueTs(
  // public/basis: three's minified Basis transcoder, copied in as is (see CLAUDE.md).
  { ignores: ['dist/**', 'coverage/**', '.scratch/**', 'public/basis/**'] },
  pluginVue.configs['flat/essential'],
  vueTsConfigs.recommended,
  // Single-word component names (Hud, Results) are the project's choice.
  { rules: { 'vue/multi-word-component-names': 'off' } },
)
