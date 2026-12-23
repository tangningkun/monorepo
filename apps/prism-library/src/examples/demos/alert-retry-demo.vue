<script setup lang="ts">
import { nextTick, ref, useId } from 'vue';
import { Alert as AAlert, Button as AButton, Input as AInput } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
const errorId = useId();
const noteInputRef = ref<{ focus(): void }>();
const draft = ref('');
const savedNote = ref('');
const hasFailed = ref(false);

/** 返回备注操作和保存结果的本地化文案。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);

/** 模拟第一次保存超时，失败时保留草稿，重试时读取当前输入而不是上次的快照。 */
function saveNote() {
    const note = draft.value.trim();
    if (!note || note === savedNote.value) {
        return;
    }
    if (!savedNote.value && !hasFailed.value) {
        hasFailed.value = true;
    } else {
        savedNote.value = note;
        hasFailed.value = false;
    }
    nextTick(() => noteInputRef.value?.focus());
}
</script>

<template>
    <div class="grid w-full grid-cols-1 justify-items-start gap-3">
        <a-input
            ref="noteInputRef"
            v-model:value="draft"
            :maxlength="120"
            :aria-label="label('审核备注', 'Review note')"
            :placeholder="label('输入审核备注', 'Enter a review note')"
            :aria-describedby="hasFailed ? errorId : undefined"
        />
        <a-alert v-if="hasFailed" class="w-full" type="error" show-icon>
            <template #message>
                <span :id="errorId">{{
                    label('保存超时，草稿已保留。', 'Save timed out. Your draft is still here.')
                }}</span>
            </template>
            <template #action>
                <a-button size="small" :disabled="!draft.trim()" @click="saveNote">{{
                    label('重试保存', 'Retry save')
                }}</a-button>
            </template>
        </a-alert>
        <a-button v-else type="primary" :disabled="!draft.trim() || draft.trim() === savedNote" @click="saveNote">
            {{ label('保存备注', 'Save note') }}
        </a-button>
        <div role="status" class="max-w-full wrap-anywhere">
            <template v-if="savedNote">{{ label('已保存：', 'Saved: ') }}{{ savedNote }}</template>
        </div>
    </div>
</template>
