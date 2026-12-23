<script setup lang="ts">
import { ref } from 'vue';
import { DatePicker as ADatePicker } from 'ant-design-vue';
import { useI18n, useOverlayOpen } from '@prism/ui';

const { locale } = useI18n();

const departureOpen = useOverlayOpen();
const returnOpen = useOverlayOpen();
const departure = ref<string>();
const returnDate = ref<string>();

/** 出发日期变化时只清除不再合法的返程选择，允许同日往返。 */
function checkReturnDate() {
    if (!departure.value || (returnDate.value && returnDate.value < departure.value)) {
        returnDate.value = undefined;
    }
}
</script>

<template>
    <a-date-picker
        v-model:value="departure"
        v-model:open="departureOpen"
        class="w-full"
        value-format="YYYY-MM-DD"
        :aria-label="locale === 'en' ? 'Departure' : '出发日期'"
        :placeholder="locale === 'en' ? 'Departure' : '出发日期'"
        allow-clear
        @keydown.esc="departureOpen && $event.stopPropagation()"
        @change="checkReturnDate"
    />
    <a-date-picker
        v-model:value="returnDate"
        v-model:open="returnOpen"
        class="w-full"
        value-format="YYYY-MM-DD"
        :disabled="!departure"
        :disabled-date="(day) => !!departure && day.format('YYYY-MM-DD') < departure"
        :aria-label="locale === 'en' ? 'Return' : '返程日期'"
        :placeholder="locale === 'en' ? 'Return' : '返程日期'"
        allow-clear
        @keydown.esc="returnOpen && $event.stopPropagation()"
    />
    <output v-if="departure && returnDate">{{ departure }} → {{ returnDate }}</output>
</template>
