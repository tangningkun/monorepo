<script setup lang="ts">
import { ref, useId } from 'vue';
import { Button as AButton, Input as AInput } from 'ant-design-vue';
import { PrismIcon, useI18n } from '@prism/ui';

const { locale } = useI18n();
const voucherId = useId();
const voucher = ref('PRISM-25');
const visible = ref(false);
</script>

<template>
    <a-input
        :id="voucherId"
        v-model:value="voucher"
        :type="visible ? 'text' : 'password'"
        :aria-label="locale === 'en' ? 'Voucher code' : '兑换码'"
        :placeholder="locale === 'en' ? 'Enter a voucher code' : '输入兑换码'"
        autocomplete="off"
    >
        <template #suffix>
            <a-button
                size="small"
                type="text"
                :aria-controls="voucherId"
                :aria-pressed="visible"
                :aria-label="locale === 'en' ? 'Show voucher code' : '显示兑换码'"
                @click="visible = !visible"
            >
                <template #icon><prism-icon :name="visible ? 'hidden' : 'eye'" size="xs" /></template>
                <template v-if="visible">{{ locale === 'en' ? 'Hide' : '隐藏' }}</template>
                <template v-else>{{ locale === 'en' ? 'Show' : '显示' }}</template>
            </a-button>
        </template>
    </a-input>
</template>
