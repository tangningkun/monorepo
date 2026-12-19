<script setup lang="ts">
import { computed, ref } from 'vue';
import { SysUiCheckbox, useI18n } from '@prism/ui';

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
    <sys-ui-checkbox
        v-for="workshop in workshops"
        :key="workshop.title"
        v-model="workshop.chosen"
        :disabled="!workshop.chosen && count >= limit"
    >
        {{ locale === 'en' ? workshop.titleEn : workshop.title }}
    </sys-ui-checkbox>
    <output>{{ locale === 'en' ? 'Workshops selected:' : '已选工作坊：' }} {{ count }}/{{ limit }}</output>
</template>
