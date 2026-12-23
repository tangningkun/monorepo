import { FlatCompat } from '@eslint/eslintrc';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const loadLintConfig = require('@setting/lint/register.cjs');
const eslintConfig = loadLintConfig('eslint.ts');
const lintConfigDirectory = fileURLToPath(new URL('./settings/lint/', import.meta.url));
const compat = new FlatCompat({
    baseDirectory: fileURLToPath(new URL('.', import.meta.url)),
    resolvePluginsRelativeTo: lintConfigDirectory,
});

export default [
    {
        ignores: [
            '**/*.sh',
            '**/node_modules/**',
            '**/*.md',
            '**/*.woff',
            '**/*.ttf',
            '**/.vscode/**',
            '**/.idea/**',
            '**/dist/**',
            '**/public/**',
            '**/docs/**',
            '**/.husky/**',
            '**/.local/**',
            '**/bin/**',
            '**/Dockerfile',
        ],
    },
    ...compat.config(eslintConfig),
];
