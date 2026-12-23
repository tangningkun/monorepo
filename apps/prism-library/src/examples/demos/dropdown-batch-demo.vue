<script setup lang="ts">
import { computed, onDeactivated, ref, shallowRef, useId } from 'vue';
import {
    Button as AButton,
    Checkbox as ACheckbox,
    Dropdown as ADropdown,
    Radio as ARadio,
    RadioGroup as ARadioGroup,
} from 'ant-design-vue';
import { PrismIcon, useI18n, useLocalizedTitle } from '@prism/ui';

const { locale } = useI18n();
const getLocalizedTitle = useLocalizedTitle();
const OWNERS = [
    { id: 'lin', title: '林溪', titleEn: 'Lin' },
    { id: 'chen', title: '陈雨', titleEn: 'Chen' },
];
const tickets = ref([
    { id: 'CS-018', isSelected: false, owner: OWNERS[0] },
    { id: 'CS-021', isSelected: false, owner: OWNERS[1] },
]);
const selected = computed(() => tickets.value.filter((ticket) => ticket.isSelected));
const triggerRef = shallowRef<{ focus: () => void }>();
const panelId = useId();
const isOpen = ref(false);
const ownerId = ref<string>();

/** 外部点击、失焦或缓存停用时丢弃未确认的选择，不改变工单和已选行。 */
function resetAssignment() {
    isOpen.value = false;
    ownerId.value = undefined;
}

/** 仅在仍有工单被选中时打开分配面板，其余情况与取消操作一致。 */
function handleAssignmentOpen(open: boolean) {
    if (open && selected.value.length) {
        isOpen.value = true;
    } else {
        resetAssignment();
    }
}

/** 用户确认或按 Esc 后回到分配按钮，关闭时不拦截其他区域的按键。 */
function closeAssignment(event: Event) {
    if (!isOpen.value) {
        return;
    }
    event.stopPropagation();
    resetAssignment();
    triggerRef.value?.focus();
}

/** 将已确认的负责人写回勾选行；没有有效人选时保持原值。 */
function applyAssignment(event: MouseEvent) {
    const owner = OWNERS.find((item) => item.id === ownerId.value);
    if (!owner) {
        return;
    }
    for (const ticket of selected.value) {
        ticket.owner = owner;
    }
    closeAssignment(event);
}

/** 焦点移出分配区域后清空草稿，让焦点继续前往新目标。 */
function handleAssignmentBlur(event: FocusEvent) {
    if (event.relatedTarget instanceof Node && !(event.currentTarget as HTMLElement).contains(event.relatedTarget)) {
        resetAssignment();
    }
}
onDeactivated(resetAssignment);
</script>

<template>
    <div class="grid w-full grid-cols-1 justify-items-start gap-3">
        <div class="relative" @keydown.esc="closeAssignment" @focusout="handleAssignmentBlur">
            <a-dropdown
                :open="isOpen"
                trigger="click"
                :disabled="!selected.length"
                destroy-popup-on-hide
                :get-popup-container="(trigger) => trigger.parentElement ?? trigger"
                @open-change="handleAssignmentOpen"
            >
                <a-button
                    ref="triggerRef"
                    class="inline-flex! items-center justify-center gap-2"
                    :disabled="!selected.length"
                    :aria-expanded="isOpen"
                    :aria-controls="isOpen ? panelId : undefined"
                >
                    <template #icon><prism-icon name="users" size="sm" /></template>
                    {{ locale === 'en' ? 'Assign owner' : '分配负责人' }} ({{ selected.length }})
                </a-button>
                <template #overlay>
                    <div
                        :id="panelId"
                        class="grid w-52 max-w-[calc(100vw-2rem)] gap-3 rounded-(--m-radius-md) bg-(--m-surface) p-3 shadow-(--m-popup-shadow)"
                    >
                        <a-radio-group
                            v-model:value="ownerId"
                            :name="panelId"
                            role="radiogroup"
                            :aria-label="locale === 'en' ? 'New owner' : '新负责人'"
                        >
                            <div class="grid gap-2">
                                <a-radio v-for="owner in OWNERS" :key="owner.id" :value="owner.id">{{
                                    getLocalizedTitle(owner)
                                }}</a-radio>
                            </div>
                        </a-radio-group>
                        <a-button type="primary" :disabled="!ownerId" @click="applyAssignment">{{
                            locale === 'en' ? 'Confirm assignment' : '确认分配'
                        }}</a-button>
                    </div>
                </template>
            </a-dropdown>
        </div>
        <div v-for="ticket in tickets" :key="ticket.id" class="flex flex-wrap items-center gap-3">
            <a-checkbox v-model:checked="ticket.isSelected">{{ ticket.id }}</a-checkbox>
            <output class="text-(--m-secondary)"
                >{{ locale === 'en' ? 'Owner: ' : '负责人：' }}{{ getLocalizedTitle(ticket.owner) }}</output
            >
        </div>
    </div>
</template>
