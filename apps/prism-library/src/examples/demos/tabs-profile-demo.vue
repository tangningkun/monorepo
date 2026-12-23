<script setup lang="ts">
import { ref } from 'vue';
import { Tabs as ATabs, TabPane as ATabPane, Checkbox as ACheckbox } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
const activeKey = ref('profile');
const isSubscribed = ref(false);
const detailsRef = ref<HTMLElement>();

/** 缩小窗口时将溢出页签菜单限制在当前资料区。 */
function getPopupContainer() {
    return detailsRef.value!;
}

/** 左右键只移动可用页签的焦点，激活仍交给 Ant 的 Enter 和空格键。 */
function handleTabKeydown(event: KeyboardEvent) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
        return;
    }
    const tabs = Array.from(
        (event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[role="tab"]:not([aria-disabled="true"])'),
    );
    const index = tabs.indexOf(event.target as HTMLElement);
    if (index < 0) {
        return;
    }
    event.preventDefault();
    const step = event.key === 'ArrowRight' ? 1 : -1;
    tabs[(index + step + tabs.length) % tabs.length].focus();
}
</script>

<template>
    <div ref="detailsRef" class="relative w-full" @keydown="handleTabKeydown">
        <a-tabs
            v-model:active-key="activeKey"
            :tab-bar-gutter="16"
            :get-popup-container="getPopupContainer"
            :locale="{ dropdownAriaLabel: locale === 'en' ? 'More sections' : '更多分区' }"
        >
            <a-tab-pane key="profile" :tab="locale === 'en' ? 'Profile' : '基本资料'">
                <div class="flex flex-wrap items-center gap-3">
                    <strong>{{ locale === 'en' ? 'Lin · Product' : '林溪 · 产品组' }}</strong>
                    <output class="text-(--m-secondary)">
                        {{ locale === 'en' ? 'Weekly digest' : '每周摘要' }} ·
                        <template v-if="isSubscribed">{{ locale === 'en' ? 'Subscribed' : '已订阅' }}</template>
                        <template v-else>{{ locale === 'en' ? 'Off' : '未订阅' }}</template>
                    </output>
                </div>
            </a-tab-pane>
            <a-tab-pane key="audit" disabled :tab="locale === 'en' ? 'Audit log' : '审计记录'" />
            <a-tab-pane key="notifications" :tab="locale === 'en' ? 'Notifications' : '通知设置'">
                <a-checkbox v-model:checked="isSubscribed">{{
                    locale === 'en' ? 'Email me a weekly digest' : '通过邮件接收每周摘要'
                }}</a-checkbox>
            </a-tab-pane>
        </a-tabs>
    </div>
</template>
