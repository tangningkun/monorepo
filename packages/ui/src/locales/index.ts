import { watch, type App } from 'vue';
import { createI18n, useI18n } from 'vue-i18n';
import { uiMessages } from './messages';
import type { Option, OptionKey } from '../core/types';

export { useI18n };
export const languages = { 'zh-CN': '简体中文', en: 'English' } as const;
export type Locale = keyof typeof languages;
type Dictionary = { [key: string]: string | Dictionary };
export type AppMessages = Record<Locale, Dictionary>;
export interface LocaleBridge {
    current(): string;
    subscribe(listener: (locale: string) => void): () => void;
}

const localeKey = 'prism:locale';
/** 将宿主或本地偏好映射到支持的语言，未知值回退到简体中文。 */
export function resolveLocale(value: string | null): Locale {
    return value === 'en' ? 'en' : 'zh-CN';
}

/** 每个挂载实例都有自己的 Composer。跨运行时只传语言代码，不能直接传 Vue 的 ref 或插件。 */
export function installI18n(
    app: App,
    messages?: AppMessages,
    host?: { locale?: LocaleBridge },
): LocaleBridge & { dispose: () => void } {
    const source = host?.locale;
    const i18n = createI18n({
        legacy: false,
        locale: resolveLocale(source?.current() ?? localStorage.getItem(localeKey)),
        fallbackLocale: 'zh-CN',
        messages: {
            'zh-CN': { ...messages?.['zh-CN'], ui: uiMessages['zh-CN'] },
            en: { ...messages?.en, ui: uiMessages.en },
        },
    });
    app.use(i18n);
    const { locale } = i18n.global;
    let unsubscribe: (() => void) | undefined;
    // 只有文档所有者能写入偏好。旧宿主没有语言桥时，子应用只读取初始值。
    if (!host) {
        unsubscribe = watch(
            locale,
            (value) => {
                document.documentElement.lang = value;
                localStorage.setItem(localeKey, value);
            },
            { immediate: true, flush: 'sync' },
        );
    } else if (source) {
        unsubscribe = source.subscribe((value) => {
            locale.value = resolveLocale(value);
        });
    }
    if (unsubscribe) {
        app.onUnmount(unsubscribe);
    }
    return {
        /** 返回供新挂载实例初始化的语言代码。 */
        current: () => locale.value,
        /** 同步广播切换结果，返回解除监听的函数。 */
        subscribe: (listener) => watch(locale, (value) => listener(value), { flush: 'sync' }),
        /** 卸载实例时断开语言桥并释放该实例的翻译资源。 */
        dispose() {
            unsubscribe?.();
            i18n.dispose();
        },
    };
}

/** 只在渲染和搜索时解析标签，避免切换语言重建选项树、清空异步加载缓存。 */
export function useOptionLabel() {
    const { locale } = useI18n();
    return (option: Option | undefined, fallback: OptionKey = '') => {
        if (!option) {
            return String(fallback);
        }
        return locale.value === 'en' ? (option.labelEn ?? option.label) : option.label;
    };
}

/** 清单和通知属于双语数据而非消息模板，按原文展示，不编译动态内容。 */
export function useLocalizedTitle() {
    const { locale } = useI18n();
    return (item: { title: string; titleEn?: string }) =>
        locale.value === 'en' && item.titleEn ? item.titleEn : item.title;
}
