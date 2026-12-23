<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import {
    Button as AButton,
    Input as AInput,
    Timeline as ATimeline,
    TimelineItem as ATimelineItem,
} from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
/** 按当前语言显示工单发言方，不翻译用户已输入的备注。 */
const getLabel = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const noteId = useId();
const draft = ref('');
const notes = ref<{ id: number; isWarehouse: boolean; message: string }[]>([]);
const isWarehouseTurn = computed(() => notes.value.length % 2 === 0);
const warehouse = computed(() => getLabel('仓库', 'Warehouse'));
const support = computed(() => getLabel('客服', 'Support'));

/** 将非空备注追加到当前工单，保留发言方并清空输入，交由另一方回复。 */
function appendNote() {
    const message = draft.value.trim();
    if (message) {
        notes.value.push({ id: notes.value.length + 1, isWarehouse: isWarehouseTurn.value, message });
        draft.value = '';
    }
}
</script>

<template>
    <div class="w-full pt-2 wrap-anywhere">
        <a-timeline class="me-3!" mode="alternate">
            <a-timeline-item>
                <strong>{{ support }}</strong>
                <div>{{ getLabel('请核实订单 SO-42 是否出库。', 'Has order SO-42 shipped?') }}</div>
            </a-timeline-item>
            <a-timeline-item v-for="note in notes" :key="note.id" :color="note.isWarehouse ? 'green' : 'blue'">
                <strong>{{ note.isWarehouse ? warehouse : support }}</strong>
                <div>{{ note.message }}</div>
            </a-timeline-item>
        </a-timeline>
        <form class="flex flex-wrap items-center gap-2" @submit.prevent="appendNote">
            <label :for="noteId">{{ isWarehouseTurn ? warehouse : support }} · {{ getLabel('备注', 'Note') }}</label>
            <a-input :id="noteId" v-model:value="draft" class="min-w-0 flex-[1_1_14rem]" :maxlength="80" />
            <a-button type="primary" html-type="submit" :disabled="!draft.trim()">{{
                getLabel('添加备注', 'Add note')
            }}</a-button>
            <output>{{ getLabel('备注总数', 'Total notes') }} · {{ notes.length + 1 }}</output>
        </form>
    </div>
</template>
