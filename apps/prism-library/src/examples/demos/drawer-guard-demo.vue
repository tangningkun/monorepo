<script setup lang="ts">
import { ref, watch } from 'vue';
import { Alert as AAlert, Button as AButton, Drawer as ADrawer, Textarea as ATextarea } from 'ant-design-vue';
import { useDialogFocus, useI18n, useOverlayOpen } from '@prism/ui';

const { locale } = useI18n();
/** 按当前语言选择交接备注和关闭提示的中文或英文文案。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const open = useOverlayOpen(resetDraft);
const draft = ref('');
const blocked = ref(false);
const note = ref<HTMLElement>();
const actions = ref<HTMLElement>();
const entered = ref(false);
watch(
    blocked,
    (shown) => {
        if (shown && open.value) {
            actions.value?.querySelector('button')?.focus({ preventScroll: true });
        }
    },
    { flush: 'post' },
);
/** 打开抽屉或取消放弃时，把焦点移回备注输入。 */
function focusNote() {
    const input = note.value?.querySelector('textarea');
    input?.focus({ preventScroll: true });
    return !!input?.matches(':focus');
}
const restoreFocus = useDialogFocus(
    () => open.value,
    () => entered.value && focusNote(),
    () => note.value?.closest('.ant-drawer') ?? null,
);

/** 关闭或停用抽屉时清空未提交的备注。 */
function resetDraft() {
    draft.value = '';
    blocked.value = false;
    entered.value = false;
}

/** 关闭动画结束后清理草稿并恢复触发按钮的焦点。 */
function afterOpenChange(visible: boolean) {
    entered.value = visible && open.value;
    if (!visible && !open.value) {
        resetDraft();
        restoreFocus();
    }
}

/** 撤销丢弃提示，不改变正在编辑的备注。 */
function continueEditing() {
    blocked.value = false;
    focusNote();
}
/** 有非空草稿时拦截抽屉关闭，让用户决定是否放弃修改。 */
function requestClose() {
    blocked.value = !!draft.value.trim();
    if (!blocked.value) {
        open.value = false;
    }
}
</script>

<template>
    <a-button @click="open = true">{{ label('撰写备注', 'Write a note') }}</a-button>
    <a-drawer
        :open="open"
        :autofocus="false"
        width="min(378px, 100vw)"
        :title="label('交接备注', 'Handover notes')"
        @close="requestClose"
        @after-open-change="afterOpenChange"
    >
        <div ref="note">
            <a-textarea
                v-model:value="draft"
                :aria-label="label('备注', 'Notes')"
                :placeholder="label('输入后按 Esc', 'Type and press Escape')"
                @input="blocked = false"
            />
        </div>
        <a-alert
            v-if="blocked"
            type="error"
            class="mt-2"
            :message="label('备注尚未保存。可以继续编辑或放弃。', 'Unsaved note. Keep editing or discard it.')"
        />
        <template #footer>
            <div ref="actions" class="flex flex-wrap justify-end gap-2">
                <template v-if="blocked">
                    <a-button @click="continueEditing">{{ label('继续编辑', 'Keep editing') }}</a-button>
                    <a-button danger @click="open = false">{{ label('放弃备注', 'Discard note') }}</a-button>
                </template>
                <a-button v-else @click="requestClose">{{ label('关闭', 'Close') }}</a-button>
            </div>
        </template>
    </a-drawer>
</template>
