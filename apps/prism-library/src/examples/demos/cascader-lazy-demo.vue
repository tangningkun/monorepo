<script setup lang="ts">
import { ref } from 'vue';
import { SysUiCascader, useI18n, type LoadChildren, type Option, type OptionKey } from '@prism/ui';

const buildings: Option[] = [
    { value: 'A', label: 'A 座', labelEn: 'Building A' },
    { value: 'B', label: 'B 座', labelEn: 'Building B' },
];
const { locale } = useI18n();
const destination = ref<OptionKey[]>([]);
const requests = ref(0);

const loadRooms: LoadChildren = (building, signal) => {
    requests.value++;
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
            const numbers = building.value === 'A' ? [101, 102] : [201, 202];
            resolve(numbers.map((number) => ({ value: number, label: `${building.value}-${number}`, leaf: true })));
        }, 900);
        signal.addEventListener(
            'abort',
            () => {
                clearTimeout(timer);
                reject(signal.reason);
            },
            { once: true },
        );
    });
};
</script>

<template>
    <sys-ui-cascader
        v-model="destination"
        :options="buildings"
        :load-children="loadRooms"
        :aria-label="locale === 'en' ? 'Meeting room' : '会议室'"
        :placeholder="locale === 'en' ? 'Building and room' : '选择楼栋和房间'"
        clearable
    />
    <output>{{ locale === 'en' ? 'Room requests:' : '房间请求次数：' }} {{ requests }}</output>
</template>
