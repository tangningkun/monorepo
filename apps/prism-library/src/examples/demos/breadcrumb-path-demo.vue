<script setup lang="ts">
import { ref, useId } from 'vue';
import { Breadcrumb as ABreadcrumb, BreadcrumbItem as ABreadcrumbItem, Button as AButton } from 'ant-design-vue';
import { PrismIcon, useI18n, useLocalizedTitle } from '@prism/ui';

const { locale } = useI18n();
const getLocalizedTitle = useLocalizedTitle();
const pathId = useId();
const isExpanded = ref(false);
const DIRECTORIES = [
    { id: 'delivery', title: '项目交付', titleEn: 'Project delivery' },
    { id: 'east', title: '华东区域', titleEn: 'East region' },
    { id: 'review', title: '年度验收与回访记录', titleEn: 'Annual acceptance and follow-up' },
];
</script>

<template>
    <div class="grid w-full grid-cols-1 justify-items-start gap-3">
        <a-breadcrumb :id="pathId" class="max-w-full" :aria-label="locale === 'en' ? 'Archive location' : '归档位置'">
            <template #separator><prism-icon name="right" class="inline-block! align-middle" size="sm" /></template>
            <a-breadcrumb-item>{{ locale === 'en' ? 'Archive' : '归档库' }}</a-breadcrumb-item>
            <a-breadcrumb-item v-if="!isExpanded">…</a-breadcrumb-item>
            <a-breadcrumb-item v-for="folder in isExpanded ? DIRECTORIES : []" :key="folder.id">
                {{ getLocalizedTitle(folder) }}
            </a-breadcrumb-item>
            <a-breadcrumb-item class="min-w-0 max-w-full wrap-anywhere" aria-current="location">
                {{
                    locale === 'en' ? 'Acceptance' : '验收报告'
                }}_PRISM_20261222_EastRegion_CustomerSuccess_Signed_v12.pdf
            </a-breadcrumb-item>
        </a-breadcrumb>
        <a-button size="small" :aria-expanded="isExpanded" :aria-controls="pathId" @click="isExpanded = !isExpanded">
            <template v-if="isExpanded">{{ locale === 'en' ? 'Collapse path' : '收起路径' }}</template>
            <template v-else>{{ locale === 'en' ? 'Show 3 folders' : '展开 3 级目录' }}</template>
        </a-button>
    </div>
</template>
