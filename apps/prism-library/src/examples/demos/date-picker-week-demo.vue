<script setup lang="ts">
import { ref } from 'vue';
import { SysUiButton, SysUiDatePicker, useI18n, type DateValue } from '@prism/ui';

const { locale } = useI18n();
const period = ref<DateValue>(null);

function chooseWeek(start: string, close: () => void) {
    const end = new Date(`${start}T00:00:00Z`);
    end.setUTCDate(end.getUTCDate() + 6);
    period.value = [start, end.toISOString().slice(0, 10)];
    close();
}
</script>

<template>
    <sys-ui-date-picker
        v-model="period"
        range
        clearable
        :aria-label="locale === 'en' ? 'Reporting period' : '报表周期'"
        :placeholder="locale === 'en' ? 'Reporting period' : '报表周期'"
    >
        <template #footer="{ start, today, close }">
            <div class="m-panel-heading">
                <sys-ui-button
                    size="sm"
                    :disabled="!!start && start > '9999-12-25'"
                    @click="chooseWeek(start ?? today, close)"
                >
                    <template v-if="start">{{ locale === 'en' ? '7 days from start' : '从起点算 7 天' }}</template>
                    <template v-else>{{ locale === 'en' ? '7 days from today' : '从今天算 7 天' }}</template>
                </sys-ui-button>
                <sys-ui-button size="sm" variant="text" @click="close()">{{
                    locale === 'en' ? 'Cancel' : '取消'
                }}</sys-ui-button>
            </div>
        </template>
    </sys-ui-date-picker>
    <output v-if="period">{{ period[0] }} – {{ period[1] }}</output>
</template>
