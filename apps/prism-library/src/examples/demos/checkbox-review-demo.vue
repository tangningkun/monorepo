<script setup lang="ts">
import { ref } from 'vue';
import { SysUiButton, SysUiCheckbox, useI18n } from '@prism/ui';

const { locale } = useI18n();
const reviewed = ref(false);
const submitted = ref(false);

function restart() {
    reviewed.value = false;
    submitted.value = false;
}
</script>

<template>
    <sys-ui-checkbox v-model="reviewed" :readonly="submitted">
        {{ locale === 'en' ? 'I checked the order details' : '我已核对订单信息' }}
    </sys-ui-checkbox>
    <sys-ui-button v-if="!submitted" variant="primary" :disabled="!reviewed" @click="submitted = true">
        {{ locale === 'en' ? 'Submit order' : '提交订单' }}
    </sys-ui-button>
    <template v-else>
        <output>{{ locale === 'en' ? 'Order submitted' : '订单已提交' }}</output>
        <sys-ui-button @click="restart">{{ locale === 'en' ? 'New order' : '新订单' }}</sys-ui-button>
    </template>
</template>
