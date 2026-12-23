<script setup lang="ts">
import { computed, onDeactivated, onScopeDispose, reactive, ref, useId, watch } from 'vue';
import {
    Alert as AAlert,
    Button as AButton,
    Empty as AEmpty,
    Input as AInput,
    Select as ASelect,
    Tree as ATree,
    type TreeProps,
} from 'ant-design-vue';
import {
    useI18n,
    useTreeSearch,
    useTreeState,
    type Option,
    type OptionKey,
    type TreeBranch,
    type TreeStateOptions,
} from '@prism/ui';
import PrismTemplateHeading from '@/components/template-heading.vue';
import { useSampleRequest } from '@/components/sample-request';

type Role = 'operator' | 'auditor';
type Path = readonly OptionKey[];
const initial: Record<Role, readonly Path[]> = {
    operator: [
        ['east', 'view'],
        ['east', 'legacy'],
        ['south', 'edit'],
        ['archive', 'export'],
    ],
    auditor: [['south', 'view']],
};
const deferred: Option = { value: 'export', label: '导出', labelEn: 'Export', leaf: true };
const options: Option[] = [
    {
        value: 'east',
        label: '东区仓',
        labelEn: 'East depot',
        children: [
            { value: 'view', label: '查看', labelEn: 'View', leaf: true },
            { value: 'edit', label: '编辑', labelEn: 'Edit', leaf: true },
            {
                value: 'legacy',
                label: '旧版维护（禁用）',
                labelEn: 'Legacy maintenance (disabled)',
                leaf: true,
                disabled: true,
            },
        ],
    },
    {
        value: 'south',
        label: '南区仓',
        labelEn: 'South depot',
        children: [
            { value: 'view', label: '查看', labelEn: 'View', leaf: true },
            { value: 'edit', label: '编辑', labelEn: 'Edit', leaf: true },
        ],
    },
    { value: 'archive', label: '归档仓', labelEn: 'Archive depot' },
];
const { locale } = useI18n();
/** 按当前语言展示样本角色和权限路径。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const { failNext, wait } = useSampleRequest();
const roleId = useId();
const role = ref<Role>('operator');
const saved = ref({ ...initial });
const drafts = ref({ ...initial });
const status = ref<'saved' | 'failed'>();
const saving = ref(false);
let pending: AbortController | undefined;
const state = reactive<TreeStateOptions>({
    options,
    /** 角色切换时读取该角色自己的草稿，不继承上一个角色的勾选。 */
    get checkedPaths() {
        return drafts.value[role.value];
    },
    /** 保存只读期间冻结授权编辑和分支读取。 */
    get readonly() {
        return saving.value;
    },
    linked: true,
    /** 归档子权限保留在本地样本中，只有显式展开才加载。 */
    async loadChildren(_, signal) {
        await wait(signal);
        return [deferred];
    },
});
const {
    treeData,
    checkedKeys,
    toggle,
    loadedKeys,
    loadingKeys,
    failedKeys,
    load,
    cancel: cancelBranch,
} = useTreeState(state);
const { query, results, expandedKeys, reset: resetSearch } = useTreeSearch(() => treeData.value);
const isFiltering = computed(() => !!query.value.trim());
const visibleTree = computed(() => permissionNodes(results.value));
const roles = computed(() => [
    { value: 'operator', label: label('样本操作员', 'Sample operator') },
    { value: 'auditor', label: label('样本审核员', 'Sample auditor') },
]);
const added = computed(() => difference(drafts.value[role.value], saved.value[role.value]));
const removed = computed(() => difference(saved.value[role.value], drafts.value[role.value]));
const changed = computed(() => added.value.length + removed.value.length > 0);

/** 筛选时保留父级状态但只允许修改可见叶子，避免联动误删未显示的权限。 */
function permissionNodes(nodes: TreeBranch[]): (TreeBranch & { disableCheckbox: boolean })[] {
    return nodes.map((node) => ({
        ...node,
        disableCheckbox: !node.isLeaf && (isFiltering.value || !node.children),
        children: node.children && permissionNodes(node.children),
    }));
}

