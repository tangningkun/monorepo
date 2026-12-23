import type { Linter } from 'eslint';

const FRAMEWORK_IMPORTS = ['vue', '@vue/*', '@vueuse/*', 'vue-router', 'pinia', 'ant-design-vue'];
const RUNTIME_RESTRICTIONS = ['@setting/*', '@prism/utils/node', '**/apps/**', '**/packages/**', '**/src'];
const UNIT_TESTS = ['{apps,packages,settings}/*/tests/**/*.{ts,tsx}'];
const DOCUMENTED_SOURCES = [
    '{apps,packages,settings}/*/src/**/*.{ts,tsx,vue}',
    'settings/{lint,e2e}/**/*.{ts,mjs,cjs}',
    'apps/*/vite.config.ts',
    ...UNIT_TESTS,
    'tests/e2e/**/*.ts',
];

const config: Linter.LegacyConfig = {
    root: true,
    env: {
        browser: true,
        node: true,
        es2020: true,
    },
    parser: 'vue-eslint-parser',
    parserOptions: {
        parser: {
            js: '@typescript-eslint/parser',
            ts: '@typescript-eslint/parser',
            '<template>': 'espree',
        },
        ecmaVersion: 2020,
        sourceType: 'module',
        ecmaFeatures: {
            jsx: true,
        },
    },
    extends: ['plugin:@typescript-eslint/recommended', 'plugin:vue/base', 'plugin:vue/vue3-recommended', 'prettier'],
    plugins: ['@typescript-eslint'],
    overrides: [
        {
            files: DOCUMENTED_SOURCES,
            rules: {
                '@typescript-eslint/naming-convention': [
                    'error',
                    { selector: ['function', 'method'], format: ['camelCase'] },
                    // Vite 注入的编译期标识符保留双下划线，与 define 配置一致。
                    { selector: 'variable', filter: '^__MICRO_SOURCES__$', format: null },
                    // const 也用于 ref、computed 和组合函数返回值，不能一律要求大写。
                    { selector: 'variable', modifiers: ['const'], format: ['camelCase', 'UPPER_CASE'] },
                    { selector: 'variable', format: ['camelCase'] },
                    { selector: 'parameter', format: ['camelCase'], leadingUnderscore: 'allowSingleOrDouble' },
                    { selector: 'typeLike', format: ['PascalCase'] },
                ],
                'require-jsdoc': [
                    'error',
                    {
                        require: {
                            FunctionDeclaration: true,
                            MethodDefinition: true,
                            ArrowFunctionExpression: true,
                            FunctionExpression: true,
                        },
                    },
                ],
            },
        },
        {
            files: UNIT_TESTS,
            rules: {
                'no-restricted-imports': [
                    'error',
                    {
                        patterns: [
                            { group: ['**/src', '!../src'], message: '测试只可直接读取本包源码，跨包使用公开入口。' },
                        ],
                    },
                ],
            },
        },
        {
            files: ['packages/utils/src/**/*.ts'],
            rules: {
                'no-restricted-imports': [
                    'error',
                    {
                        patterns: [
                            {
                                group: [...FRAMEWORK_IMPORTS, '@prism/*', '@setting/*', '../*'],
                                message: '公共工具只接收数据和回调，不依赖上层应用、组件或状态。',
                            },
                        ],
                    },
                ],
            },
        },
        {
            files: ['apps/*/src/**/*.{ts,tsx,vue}', 'packages/{micro,auth,stores,ui}/src/**/*.{ts,tsx,vue}'],
            rules: {
                'no-restricted-imports': ['error', { patterns: RUNTIME_RESTRICTIONS }],
            },
        },
        {
            files: ['packages/domain/src/**/*.ts'],
            excludedFiles: ['packages/domain/src/vue/**/*.ts'],
            rules: {
                'no-restricted-imports': [
                    'error',
                    { patterns: [...RUNTIME_RESTRICTIONS, ...FRAMEWORK_IMPORTS, '@prism/*', '**/vue', '*.vue'] },
                ],
            },
        },
        {
            files: ['packages/domain/src/vue/**/*.ts'],
            rules: {
                'no-restricted-imports': [
                    'error',
                    { patterns: [...RUNTIME_RESTRICTIONS, '@prism/*', 'ant-design-vue'] },
                ],
            },
        },
        {
            files: ['apps/prism-*/src/**/*.{ts,tsx,vue}'],
            excludedFiles: [
                'apps/prism-library/src/**',
                'apps/prism-*/src/{main.ts,app.vue}',
                'apps/prism-host/src/session/{cache,demo}.ts',
            ],
            rules: {
                'no-restricted-imports': ['error', { patterns: [...RUNTIME_RESTRICTIONS, '@prism/mock'] }],
            },
        },
        {
            files: ['packages/mock/src/**/*.ts'],
            rules: {
                'no-restricted-imports': [
                    'error',
                    { patterns: [...RUNTIME_RESTRICTIONS, '@prism/ui', '@prism/micro', 'ant-design-vue'] },
                ],
            },
        },
        {
            files: [
                'packages/ui/src/**/core/**/*.ts',
                'packages/{request,api}/src/**/*.ts',
                'apps/*/src/{features,pages}/**/model.ts',
            ],
            rules: {
                'no-restricted-imports': [
                    'error',
                    {
                        patterns: [
                            {
                                group: [
                                    ...RUNTIME_RESTRICTIONS,
                                    ...FRAMEWORK_IMPORTS,
                                    '@prism/ui',
                                    '@prism/auth',
                                    '@prism/stores',
                                    '@prism/micro',
                                    '@prism/mock',
                                    '@prism/domain/vue',
                                    '@prism/api',
                                    '@prism/utils/dom',
                                    '@prism/utils/download',
                                    '**/stores',
                                    '**/composables',
                                    '**/components',
                                    '**/router',
                                    '**/view/**',
                                    '*.vue',
                                ],
                                message: '纯逻辑、请求和 API 层不能依赖视图、状态或浏览器专用工具。',
                            },
                        ],
                    },
                ],
            },
        },
    ],
    rules: {
        '@typescript-eslint/ban-ts-comment': 'off',
        '@typescript-eslint/explicit-function-return-type': 'off',
        '@typescript-eslint/no-explicit-any': 'off',
        '@typescript-eslint/no-var-requires': 'off',
        '@typescript-eslint/no-empty-function': 'off',
        '@typescript-eslint/no-use-before-define': 'off',
        '@typescript-eslint/ban-types': 'off',
        '@typescript-eslint/no-non-null-assertion': 'off',
        '@typescript-eslint/explicit-module-boundary-types': 'off',
        '@typescript-eslint/no-unused-vars': 'off',
        'no-var': 'error',
        'no-unused-vars': 'off',
        'no-console': 'off',
        'no-debugger': 'off',
        'no-duplicate-case': 'warn',
        'no-empty': 'warn',
        'no-extra-parens': 'off',
        'no-func-assign': 'warn',
        'no-unreachable': 'warn',
        curly: 'warn',
        'default-case': 'off',
        'dot-notation': 'warn',
        eqeqeq: 'warn',
        'no-else-return': 'warn',
        'no-empty-function': 'off',
        'no-lone-blocks': 'warn',
        'no-multi-spaces': 'warn',
        'no-redeclare': 'off',
        'no-return-assign': 'warn',
        'no-return-await': 'warn',
        'no-self-assign': 'warn',
        'no-self-compare': 'warn',
        'no-useless-catch': 'warn',
        'no-useless-return': 'warn',
        'no-shadow': 'off',
        'no-delete-var': 'off',
        'array-bracket-spacing': 'warn',
        'brace-style': 'warn',
        camelcase: 'off',
        indent: 'off',
        'max-depth': 'warn',
        'max-statements': ['warn', 100],
        'max-nested-callbacks': ['warn', 3],
        'max-params': 'off',
        'max-statements-per-line': ['warn', { max: 1 }],
        'newline-per-chained-call': ['warn', { ignoreChainWithDepth: 3 }],
        'no-lonely-if': 'warn',
        'no-mixed-spaces-and-tabs': 'warn',
        'no-multiple-empty-lines': 'warn',
        'space-before-blocks': 'warn',
        'space-in-parens': 'warn',
        'space-infix-ops': 'warn',
        'space-unary-ops': 'warn',
        'switch-colon-spacing': 'warn',
        'arrow-spacing': 'warn',
        'prefer-const': 'warn',
        'prefer-rest-params': 'warn',
        'no-useless-escape': 'off',
        'no-irregular-whitespace': 'warn',
        'no-prototype-builtins': 'warn',
        'no-fallthrough': 'warn',
        'no-extra-boolean-cast': 'warn',
        'no-case-declarations': 'off',
        'no-async-promise-executor': 'off',
        'vue/comment-directive': 'off',
        'vue/multi-word-component-names': 'off',
        'vue/require-default-prop': 'off',
        'vue/no-unused-components': 'off',
        'vue/prefer-import-from-vue': 'off',
        'vue/no-reserved-component-names': 'off',
        'vue/no-useless-template-attributes': 'off',
        'vue/valid-v-show': 'off',
        'vue/no-dupe-keys': 'off',
    },
    globals: {
        defineProps: 'readonly',
        defineEmits: 'readonly',
        defineExpose: 'readonly',
        withDefaults: 'readonly',
    },
};

export default config;
