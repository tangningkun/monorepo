<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n, SysUiDrawer, SysUiButton, SysUiForm, fieldFor } from '@prism/ui';

const { locale } = useI18n();
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const open = ref(false);
const saved = ref({ title: 'Prism', done: false });
const field = fieldFor<typeof saved.value>();
const fields = computed(() => [
    field({
        path: 'title',
        label: label('任务名称', 'Task name'),
        editor: { kind: 'input' },
        rules: [{ required: true }],
    }),
    field({ path: 'done', label: label('已完成', 'Completed'), editor: { kind: 'switch' } }),
]);
</script>

<template>
    <sys-ui-button variant="primary" @click="open = true">{{ label('编辑任务', 'Edit task') }}</sys-ui-button>
    <output>{{ saved.title }} · {{ saved.done ? label('已完成', 'Done') : label('待处理', 'Open') }}</output>
    <sys-ui-drawer v-model:open="open" :title="label('编辑任务', 'Edit task')">
        <sys-ui-form
            :initial-values="saved"
            :fields="fields"
            @submit="
                saved = { ...$event.model };
                open = false;
            "
        >
            <template #actions
                ><sys-ui-button native-type="submit" variant="primary">{{
                    label('保存', 'Save')
                }}</sys-ui-button></template
            >
        </sys-ui-form>
        <template #footer="{ close }"
            ><sys-ui-button @click="close()">{{ label('取消', 'Cancel') }}</sys-ui-button></template
        >
    </sys-ui-drawer>
</template>
