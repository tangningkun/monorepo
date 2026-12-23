import { computed, onBeforeUnmount, onMounted, shallowRef } from 'vue';
import { theme as antTheme } from 'ant-design-vue';
import zhCN from 'ant-design-vue/es/locale/zh_CN';
import enUS from 'ant-design-vue/es/locale/en_US';
import 'dayjs/locale/zh-cn';
import { useI18n } from '../locales';
import { fontSize, theme } from './index';

/** 嵌入应用不共享宿主的 Vue 实例，从文档读取宿主已应用的主题和字号。 */
function readHostTheme() {
    const root = document.documentElement;
    return {
        dark: root.dataset.prismMode === 'dark',
        colorPrimary: root.style.getPropertyValue('--m-solid') || theme.value.accent.color,
        fontSize: parseFloat(root.style.getPropertyValue('--m-font-base')) * 16 || fontSize.value,
    };
}
/** 在应用入口的 setup 中调用，返回 Ant ConfigProvider 的响应式配置；仅嵌入模式订阅宿主主题。 */
export function useAntConfig(embedded = false) {
    const { locale } = useI18n();
    const hostTheme = shallowRef(embedded ? readHostTheme() : undefined);
    let observer: MutationObserver | undefined;
    onMounted(() => {
        if (embedded) {
            observer = new MutationObserver(() => (hostTheme.value = readHostTheme()));
            observer.observe(document.documentElement, { attributeFilter: ['style', 'data-prism-mode'] });
        }
    });
    onBeforeUnmount(() => observer?.disconnect());
    return computed(() => {
        const { dark, ...token } = hostTheme.value ?? {
            dark: theme.value.mode === 'dark',
            colorPrimary: theme.value.accent.color,
            fontSize: fontSize.value,
        };
        // 小号控件至少容纳 Ant 的正文行高和上下边框，不改变日期面板的单元格宽度。
        const controlHeightSM = Math.max(24, token.fontSize + 10);
        return {
            theme: {
                token,
                components: { Button: { controlHeightSM }, Select: { controlHeightSM } },
                algorithm: dark ? antTheme.darkAlgorithm : antTheme.defaultAlgorithm,
            },
            locale: locale.value === 'en' ? enUS : zhCN,
            autoInsertSpaceInButton: false,
        };
    });
}
