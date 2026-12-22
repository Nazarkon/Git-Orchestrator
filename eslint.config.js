import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import prettier from 'eslint-config-prettier'

// Import boundaries between bounded contexts, see ARCHITECTURE.md
const module_ = (name) => ({
  regex: `^(@/|(\\.\\./)+)${name}(/|$)`,
  message: `This folder must not import ${name}. See ARCHITECTURE.md.`,
})
const reactFlow = {
  regex: '^@xyflow/',
  message: 'React Flow belongs to the Canvas context. See ARCHITECTURE.md.',
}
const boundary = (files, ...patterns) => ({
  files,
  rules: { 'no-restricted-imports': ['error', { patterns }] },
})
const authoringCore = ['canvas', 'inspector', 'components'].map(module_)

export default tseslint.config(
  { ignores: ['dist', 'node_modules'] },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },
  // shadcn files export variants alongside components
  { files: ['src/components/ui/**'], rules: { 'react-refresh/only-export-components': 'off' } },
  boundary(['src/workflow/**'], ...authoringCore, reactFlow),
  // Known leak: selectors.ts builds React Flow nodes. Drop this once it moves to src/canvas/
  boundary(['src/workflow/selectors.ts'], ...authoringCore),
  boundary(['src/inspector/**'], module_('canvas'), reactFlow),
  boundary(['src/canvas/**'], module_('inspector')),
  prettier,
)
