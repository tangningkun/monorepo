<script setup lang="ts">
import { ref } from 'vue';
import { SysUiButton, SysUiIcon, SysUiInput, useI18n } from '@prism/ui';

const { locale } = useI18n();
const voucher = ref('PRISM-25');
const visible = ref(false);
</script>

<template>
    <sys-ui-input
        v-model="voucher"
        :type="visible ? 'text' : 'password'"
        :aria-label="locale === 'en' ? 'Voucher code' : '兑换码'"
        :placeholder="locale === 'en' ? 'Enter a voucher code' : '输入兑换码'"
        autocomplete="off"
    >
        <template #suffix>
            <sys-ui-button size="sm" variant="text" @click="visible = !visible">
                <template #icon><sys-ui-icon :name="visible ? 'hidden' : 'eye'" size="xs" /></template>
                <template v-if="visible">{{ locale === 'en' ? 'Hide' : '隐藏' }}</template>
                <template v-else>{{ locale === 'en' ? 'Show' : '显示' }}</template>
            </sys-ui-button>
        </template>
    </sys-ui-input>
</template>
