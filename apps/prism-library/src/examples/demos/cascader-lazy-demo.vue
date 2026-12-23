<script setup lang="ts">
import { ref, onBeforeUnmount } from 'vue';
import { Cascader as ACascader, type CascaderProps } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();

const buildings = ref<CascaderProps['options']>([
    { isLeaf: false, value: 'A', label: 'A 座', labelEn: 'Building A' },
    { isLeaf: false, value: 'B', label: 'B 座', labelEn: 'Building B' },
]);
const destination = ref<(string | number)[]>([]);
const requests = ref(0);

let timer: ReturnType<typeof setTimeout>;
let pending: string | number | undefined;
/** 切换楼栋或卸载时终止加载，清除旧分支的等待状态。 */
function cancel() {
    clearTimeout(timer);
    const building = buildings.value?.find((option) => option.value === pending);
    if (building) {
        building.children = [];
    }
    pending = undefined;
}
/** 展开楼栋时惰性加载房间，跳过同一楼栋的在途请求和已有结果。 */
const loadRooms: CascaderProps['loadData'] = ([building]) => {
    if (building.value === pending) {
        return;
    }
    cancel();
    if (building.children?.length) {
        return;
    }
    building.children = undefined;
    pending = building.value ?? undefined;
    requests.value++;
    timer = setTimeout(() => {
        const numbers = building.value === 'A' ? [101, 102] : [201, 202];
        building.children = numbers.map((number) => {
            const label = building.value + '-' + number;
            return { value: number, label, labelEn: label, isLeaf: true };
        });
        buildings.value = [...(buildings.value ?? [])];
        pending = undefined;
    }, 900);
};
onBeforeUnmount(cancel);
</script>

<template>
    <a-cascader
        v-model:value="destination"
        class="w-full"
        :field-names="{ label: locale === 'en' ? 'labelEn' : 'label' }"
        :options="buildings"
        :load-data="loadRooms"
        :aria-label="locale === 'en' ? 'Meeting room' : '会议室'"
        :placeholder="locale === 'en' ? 'Building and room' : '选择楼栋和房间'"
        allow-clear
        @dropdown-visible-change="(open) => !open && cancel()"
    />
    <output>{{ locale === 'en' ? 'Room requests:' : '房间请求次数：' }} {{ requests }}</output>
</template>
