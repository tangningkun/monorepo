<script setup lang="ts">
import { ref } from 'vue';
import { Checkbox as ACheckbox, Tabs as ATabs, TabPane as ATabPane, Textarea as ATextarea } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
const shouldKeepNotes = ref(true);
const reviewRef = ref<HTMLElement>();

/** 将窄屏溢出菜单挂在当前订单内。 */
function getPopupContainer() {
    return reviewRef.value!;
}
</script>

<template>
    <div ref="reviewRef" class="relative grid w-full grid-cols-1 gap-2">
        <div class="flex flex-wrap items-center justify-between gap-2">
            <strong class="text-(--m-primary)">SO-260875</strong>
            <a-checkbox v-model:checked="shouldKeepNotes">{{ locale === 'en' ? 'Keep notes' : '保留笔记' }}</a-checkbox>
        </div>
        <a-tabs
            type="card"
            default-active-key="notes"
            :destroy-inactive-tab-pane="!shouldKeepNotes"
            :get-popup-container="getPopupContainer"
            :locale="{ dropdownAriaLabel: locale === 'en' ? 'More order details' : '更多订单信息' }"
        >
            <a-tab-pane key="notes" :tab="locale === 'en' ? 'Review notes' : '复核笔记'">
                <a-textarea
                    :rows="2"
                    :aria-label="locale === 'en' ? 'Review notes' : '复核笔记'"
                    :placeholder="locale === 'en' ? 'Check quantities before shipping' : '记录出库前需核对的数量'"
                />
            </a-tab-pane>
            <a-tab-pane key="items" :tab="locale === 'en' ? 'Order items' : '订单明细'">
                <div class="flex flex-wrap gap-4">
                    <span>{{ locale === 'en' ? 'Keyboard' : '键盘' }} × 12</span>
                    <span>{{ locale === 'en' ? 'Mouse' : '鼠标' }} × 16</span>
                </div>
            </a-tab-pane>
        </a-tabs>
    </div>
</template>