/** 未成功加载的分支先收起，避免 Ant 在空节点上自动再次加载并吞掉失败状态。 */
const loadBranch: TreeProps['loadData'] = async ({ key }) => {
    await load(key);
    if (!loadedKeys.value.includes(String(key))) {
        expandedKeys.value = expandedKeys.value.filter((id) => id !== key);
    }
};

/** 收起时取消该分支未完成的读取；成功子项仍保留。 */
const expand: TreeProps['onExpand'] = (keys, { expanded, node }) => {
    expandedKeys.value = keys;
    if (!expanded) {
        cancelBranch(node.key);
    }
};

/** 以完整路径而不是末级权限值归并新旧授权。 */
function difference(left: readonly Path[], right: readonly Path[]) {
    const keys = new Set(right.map((path) => JSON.stringify(path)));
    return left.filter((path) => !keys.has(JSON.stringify(path)));
}

/** 为未加载的已有权限也提供完整的双语路径。 */
function name(path: Path) {
    let level: readonly Option[] = options;
    return path
        .map((key) => {
            const item = level.find((node) => node.value === key);
            level = item?.children ?? (item?.value === 'archive' ? [deferred] : []);
            return item ? label(item.label, item.labelEn ?? item.label) : String(key);
        })
        .join(' / ');
}

/** 权限只授予叶子；筛选投影的父级和半选状态不作为保存值。 */
const check: TreeProps['onCheck'] = (_, { node }) => {
    if (saving.value) {
        return;
    }
    const groups = new Set<string>();
    /** 区分已知父级和已保存但尚未加载的叶子路径。 */
    function visit(nodes: TreeBranch[]) {
        for (const branch of nodes) {
            if (branch.children?.length) {
                groups.add(branch.key);
                visit(branch.children);
            }
        }
    }
    visit(treeData.value);
    drafts.value[role.value] = toggle(node.key).filter((path) => !groups.has(JSON.stringify(path)));
    status.value = undefined;
};

/** 保存可中止；旧角色的请求不会写入新角色或显示旧提示。 */
function stop() {
    pending?.abort();
    pending = undefined;
    saving.value = false;
}
onDeactivated(stop);
onScopeDispose(stop);
watch(
    role,
    () => {
        stop();
        status.value = undefined;
    },
    { flush: 'sync' },
);

/** 只替换目标样本角色的基线；失败保留差异，供再次保存。 */
async function save() {
    if (pending || !changed.value) {
        return;
    }
    const target = role.value;
    const snapshot = drafts.value[target].map((path) => [...path]);
    const controller = (pending = new AbortController());
    status.value = undefined;
    saving.value = true;
    try {
        await wait(controller.signal);
        saved.value[target] = snapshot;
        status.value = 'saved';
    } catch {
        if (!controller.signal.aborted) {
            status.value = 'failed';
        }
    } finally {
        if (pending === controller) {
            pending = undefined;
            saving.value = false;
        }
    }
}

/** 放弃当前角色的未提交更改，恢复自己的已保存值。 */
function cancel() {
    stop();
    status.value = undefined;
    drafts.value[role.value] = saved.value[role.value];
}

/** 还原所有样本角色和初始树，清除本页已加载分支。 */
function restore() {
    stop();
    failNext.value = false;
    role.value = 'operator';
    status.value = undefined;
    saved.value = { ...initial };
    drafts.value = { ...initial };
    state.options = [...options];
    resetSearch();
}
</script>

