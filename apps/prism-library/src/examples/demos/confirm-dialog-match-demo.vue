<script setup lang="ts">
import { ref } from 'vue';
import { Button as AButton, Input as AInput, Modal as AModal } from 'ant-design-vue';
import { useI18n, useOverlayOpen } from '@prism/ui';

const { locale } = useI18n();
const project = 'Prism';
const open = useOverlayOpen();
const typedName = ref('');
const archived = ref(false);

const invalid = ref(false);
/** 仅在输入与项目名完全匹配时确认归档，否则保留对话框供修正。 */
function checkName() {
    if (typedName.value.trim() !== project) {
        invalid.value = true;
        return;
    }
    archived.value = true;
    open.value = false;
}

/** 每次请求归档都重新确认名称，不复用上次输入或校验错误。 */
function requestArchive() {
    typedName.value = '';
    invalid.value = false;
    open.value = true;
}
</script>

<template>
    <a-button v-if="archived" @click="archived = false">{{
        locale === 'en' ? 'Restore project' : '还原项目'
    }}</a-button>
    <a-button v-else @click="requestArchive">{{ locale === 'en' ? 'Archive project' : '归档项目' }}</a-button>
    <output
        >{{ project }} ·
        {{ archived ? (locale === 'en' ? 'Archived' : '已归档') : locale === 'en' ? 'Active' : '进行中' }}</output
    >
    <a-modal
        v-model:open="open"
        :title="locale === 'en' ? 'Archive this project?' : '归档此项目？'"
        :cancel-text="locale === 'en' ? 'Cancel' : '取消'"
        :ok-text="locale === 'en' ? 'Archive' : '归档'"
        @ok="checkName"
    >
        <p>
            {{ locale === 'en' ? 'Type the project name to continue:' : '请输入项目名称以继续：' }}
            <strong>{{ project }}</strong>
        </p>
        <a-input
            v-model:value="typedName"
            :status="invalid ? 'error' : undefined"
            :aria-label="locale === 'en' ? 'Project name' : '项目名称'"
            @input="invalid = false"
            @press-enter="checkName"
        />
        <p v-if="invalid" class="mt-2 text-(--m-negative)" role="alert">
            {{ locale === 'en' ? 'Project name does not match.' : '项目名称不匹配。' }}
        </p></a-modal
    >
</template>
