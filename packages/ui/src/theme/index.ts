import { nextTick, shallowRef } from 'vue';

export const accents = [
    { id: 'blue', name: '蓝色', color: '#3662f5' },
    { id: 'purple', name: '紫色', color: '#7946e5' },
    { id: 'teal', name: '青绿', color: '#008578' },
    { id: 'orange', name: '橙色', color: '#d45916' },
    { id: 'rose', name: '玫红', color: '#d73675' },
];

export type Mode = 'light' | 'dark';
const modeKey = 'mortal:mode';
const accentKey = 'mortal:accent';
const fontKey = 'prism:font-size';
export const fontSizes = { small: 13, normal: 14, large: 16, extra: 18 } as const;
export const fontSize = shallowRef<number>(fontSizes.normal);

/** 校验已保存的像素字号，缺失或不在候选范围时使用标准字号。 */
export function resolveFontSize(value: string | null) {
    return Object.values(fontSizes).find((size) => String(size) === value) ?? fontSizes.normal;
}

/** 保留浏览器根字号与缩放能力，仅调整应用的排版基准，不改写布局断点。 */
function applyFontSize(value: string | null) {
    fontSize.value = resolveFontSize(value);
    document.documentElement.style.setProperty('--m-font-base', `${fontSize.value / 16}rem`);
}

/** 应用并保存用户选择的字号，非法值回落到标准字号。 */
export function changeFontSize(value: number | string) {
    applyFontSize(String(value));
    localStorage.setItem(fontKey, String(fontSize.value));
}

/** 从偏好生成主题；未指定模式时跟随系统，无效强调色使用默认色。 */
export function resolveTheme(mode: string | null, accent: string | null, prefersDark: boolean) {
    const dark = mode === 'dark' || (mode !== 'light' && prefersDark);
    return {
        mode: dark ? ('dark' as const) : ('light' as const),
        accent: accents.find((item) => item.color === accent) ?? accents[0],
    };
}

export const theme = shallowRef(resolveTheme(null, null, false));

/** 同步主题状态和文档根变量，供嵌入应用读取。 */
function apply(next: typeof theme.value) {
    theme.value = next;
    const root = document.documentElement;
    root.dataset.prismMode = next.mode;
    root.style.setProperty('--m-solid', next.accent.color);
}

/** 由文档所有者在启动时恢复明暗、强调色和字号偏好。 */
export function initTheme() {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    apply(resolveTheme(localStorage.getItem(modeKey), localStorage.getItem(accentKey), prefersDark));
    applyFontSize(localStorage.getItem(fontKey));
}

/** 应用并持久化模式和校验后的强调色，不重建挂载实例。 */
export function changeTheme(mode: Mode, color: string) {
    const next = resolveTheme(mode, color, false);
    apply(next);
    localStorage.setItem(modeKey, mode);
    localStorage.setItem(accentKey, next.accent.color);
}

let modeTransition: ViewTransition | undefined;

/** 点击工具栏按钮或使用键盘操作设置开关时，从控件中心展开新主题。 */
export function toggleThemeMode(event?: MouseEvent) {
    /** 保留当前强调色，仅切换明暗模式。 */
    function switchMode() {
        const { mode, accent } = theme.value;
        changeTheme(mode === 'dark' ? 'light' : 'dark', accent.color);
    }

    if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        switchMode();
        return;
    }

    const root = document.documentElement;
    const trigger = event?.currentTarget instanceof Element ? event.currentTarget : document.activeElement;
    const rect = trigger?.getBoundingClientRect();
    const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const y = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    const transition = document.startViewTransition(() => {
        root.dataset.prismModeTransition = '';
        root.style.setProperty('--m-theme-origin', `${x}px ${y}px`);
        root.style.setProperty('--m-theme-radius', `${Math.ceil(radius)}px`);
        switchMode();
        return nextTick();
    });
    modeTransition = transition;

    // 连续切换时，浏览器会拒绝上一次过渡的 ready，仍需等 finished 后再清理。
    void Promise.allSettled([transition.ready, transition.finished]).then(() => {
        if (modeTransition === transition) {
            modeTransition = undefined;
            delete root.dataset.prismModeTransition;
            root.style.removeProperty('--m-theme-origin');
            root.style.removeProperty('--m-theme-radius');
        }
    });
}
