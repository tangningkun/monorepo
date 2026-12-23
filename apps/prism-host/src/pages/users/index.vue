<script setup lang="ts">
import {
    Alert as AAlert,
    Button as AButton,
    Descriptions as ADescriptions,
    DescriptionsItem as ADescriptionsItem,
    Empty as AEmpty,
    Input as AInput,
    Modal as AModal,
    Skeleton as ASkeleton,
    Tag as ATag,
} from 'ant-design-vue';
import { computed, onDeactivated, ref, shallowRef, watch } from 'vue';
import {
    archIdentityPermission,
    createArchUsersApi,
    type ArchUser,
    type ArchUserDraft,
    type ArchUserUpdate,
} from '@prism/api';
import { usePermission } from '@prism/auth';
import { createClient, isRequestFailure } from '@prism/request';
import {
    fieldFor,
    matchFieldPath,
    PrismDataGrid,
    PrismDataGridColumn,
    PrismForm,
    useI18n,
    usePagedQuery,
    type FormHandle,
    type SubmitAction,
} from '@prism/ui';
import { session } from '@/session';

const pageSize = 20;
type UserEditor = ArchUserDraft & ArchUserUpdate;
const blankUser: UserEditor = { userName: '', displayName: '', email: '', password: '', isActive: true };
const { t } = useI18n();
const { hasPermission, snapshot } = usePermission();
const canManage = computed(() => hasPermission(archIdentityPermission));
const api = createArchUsersApi(createClient({ baseURL: window.location.origin }));
const details = shallowRef<ArchUser>();
const {
    items: users,
    page,
    hasMore,
    loaded,
    loading,
    failure,
    loadPage,
    nextPage,
    retry,
    clear,
} = usePagedQuery<ArchUser>(
    ({ skip, pageSize }, signal) =>
        session.run((sessionSignal) => api.list(skip, pageSize, AbortSignal.any([signal, sessionSignal]))),
    { pageSize },
);
const loadError = computed(() => {
    const error = failure.value?.error;
    return isRequestFailure(error) && error.kind === 'forbidden' ? 'system.denied' : 'system.loadFailed';
});
const savedNotice = shallowRef<{ key: 'system.created' | 'system.updated'; name: string }>();
const dialogOpen = ref(false);
const saving = ref(false);
const editing = shallowRef<ArchUser>();
const draft = shallowRef<UserEditor>({ ...blankUser });
const form = ref<FormHandle<UserEditor>>();
const editingOwnAccount = computed(() => !!editing.value && editing.value.id === snapshot.value?.user.id);

const field = fieldFor<UserEditor>();
const fields = computed(() => {
    const userName = field({
        path: 'userName',
        label: t('system.username'),
        editor: { kind: 'input', maxLength: 128 },
        rules: [{ required: true, validate: (value) => !!value.trim() || t('system.invalid') }],
    });
    const email = field({ path: 'email', label: t('system.email'), editor: { kind: 'custom', slot: 'email' } });
    if (editing.value) {
        return [
            userName,
            email,
            field({
                path: 'isActive',
                label: t('system.enabled'),
                hint: t(editingOwnAccount.value ? 'system.ownAccount' : 'system.activeHint'),
                disabled: editingOwnAccount.value,
                editor: { kind: 'switch' },
            }),
        ];
    }
    return [
        userName,
        field({ path: 'displayName', label: t('system.displayName'), editor: { kind: 'input', maxLength: 128 } }),
        email,
        field({
            path: 'password',
            label: t('system.password'),
            editor: { kind: 'custom', slot: 'password' },
            rules: [{ required: true, validate: (value) => value.length >= 8 || t('system.invalid') }],
        }),
    ];
});

/** 复制用户信息到私有编辑草稿；不传用户时重置为创建表单。 */
function openEditor(user?: ArchUser) {
    editing.value = user;
    draft.value = user
        ? { ...blankUser, userName: user.userName ?? '', email: user.email ?? '', isActive: user.isActive }
        : { ...blankUser };
    savedNotice.value = undefined;
    dialogOpen.value = true;
}

