<script setup lang="ts">
import { ref, watch } from 'vue';
import { Button as AButton, Input as AInput, Modal as AModal } from 'ant-design-vue';
import { useDialogFocus, useI18n, useOverlayOpen } from '@prism/ui';

const { locale } = useI18n();
const open = useOverlayOpen(resetDraft);
const draft = ref('');
const showWarning = ref(false);
const note = ref<HTMLElement>();
const actions = ref<HTMLElement>();
watch(
    showWarning,
    (shown) => {
        if (shown && open.value) {
            actions.value?.querySelector('button')?.focus({ preventScroll: true });
        }
    },
    { flush: 'post' },
);

/** 聚焦当前便签输入，供弹窗初始打开和继续编辑复用。 */
function focusNote() {
    const input = note.value?.querySelector('input');
    input?.focus({ preventScroll: true });
    return !!input?.matches(':focus');
}
const restoreFocus = useDialogFocus(() => open.value, focusNote);

/** 关闭后清空草稿，并在触发器仍有效时返还焦点。 */
function afterClose() {
    if (!open.value) {
        resetDraft();
        restoreFocus();
    }
}

/** 保留内容并将键盘焦点移回输入框。 */
function continueEditing() {
    showWarning.value = false;
    focusNote();
}

/** 所有关闭入口共用草稿检查；有未保存文本时保留对话框并提示。 */
function requestClose() {
    showWarning.value = !!draft.value.trim();
    if (!showWarning.value) {
        open.value = false;
    }
}

/** 对话框关闭后清空便签草稿并隐藏丢弃提示。 */
function resetDraft() {
    draft.value = '';
    showWarning.value = false;
}
</script>

<template>
    <a-button @click="open = true">{{ locale === 'en' ? 'Write a note' : '写便签' }}</a-button>
    <a-modal
        :open="open"
        destroy-on-close
        :title="locale === 'en' ? 'Scratch note' : '临时便签'"
        :focus-trigger-after-close="false"
        :after-close="afterClose"
        @cancel="requestClose"
    >
        <div ref="note">
            <a-input
                v-model:value="draft"
                :aria-label="locale === 'en' ? 'Note' : '便签内容'"
                :placeholder="locale === 'en' ? 'Type a note, then try Esc' : '输入内容后试试按 Esc'"
                @input="showWarning = false"
            />
        </div>
        <p v-if="showWarning" role="alert">
            {{ locale === 'en' ? 'Closing will discard this note.' : '关闭将丢弃便签内容。' }}
        </p>
        <template #footer>
            <div ref="actions" class="flex flex-wrap justify-end gap-2">
                <template v-if="showWarning">
                    <a-button @click="continueEditing">{{ locale === 'en' ? 'Keep editing' : '继续编辑' }}</a-button>
                    <a-button danger @click="open = false">{{ locale === 'en' ? 'Discard' : '丢弃' }}</a-button>
                </template>
                <a-button v-else @click="requestClose">{{ locale === 'en' ? 'Close' : '关闭' }}</a-button>
            </div>
        </template>
    </a-modal>
</template>
