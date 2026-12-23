<script setup lang="ts">
import { computed, onDeactivated, ref, shallowRef, useId } from 'vue';
import { Button as AButton, Checkbox as ACheckbox, Dropdown as ADropdown } from 'ant-design-vue';
import { PrismIcon, useI18n, useLocalizedTitle } from '@prism/ui';

const { locale } = useI18n();
const getLocalizedTitle = useLocalizedTitle();
const panelId = useId();
const triggerRef = shallowRef<{ focus: () => void }>();
const isOpen = ref(false);
const isUnreadOnly = ref(false);
const isStarredOnly = ref(false);
const MESSAGES = [
    { id: 1, title: '排期变更', titleEn: 'Schedule change', isUnread: true, isStarred: false },
    { id: 2, title: '交付日期确认', titleEn: 'Delivery date confirmed', isUnread: true, isStarred: true },
    { id: 3, title: '周报已生成', titleEn: 'Weekly report ready', isUnread: false, isStarred: true },
];
const messages = computed(() =>
    MESSAGES.filter((item) => (!isUnreadOnly.value || item.isUnread) && (!isStarredOnly.value || item.isStarred)),
);

/** 收起已即时生效的筛选并恢复按钮焦点；面板未打开时不拦截外层 Esc。 */
function closeFilters(event: Event) {
    if (!isOpen.value) {
        return;
    }
    event.stopPropagation();
    isOpen.value = false;
    triggerRef.value?.focus();
}

/** 在按钮和面板之间移动时保持打开，Tab 移出后只关闭面板。 */
function handleFilterBlur(event: FocusEvent) {
    if (event.relatedTarget instanceof Node && !(event.currentTarget as HTMLElement).contains(event.relatedTarget)) {
        isOpen.value = false;
    }
}
onDeactivated(() => {
    isOpen.value = false;
});
</script>

<template>
    <div class="grid w-full grid-cols-1 gap-3">
        <div class="flex flex-wrap items-center gap-3">
            <div class="relative" @keydown.esc="closeFilters" @focusout="handleFilterBlur">
                <a-dropdown
                    v-model:open="isOpen"
                    trigger="click"
                    destroy-popup-on-hide
                    :get-popup-container="(trigger) => trigger.parentElement ?? trigger"
                >
                    <a-button
                        ref="triggerRef"
                        class="inline-flex! items-center justify-center gap-2"
                        :aria-expanded="isOpen"
                        :aria-controls="isOpen ? panelId : undefined"
                    >
                        <template #icon><prism-icon name="filter" size="sm" /></template>
                        {{ locale === 'en' ? 'Inbox filters' : '收件箱筛选' }}
                    </a-button>
                    <template #overlay>
                        <div
                            :id="panelId"
                            role="group"
                            :aria-label="locale === 'en' ? 'Inbox filters' : '收件箱筛选'"
                            class="grid w-48 max-w-[calc(100vw-2rem)] gap-3 rounded-(--m-radius-md) bg-(--m-surface) p-3 shadow-(--m-popup-shadow)"
                        >
                            <a-checkbox v-model:checked="isUnreadOnly">{{
                                locale === 'en' ? 'Unread only' : '仅未读'
                            }}</a-checkbox>
                            <a-checkbox v-model:checked="isStarredOnly">{{
                                locale === 'en' ? 'Starred only' : '仅星标'
                            }}</a-checkbox>
                            <a-button size="small" @click="closeFilters">{{
                                locale === 'en' ? 'Done' : '完成'
                            }}</a-button>
                        </div>
                    </template>
                </a-dropdown>
            </div>
            <output class="text-(--m-secondary)"
                >{{ locale === 'en' ? 'Showing' : '显示' }} {{ messages.length }} / {{ MESSAGES.length }}</output
            >
        </div>
        <div v-for="message in messages" :key="message.id" class="flex flex-wrap items-center gap-2">
            <strong>{{ getLocalizedTitle(message) }}</strong>
            <span v-if="message.isUnread" class="text-(--m-primary)">{{ locale === 'en' ? 'Unread' : '未读' }}</span>
            <span v-if="message.isStarred" class="text-(--m-secondary)">{{
                locale === 'en' ? 'Starred' : '星标'
            }}</span>
        </div>
    </div>
</template>
