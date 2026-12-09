/**
 * @type {import('prettier').Config &
 *   import('prettier-plugin-tailwindcss').PluginOptions}
 */
const prettierConfig = {
  semi: true,
  singleQuote: true,
  tabWidth: 2,
  trailingComma: 'es5',
  printWidth: 80,
  bracketSameLine: true,
  arrowParens: 'always',
  endOfLine: 'lf',
  plugins: ['prettier-plugin-tailwindcss'],
  tailwindStylesheet: './frontend/shared/styles/global.css',
  tailwindFunctions: ['tw'],
  tailwindPreserveWhitespace: true,
};

export default prettierConfig;