<template>
    <article id="template-permissions" class="grid min-w-0 gap-4">
        <prism-template-heading
            v-model:fail-next="failNext"
            :title="label('权限树', 'Permission tree')"
            :description="
                label(
                    '只修改样本角色的权限草稿，不影响宿主菜单、身份或实际权限。',
                    'Edit permissions for sample roles only. The host menu, identity, and real access remain unchanged.',
                )
            "
            @reset="restore"
        />
        <div class="grid min-w-0 gap-4 min-[1100px]:grid-cols-2">
            <section class="m-card grid min-w-0 content-start gap-3 p-4">
                <h2 class="m-title">{{ label('样本权限', 'Sample permissions') }}</h2>
                <div class="grid gap-1">
                    <label :for="roleId">{{ label('样本角色', 'Sample role') }}</label>
                    <a-select :id="roleId" v-model:value="role" class="w-full" :options="roles" />
                </div>
                <a-input
                    v-model:value="query"
                    type="search"
                    allow-clear
                    :aria-label="label('检索权限', 'Find a permission')"
                    :placeholder="label('按仓库或权限名称搜索', 'Search by depot or permission')"
                />
                <p v-if="isFiltering" class="text-(--m-secondary)">
                    {{
                        label(
                            '检索时只可勾选可见的末级权限。',
                            'While searching, change visible leaf permissions only.',
                        )
                    }}
                </p>
                <a-tree
                    v-if="visibleTree.length"
                    class="focus-within:outline-2 focus-within:outline-(--m-primary)"
                    :expanded-keys="expandedKeys"
                    :tree-data="visibleTree"
                    :field-names="{ title: locale === 'en' ? 'labelEn' : 'label' }"
                    :checked-keys="checkedKeys"
                    :loaded-keys="loadedKeys"
                    :load-data="loadBranch"
                    :active-key="visibleTree[0].key"
                    :selectable="false"
                    :disabled="saving"
                    :motion="null"
                    :aria-label="label('样本授权树', 'Sample grants')"
                    checkable
                    check-strictly
                    @check="check"
                    @expand="expand"
                />
                <a-empty v-else :description="label('没有匹配权限', 'No matching permissions')" />
                <p v-if="loadingKeys.length" role="status">
                    {{ label('正在读取归档权限', 'Loading archived permissions') }}
                </p>
                <p v-else-if="failedKeys.length" role="alert">
                    {{ label('归档权限读取失败', 'Could not load archive permissions') }}
                    <a-button size="small" @click="expandedKeys = [...expandedKeys, failedKeys[0]]">{{
                        label('重试', 'Retry')
                    }}</a-button>
                </p>
            </section>
            <section
                class="m-card grid min-w-0 content-start gap-3 p-4 wrap-anywhere"
                :aria-label="label('差异预览', 'Change preview')"
            >
                <h2 class="m-title">{{ label('差异预览', 'Change preview') }}</h2>
                <div
                    v-for="{ title, items } in [
                        { title: label('新增权限', 'Added grants'), items: added },
                        { title: label('移除权限', 'Removed grants'), items: removed },
                    ]"
                    :key="title"
                >
                    <h3 class="font-semibold">{{ title }} · {{ items.length }}</h3>
                    <ul class="grid gap-1">
                        <li v-for="path in items" :key="JSON.stringify(path)">{{ name(path) }}</li>
                    </ul>
                </div>
                <details>
                    <summary class="cursor-pointer">
                        {{ label('已保存权限', 'Saved grants') }} · {{ saved[role].length }}
                    </summary>
                    <ul class="mt-2 grid gap-1">
                        <li v-for="path in saved[role]" :key="JSON.stringify(path)">{{ name(path) }}</li>
                    </ul>
                </details>
                <a-alert
                    v-if="status === 'failed'"
                    type="error"
                    show-icon
                    :message="label('保存失败，权限差异已保留', 'Save failed. Pending permission changes are kept.')"
                />
                <a-alert
                    v-else-if="status === 'saved'"
                    type="success"
                    show-icon
                    :message="label('样本权限已保存', 'Sample permissions saved')"
                />
                <div class="flex flex-wrap gap-2">
                    <a-button :disabled="!changed" @click="cancel">{{ label('取消更改', 'Discard changes') }}</a-button>
                    <a-button type="primary" :disabled="!changed" :loading="saving" @click="save">{{
                        label('保存样本权限', 'Save sample permissions')
                    }}</a-button>
                </div>
            </section>
        </div>
    </article>
</template>