/** 关闭挂到页面外的弹窗并释放账号快照，不把表单草稿留到下次进入。 */
function closeDialogs() {
    details.value = undefined;
    dialogOpen.value = false;
    editing.value = undefined;
    draft.value = { ...blankUser };
}

watch(
    canManage,
    (allowed) => {
        if (allowed) {
            void loadPage(1);
        } else {
            clear();
            closeDialogs();
            savedNotice.value = undefined;
        }
    },
    { immediate: true, flush: 'sync' },
);
onDeactivated(closeDialogs);

/** 按原始快照提交更新或创建用户，合并取消信号且不回填密码。 */
const saveUser: SubmitAction<UserEditor> = async ({ model }, signal) => {
    if (!canManage.value) {
        throw { kind: 'forbidden', status: 403, message: 'Permission denied' };
    }
    const original = editing.value;
    saving.value = true;
    try {
        await session.run(async (sessionSignal) => {
            const requestSignal = AbortSignal.any([signal, sessionSignal]);
            if (original) {
                await api.update(original, model, requestSignal);
            } else {
                await api.create(model, requestSignal);
            }
        });
        return { ...model, userName: model.userName.trim(), password: '' };
    } finally {
        saving.value = false;
    }
};

/** 保存成功后关闭弹窗；新增回到首页，编辑刷新原页。 */
function handleSaved(user: UserEditor) {
    dialogOpen.value = false;
    savedNotice.value = { key: editing.value ? 'system.updated' : 'system.created', name: user.userName };
    void loadPage(editing.value ? page.value : 1);
}

/** 把校验失败映射到表单字段；冲突时刷新列表但保留草稿。 */
function handleSaveError(error: unknown) {
    if (isRequestFailure(error)) {
        if (error.kind === 'validation') {
            form.value?.setErrors(
                error.fields.map(({ field, code }) => ({
                    path: matchFieldPath(field, fields.value, ['changes', 'input', '$.changes', '$']),
                    message: t(code === 'self_disable' ? 'system.ownAccount' : 'system.invalid'),
                })),
            );
            return;
        }
        if (error.kind === 'forbidden') {
            form.value?.setErrors([{ message: t('system.denied') }]);
            return;
        }
        if (error.kind === 'server' && (error.status === 404 || error.status === 409)) {
            form.value?.setErrors([{ message: t(error.status === 404 ? 'system.missing' : 'system.conflict') }]);
            void loadPage();
            return;
        }
        if (error.kind === 'server' && error.status === 400) {
            form.value?.setErrors([{ message: t(editing.value ? 'system.editRejected' : 'system.rejected') }]);
            return;
        }
    }
    form.value?.setErrors([{ message: t('system.saveFailed') }]);
}
</script>

