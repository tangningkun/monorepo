<script setup lang="ts">
import { computed, ref } from 'vue';
import { Checkbox as ACheckbox } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
const limit = 2;
const workshops = ref([
    { title: '排版', titleEn: 'Typography', chosen: true },
    { title: '插画', titleEn: 'Illustration', chosen: false },
    { title: '摄影', titleEn: 'Photography', chosen: false },
]);
const count = computed(() => workshops.value.filter((workshop) => workshop.chosen).length);
</script>

<template>
    <a-checkbox
        v-for="workshop in workshops"
        :key="workshop.title"
        v-model:checked="workshop.chosen"
        :disabled="!workshop.chosen && count >= limit"
    >
        {{ locale === 'en' ? workshop.titleEn : workshop.title }}
    </a-checkbox>
    <output>{{ locale === 'en' ? 'Workshops selected:' : '已选工作坊：' }} {{ count }}/{{ limit }}</output>
</template>
