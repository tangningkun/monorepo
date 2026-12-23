<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from 'vue';
import { Button as AButton, Input as AInput } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
const fieldRef = useTemplateRef<{ focus(): void }>('fieldRef');
const editButtonRef = useTemplateRef<{ $el: HTMLButtonElement }>('editButtonRef');
const editing = ref(false);
const title = ref('Prism Studio');
const draft = ref(title.value);

/** 从上次保存的名称开始编辑，等待只读状态解除后聚焦输入框。 */
async function edit() {
    draft.value = title.value;
    editing.value = true;
    await nextTick();
    fieldRef.value?.focus();
}

/** 保存或丢弃本次草稿，恢复只读名称并将键盘焦点交还编辑按钮。 */
async function finish(save: boolean) {
    if (save) {
        title.value = draft.value;
    }
    editing.value = false;
    await nextTick();
    editButtonRef.value?.$el.focus({ preventScroll: true });
}

/** 仅在编辑中消费回车和 Esc，输入法选词不提交、不撤销，也不关闭外层预览。 */
function handleEditKeydown(event: KeyboardEvent) {
    if (!editing.value || !['Enter', 'Escape'].includes(event.key)) {
        return;
    }
    event.stopPropagation();
    if (!event.isComposing && event.keyCode !== 229) {
        event.preventDefault();
        void finish(event.key === 'Enter');
    }
}
</script>

<template>
    <a-input
        ref="fieldRef"
        :value="editing ? draft : title"
        :readonly="!editing"
        :aria-label="locale === 'en' ? 'Workspace name' : '工作区名称'"
        :placeholder="locale === 'en' ? 'Workspace name' : '工作区名称'"
        @update:value="draft = $event"
        @keydown="handleEditKeydown"
    />
    <template v-if="editing">
        <a-button type="primary" @click="finish(true)">{{ locale === 'en' ? 'Done' : '完成' }}</a-button>
        <a-button @click="finish(false)">{{ locale === 'en' ? 'Cancel' : '取消' }}</a-button>
    </template>
    <a-button v-else ref="editButtonRef" @click="edit">{{ locale === 'en' ? 'Edit name' : '编辑名称' }}</a-button>
</template>