<template>
    <section class="user-directory grid min-w-0 grid-cols-1 gap-4" aria-labelledby="user-directory-title">
        <header class="flex flex-wrap items-center justify-between gap-2.5">
            <div>
                <h1 id="user-directory-title">{{ t('system.users') }}</h1>
                <p v-if="canManage">{{ t('system.description') }}</p>
            </div>
            <a-button v-if="canManage" type="primary" @click="openEditor()">
                {{ t('system.create') }}
            </a-button>
        </header>
        <a-empty v-if="!canManage" :description="t('system.denied')" />
        <template v-else>
            <a-alert
                v-if="savedNotice"
                type="success"
                show-icon
                role="status"
                class="wrap-anywhere"
                :message="t(savedNotice.key, { name: savedNotice.name })"
            />
            <a-alert v-if="failure" type="error" show-icon :message="t(loadError)">
                <template #action
                    ><a-button size="small" @click="retry()">{{ t('system.retry') }}</a-button></template
                >
            </a-alert>
            <div v-if="loading" role="status">
                <span :class="{ 'sr-only': !loaded }">{{ t('system.loading') }}</span>
                <a-skeleton v-if="!loaded" :paragraph="{ rows: 5 }" aria-hidden="true" />
            </div>
            <prism-data-grid v-if="users.length" :rows="users" row-key="id" :paging="false" :aria-busy="loading">
                <prism-data-grid-column id="userName" field="userName" :title="t('system.username')" />
                <prism-data-grid-column id="email" field="email" :title="t('system.email')" />
                <prism-data-grid-column id="isActive" field="isActive" :title="t('system.status')" cell-slot="status" />
                <prism-data-grid-column
                    id="edit"
                    field="id"
                    :title="t('system.actions')"
                    cell-slot="edit"
                    :width="164"
                />
                <template #status="{ row }">
                    <a-tag :color="row.isActive ? 'success' : 'default'">{{
                        t(row.isActive ? 'system.active' : 'system.inactive')
                    }}</a-tag>
                </template>
                <template #edit="{ row }">
                    <a-button
                        size="small"
                        type="link"
                        :disabled="loading"
                        :aria-label="t('system.viewUser', { name: row.userName || row.id })"
                        @click="details = { ...row }"
                    >
                        {{ t('system.details') }}
                    </a-button>
                    <a-button
                        size="small"
                        type="text"
                        :disabled="loading"
                        :aria-label="t('system.editUser', { name: row.userName ?? row.id })"
                        @click="openEditor(row)"
                    >
                        {{ t('system.edit') }}
                    </a-button>
                </template>
            </prism-data-grid>
            <a-empty v-else-if="loaded" :description="t('system.empty')" />
            <footer v-if="loaded" class="flex flex-wrap items-center justify-end gap-2.5">
                <a-button :disabled="page === 1 || loading" @click="loadPage(page - 1)">{{
                    t('system.previous')
                }}</a-button>
                <span>{{ t('system.page', { page }) }}</span>
                <a-button :disabled="!hasMore || loading" @click="nextPage()">{{ t('system.next') }}</a-button>
            </footer>
            <a-modal
                :open="!!details"
                :title="t('system.snapshot')"
                centered
                destroy-on-close
                @cancel="details = undefined"
            >
                <a-descriptions v-if="details" class="wrap-anywhere" :column="1" size="small">
                    <a-descriptions-item :label="t('system.username')">{{
                        details.userName || t('system.missingValue')
                    }}</a-descriptions-item>
                    <a-descriptions-item :label="t('system.email')">{{
                        details.email || t('system.missingValue')
                    }}</a-descriptions-item>
                    <a-descriptions-item :label="t('system.status')">{{
                        t(details.isActive ? 'system.active' : 'system.inactive')
                    }}</a-descriptions-item>
                    <a-descriptions-item :label="t('system.userId')">{{ details.id }}</a-descriptions-item>
                    <a-descriptions-item :label="t('system.tenantId')">{{
                        details.tenantId || t('system.missingValue')
                    }}</a-descriptions-item>
                </a-descriptions>
                <template #footer
                    ><a-button @click="details = undefined">{{ t('system.close') }}</a-button></template
                >
            </a-modal>
        </template>
        <a-modal
            v-model:open="dialogOpen"
            centered
            destroy-on-close
            :title="t(editing ? 'system.editTitle' : 'system.create')"
            :footer="null"
            :width="480"
            :closable="!saving"
            :mask-closable="!saving"
            :keyboard="!saving"
        >
            <prism-form
                v-if="dialogOpen"
                ref="form"
                :initial-values="draft"
                :fields="fields"
                :submit-action="saveUser"
                @success="handleSaved"
                @submit-error="handleSaveError"
            >
                <template #email="{ control }"
                    ><a-input v-bind="control" inputmode="email" :maxlength="256"
                /></template>
                <template #password="{ control }"
                    ><a-input v-bind="control" type="password" autocomplete="new-password" :maxlength="256"
                /></template>
                <template #actions="{ submitting }">
                    <a-button html-type="submit" type="primary" :loading="submitting" :disabled="submitting">{{
                        t(editing ? 'system.saveChanges' : 'system.save')
                    }}</a-button>
                    <a-button :disabled="submitting" @click="dialogOpen = false">{{ t('system.cancel') }}</a-button>
                </template>
            </prism-form>
        </a-modal>
    </section>
</template>

<style scoped lang="scss">
.user-directory {
    h1 {
        margin: 0;
    }

    p {
        color: var(--m-secondary);
        margin: 4px 0 0;
    }
}
</style>
