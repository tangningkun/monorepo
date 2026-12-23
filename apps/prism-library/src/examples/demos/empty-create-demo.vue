<script setup lang="ts">
import { ref } from 'vue';
import { Button as AButton, Empty as AEmpty, Input as AInput } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
const draft = ref('');
const listName = ref('');

/** 去除清单名称首尾空白并清空输入框，名称为空时仍显示空状态。 */
function createList() {
    listName.value = draft.value.trim();
    draft.value = '';
}
</script>

<template>
    <a-empty v-if="!listName">
        <template #description
            ><strong>{{ locale === 'en' ? 'Create your first list' : '创建第一个清单' }}</strong></template
        >
        <div class="flex flex-wrap items-center justify-center gap-2">
            <a-input
                v-model:value="draft"
                class="max-w-72"
                :max-length="32"
                :aria-label="locale === 'en' ? 'List name' : '清单名称'"
                :placeholder="locale === 'en' ? 'List name' : '清单名称'"
                @press-enter.prevent="createList"
            />
            <a-button type="primary" :disabled="!draft.trim()" @click="createList">
                {{ locale === 'en' ? 'Create' : '创建' }}
            </a-button>
        </div>
    </a-empty>
    <template v-else>
        <output>{{ locale === 'en' ? 'List:' : '清单：' }} {{ listName }}</output>
        <a-button @click="listName = ''">{{ locale === 'en' ? 'Remove list' : '移除清单' }}</a-button>
    </template>
</template>
