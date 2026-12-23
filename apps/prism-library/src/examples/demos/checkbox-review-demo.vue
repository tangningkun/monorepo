<script setup lang="ts">
import { ref } from 'vue';
import { Button as AButton, Checkbox as ACheckbox } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
const reviewed = ref(false);
const submitted = ref(false);

/** 开始新订单时重置核对和提交状态。 */
function restart() {
    reviewed.value = false;
    submitted.value = false;
}
</script>

<template>
    <a-checkbox v-model:checked="reviewed" :disabled="submitted">
        {{ locale === 'en' ? 'I checked the order details' : '我已核对订单信息' }}
    </a-checkbox>
    <a-button v-if="!submitted" type="primary" :disabled="!reviewed" @click="submitted = true">
        {{ locale === 'en' ? 'Submit order' : '提交订单' }}
    </a-button>
    <template v-else>
        <output>{{ locale === 'en' ? 'Order submitted' : '订单已提交' }}</output>
        <a-button @click="restart">{{ locale === 'en' ? 'New order' : '新订单' }}</a-button>
    </template>
</template>
