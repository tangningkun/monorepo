<script setup lang="ts">
import { ref } from 'vue';
import { Button as AButton, InputNumber as AInputNumber } from 'ant-design-vue';
import { PrismIcon, useI18n } from '@prism/ui';

const { locale } = useI18n();
const discount = ref<number | undefined>(15);
const rejected = ref('');
const draft = ref<string>();

/** 提交 0–100 的折扣百分数；空输入清除折扣，无效输入保留上次有效值。 */
function commit() {
    if (draft.value === undefined) {
        return;
    }
    const text = draft.value.trim();
    draft.value = undefined;
    if (!text) {
        clear();
    } else if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text) || Number(text) < 0 || Number(text) > 100) {
        rejected.value = text;
    } else {
        discount.value = Number(text);
    }
}

/** 同时清除草稿和拒绝记录，将未设置折扣与零折扣区分开。 */
function clear() {
    discount.value = undefined;
    draft.value = undefined;
    rejected.value = '';
}
</script>

<template>
    <a-input-number
        class="w-48"
        :value="discount ?? ''"
        :min="0"
        :max="100"
        :aria-label="locale === 'en' ? 'Discount percentage' : '优惠百分比'"
        placeholder="0–100"
        @input="draft = $event"
        @blur="commit"
        @press-enter="commit"
        @step="
            draft = undefined;
            discount = Number($event);
        "
    >
        <template #addonAfter>%</template>
    </a-input-number>
    <a-button
        type="text"
        size="small"
        :aria-label="locale === 'en' ? 'Clear number' : '清空数字'"
        @mousedown.prevent
        @click="clear"
    >
        <template #icon><prism-icon name="close" size="sm" /></template>
    </a-button>
    <output>{{ locale === 'en' ? 'Applied discount:' : '生效优惠：' }} {{ discount ?? 0 }}%</output>
    <output v-if="rejected"
        >{{ locale === 'en' ? 'Last rejected entry:' : '上次被拒绝的输入：' }} {{ rejected }}</output
    >
</template>
