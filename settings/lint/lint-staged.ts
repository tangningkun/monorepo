type LintStagedConfig = Record<string, string | string[]>;

const eslint = 'cross-env ESLINT_USE_FLAT_CONFIG=true eslint --config eslint.config.mjs --fix';
const stylelint = 'stylelint --config .stylelintrc.js --fix';
const prettier = 'prettier --write';

const config: LintStagedConfig = {
    '*.{js,cjs,mjs,ts,tsx}': [eslint, prettier],
    '*.vue': [eslint, stylelint, prettier],
    '*.{css,scss,html}': [stylelint, prettier],
    '*.{json,jsonc,yml,yaml}': [prettier],
};

export default config;
