import type { Config } from 'prettier';

const config: Config = {
    printWidth: 120,
    tabWidth: 4,
    useTabs: false,
    semi: true,
    singleQuote: true,
    quoteProps: 'as-needed',
    bracketSpacing: true,
    trailingComma: 'all',
    arrowParens: 'always',
    htmlWhitespaceSensitivity: 'css',
    proseWrap: 'preserve',
    endOfLine: 'lf',
};

export default config;
