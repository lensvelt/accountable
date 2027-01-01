import js from '@eslint/js'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import reactHooks from 'eslint-plugin-react-hooks'
import { defineConfig } from 'eslint/config'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default defineConfig(
  {
    files: ['**/*.{ts,tsx,mjs}'],
    extends: [js.configs.recommended],
    rules: { complexity: ['error', 15] },
  },
  { files: ['**/*.{ts,tsx}'], extends: [tseslint.configs.recommended] },
  {
    files: ['frontend/src/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended, jsxA11y.flatConfigs.recommended],
    languageOptions: { globals: globals.browser },
    // Only a warning in the recommended rules, which wouldn't fail the check.
    rules: { 'react-hooks/exhaustive-deps': 'error' },
  },
  { files: ['**/*.mjs', '*.config.ts'], languageOptions: { globals: globals.node } },
)
