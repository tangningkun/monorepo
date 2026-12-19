<script setup lang="ts">
import { ref } from 'vue';
import { SysUiDatePicker, useI18n } from '@prism/ui';

const { locale } = useI18n();
const departure = ref<string | null>(null);
const returnDate = ref<string | null>(null);

function checkReturnDate() {
    if (!departure.value || (returnDate.value && returnDate.value < departure.value)) {
        returnDate.value = null;
    }
}
</script>

<template>
    <sys-ui-date-picker
        v-model="departure"
        :aria-label="locale === 'en' ? 'Departure' : '出发日期'"
        :placeholder="locale === 'en' ? 'Departure' : '出发日期'"
        clearable
        @change="checkReturnDate"
    />
    <sys-ui-date-picker
        v-model="returnDate"
        :disabled="!departure"
        :min="departure ?? undefined"
        :aria-label="locale === 'en' ? 'Return' : '返程日期'"
        :placeholder="locale === 'en' ? 'Return' : '返程日期'"
        clearable
    />
    <output v-if="departure && returnDate">{{ departure }} → {{ returnDate }}</output>
</template>
