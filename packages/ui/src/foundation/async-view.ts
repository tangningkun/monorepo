import { defineAsyncComponent, defineComponent, h, type AsyncComponentLoader, type Component } from 'vue';
import { useI18n } from '../locales';

const feedback = defineComponent({
    props: { error: Error },
    /** 弹层内就地显示加载状态；分包失效时提示刷新，不自动重载并丢弃当前草稿。 */
    setup(props) {
        const { t } = useI18n();
        return () =>
            h(
                'span',
                { role: props.error ? 'alert' : 'status', class: 'block rounded-(--m-radius-sm) bg-(--m-surface) p-2' },
                t(props.error ? 'ui.loadFailed' : 'ui.loading'),
            );
    },
});

/** 首次渲染才加载视图，统一提供双语反馈，保留原组件的属性、事件和插槽类型。 */
export function defineAsyncView<T extends Component>(loader: AsyncComponentLoader<T>) {
    return defineAsyncComponent({ loader, delay: 0, loadingComponent: feedback, errorComponent: feedback });
}
