<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import { Breadcrumb as ABreadcrumb, BreadcrumbItem as ABreadcrumbItem, Button as AButton } from 'ant-design-vue';
import { PrismIcon, useI18n, useLocalizedTitle } from '@prism/ui';

interface Folder {
    id: string;
    title: string;
    titleEn: string;
    folders?: Folder[];
    files?: string[];
}

const { locale } = useI18n();
const getLocalizedTitle = useLocalizedTitle();
const LOGOS: Folder = { id: 'logos', title: '标志', titleEn: 'Logos', files: ['Prism.svg', 'Prism-dark.svg'] };
const DESIGN: Folder = {
    id: 'design',
    title: '设计资料',
    titleEn: 'Design',
    folders: [LOGOS, { id: 'posters', title: '海报', titleEn: 'Posters', files: ['Launch.pdf'] }],
};
const ROOT: Folder = { id: 'team', title: '团队空间', titleEn: 'Team space', folders: [DESIGN] };
const trail = ref([ROOT, DESIGN, LOGOS]);
const currentFolder = computed(() => trail.value[trail.value.length - 1]);
const currentRef = ref<HTMLElement>();

/** 进入子目录或返回祖先目录后，将焦点移到新路径末尾，避免原按钮消失后丢失焦点。 */
async function openFolder(path: Folder[]) {
    trail.value = path;
    await nextTick();
    currentRef.value?.focus({ preventScroll: true });
}
</script>

<template>
    <div class="grid w-full grid-cols-1 gap-3">
        <a-breadcrumb :aria-label="locale === 'en' ? 'Folder path' : '文件夹路径'">
            <a-breadcrumb-item v-for="(folder, index) in trail.slice(0, -1)" :key="folder.id">
                <a-button type="link" size="small" @click="openFolder(trail.slice(0, index + 1))">{{
                    getLocalizedTitle(folder)
                }}</a-button>
            </a-breadcrumb-item>
            <a-breadcrumb-item>
                <span ref="currentRef" tabindex="-1" aria-current="location">{{
                    getLocalizedTitle(currentFolder)
                }}</span>
            </a-breadcrumb-item>
        </a-breadcrumb>
        <div class="flex flex-wrap items-center gap-3 rounded-(--m-radius-md) bg-(--m-bg) p-3">
            <a-button
                v-for="folder in currentFolder.folders"
                :key="folder.id"
                class="inline-flex! items-center justify-center gap-2"
                @click="openFolder([...trail, folder])"
            >
                <template #icon><prism-icon name="folder" size="sm" /></template>
                {{ getLocalizedTitle(folder) }}
            </a-button>
            <span v-for="file in currentFolder.files" :key="file" class="inline-flex items-center gap-2">
                <prism-icon name="file-text" size="sm" />{{ file }}
            </span>
        </div>
    </div>
</template>
