<script setup lang="ts">
import { nextTick, ref } from 'vue';
import { Tabs as ATabs, TabPane as ATabPane, Textarea as ATextarea, type TabsProps } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
const workspaceRef = ref<HTMLElement>();
const drafts = ref([{ id: 1, body: '' }]);
const activeId = ref(1);
let nextId = 2;

/** 返回当前编辑区，让溢出页签的菜单随页面一同缓存和卸载。 */
function getPopupContainer() {
    return workspaceRef.value!;
}

/** 为新草稿分配独立键；关闭活动草稿时回到左侧，保留首份和其他草稿的内容。 */
const handleDraftEdit: TabsProps['onEdit'] = async (target, action) => {
    if (action === 'add') {
        const id = nextId++;
        drafts.value.push({ id, body: '' });
        activeId.value = id;
    } else {
        const index = drafts.value.findIndex((draft) => draft.id === target);
        if (index <= 0) {
            return;
        }
        if (target === activeId.value) {
            activeId.value = drafts.value[index - 1].id;
        }
        drafts.value.splice(index, 1);
    }
    await nextTick();
    workspaceRef.value
        ?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
        ?.focus({ preventScroll: true });
};
</script>

<template>
    <div ref="workspaceRef" class="relative w-full">
        <a-tabs
            v-model:active-key="activeId"
            type="editable-card"
            :get-popup-container="getPopupContainer"
            :locale="{
                addAriaLabel: locale === 'en' ? 'Add draft' : '新建草稿',
                removeAriaLabel: locale === 'en' ? 'Close draft' : '关闭草稿',
                dropdownAriaLabel: locale === 'en' ? 'More drafts' : '更多草稿',
            }"
            @edit="handleDraftEdit"
        >
            <a-tab-pane
                v-for="draft in drafts"
                :key="draft.id"
                :closable="draft.id !== 1"
                :tab="`${locale === 'en' ? 'Draft' : '草稿'} ${draft.id}`"
            >
                <a-textarea
                    v-model:value="draft.body"
                    :rows="3"
                    :aria-label="`${locale === 'en' ? 'Draft text' : '草稿内容'} ${draft.id}`"
                    :placeholder="locale === 'en' ? 'Write a reply' : '撰写回复'"
                />
            </a-tab-pane>
        </a-tabs>
    </div>
</template>
