<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { SysUiSelect, SysUiSwitch, useI18n, type Option, type OptionKey } from '@prism/ui';

const rooms: Option[] = [
    { value: 'a', label: '一号会议室', labelEn: 'Room A' },
    { value: 'b', label: '二号会议室', labelEn: 'Room B' },
    { value: 'c', label: '三号会议室', labelEn: 'Room C' },
];
const { locale } = useI18n();
const afternoon = ref(false);
const available = ref(rooms.slice(0, 2));
const room = ref<OptionKey | null>(null);
const loading = ref(false);
let timer: ReturnType<typeof setTimeout>;

function refreshRooms() {
    clearTimeout(timer);
    room.value = null;
    loading.value = true;
    timer = setTimeout(() => {
        available.value = afternoon.value ? rooms.slice(1) : rooms.slice(0, 2);
        loading.value = false;
    }, 1200);
}

onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
    <sys-ui-switch v-model="afternoon" @change="refreshRooms">{{
        locale === 'en' ? 'Afternoon' : '下午场'
    }}</sys-ui-switch>
    <sys-ui-select
        v-model="room"
        :loading="loading"
        :options="available"
        :aria-label="locale === 'en' ? 'Available rooms' : '空闲会议室'"
        :placeholder="locale === 'en' ? 'Choose a room' : '选择会议室'"
    />
    <output>
        <template v-if="loading">{{ locale === 'en' ? 'Checking availability…' : '查询空闲会议室…' }}</template>
        <template v-else>{{ afternoon ? '14:00–15:00' : '09:00–10:00' }}</template>
    </output>
</template>
