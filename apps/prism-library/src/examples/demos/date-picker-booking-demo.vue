<script setup lang="ts">
import { localDay, moveDay } from '@prism/utils';
import { computed, onActivated, ref, useId } from 'vue';
import { DatePicker as ADatePicker } from 'ant-design-vue';
import { useI18n, useOverlayOpen } from '@prism/ui';

const { locale } = useI18n();
const fieldId = useId();

const open = useOverlayOpen();
const appointment = ref<string>();
const firstDay = ref(localDay(new Date()));
const lastDay = computed(() => moveDay(firstDay.value, 13));
const expired = ref(false);

/** 在面板打开或页面恢复时按本地日历刷新预约范围，并清理已过期的选择。 */
function refreshLimits() {
    firstDay.value = localDay(new Date());
    if (appointment.value && (appointment.value < firstDay.value || appointment.value > lastDay.value)) {
        appointment.value = undefined;
        expired.value = true;
    }
}

/** 展开前更新日期约束；关闭不改变已选日期。 */
function changeOpen(next: boolean) {
    if (next) {
        refreshLimits();
    }
    open.value = next;
}

onActivated(refreshLimits);
</script>

<template>
    <label :for="fieldId" class="sr-only">{{ locale === 'en' ? 'Appointment date' : '预约日期' }}</label>
    <a-date-picker
        :id="fieldId"
        v-model:value="appointment"
        :open="open"
        class="w-full"
        value-format="YYYY-MM-DD"
        :disabled-date="(day) => day.format('YYYY-MM-DD') < firstDay || day.format('YYYY-MM-DD') > lastDay"
        :placeholder="locale === 'en' ? 'Book an appointment' : '选择预约日期'"
        allow-clear
        @update:open="changeOpen"
        @change="expired = false"
        @keydown.esc="open && $event.stopPropagation()"
    />
    <output>{{ locale === 'en' ? 'Available:' : '可预约：' }} {{ firstDay }} – {{ lastDay }}</output>
    <p v-if="expired" role="status">
        {{
            locale === 'en'
                ? 'The previous date is no longer available. Choose another date.'
                : '原预约日期已不可用，请重新选择。'
        }}
    </p>
</template>
