<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue';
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
    SysUiButton,
    SysUiDataGrid,
    SysUiDataGridColumn,
    SysUiDialog,
    SysUiEmpty,
    SysUiForm,
    SysUiInput,
    SysUiTag,
    useI18n,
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
const users = shallowRef<ArchUser[]>([]);
const page = ref(1);
const hasMore = ref(false);
const loading = ref(false);
const loadError = ref('');
const savedNotice = shallowRef<{ key: 'system.created' | 'system.updated'; name: string }>();
const dialogOpen = ref(false);
const saving = ref(false);
const editing = shallowRef<ArchUser>();
const draft = shallowRef<UserEditor>({ ...blankUser });
const form = ref<FormHandle<UserEditor>>();
const editingOwnAccount = computed(() => !!editing.value && editing.value.id === snapshot.value?.user.id);
let read: AbortController | undefined;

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

function openEditor(user?: ArchUser) {
    editing.value = user;
    draft.value = user
        ? { ...blankUser, userName: user.userName ?? '', email: user.email ?? '', isActive: user.isActive }
        : { ...blankUser };
    savedNotice.value = undefined;
    dialogOpen.value = true;
}

async function loadPage(target = page.value) {
    if (!canManage.value) {
        return;
    }
    read?.abort();
    const request = new AbortController();
    read = request;
    loading.value = true;
    loadError.value = '';
    try {
        const result = await session.run((signal) =>
            api.list((target - 1) * pageSize, pageSize, AbortSignal.any([signal, request.signal])),
        );
        if (!request.signal.aborted) {
            users.value = result.items;
            page.value = target;
            hasMore.value = result.hasMore;
        }
    } catch (error) {
        if (!request.signal.aborted) {
            loadError.value =
                isRequestFailure(error) && error.kind === 'forbidden' ? 'system.denied' : 'system.loadFailed';
        }
    } finally {
        if (read === request) {
            read = undefined;
            loading.value = false;
        }
    }
}

watch(
    canManage,
    (allowed) => {
        if (allowed) {
            void loadPage(1);
        } else {
            read?.abort();
            dialogOpen.value = false;
            users.value = [];
            savedNotice.value = undefined;
        }
    },
    { immediate: true },
);
onBeforeUnmount(() => read?.abort());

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

function handleSaved(user: UserEditor) {
    dialogOpen.value = false;
    savedNotice.value = { key: editing.value ? 'system.updated' : 'system.created', name: user.userName };
    void loadPage(editing.value ? page.value : 1);
}

function handleSaveError(error: unknown) {
    if (isRequestFailure(error)) {
        if (error.kind === 'validation') {
            form.value?.setErrors(
                error.fields.map(({ field, code }) => {
                    const member = field.split('.').at(-1)?.toLowerCase();
                    return {
                        path: fields.value.find(({ path }) => path.toLowerCase() === member)?.path,
                        message: t(code === 'self_disable' ? 'system.ownAccount' : 'system.invalid'),
                    };
                }),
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
    <section class="user-directory" aria-labelledby="user-directory-title">
        <header>
            <div>
                <h1 id="user-directory-title">{{ t('system.users') }}</h1>
                <p v-if="canManage">{{ t('system.description') }}</p>
            </div>
            <sys-ui-button v-if="canManage" variant="primary" @click="openEditor()">
                {{ t('system.create') }}
            </sys-ui-button>
        </header>
        <sys-ui-empty v-if="!canManage" :description="t('system.denied')" />
        <template v-else>
            <p v-if="savedNotice" class="notice" role="status">{{ t(savedNotice.key, { name: savedNotice.name }) }}</p>
            <div v-if="loadError" class="notice" role="alert">
                {{ t(loadError) }}
                <sys-ui-button @click="loadPage()">{{ t('system.retry') }}</sys-ui-button>
            </div>
            <p v-if="loading" role="status">{{ t('system.loading') }}</p>
            <sys-ui-data-grid v-if="users.length" :rows="users" row-key="id" :paging="false">
                <sys-ui-data-grid-column id="userName" field="userName" :title="t('system.username')" />
                <sys-ui-data-grid-column id="email" field="email" :title="t('system.email')" />
                <sys-ui-data-grid-column
                    id="isActive"
                    field="isActive"
                    :title="t('system.status')"
                    cell-slot="status"
                />
                <sys-ui-data-grid-column id="edit" field="id" :title="t('system.actions')" cell-slot="edit" />
                <template #status="{ row }">
                    <sys-ui-tag :tone="row.isActive ? 'success' : 'neutral'">{{
                        t(row.isActive ? 'system.active' : 'system.inactive')
                    }}</sys-ui-tag>
                </template>
                <template #edit="{ row }">
                    <sys-ui-button
                        size="sm"
                        variant="text"
                        :disabled="loading"
                        :aria-label="t('system.editUser', { name: row.userName ?? row.id })"
                        @click="openEditor(row)"
                    >
                        {{ t('system.edit') }}
                    </sys-ui-button>
                </template>
            </sys-ui-data-grid>
            <sys-ui-empty v-else-if="!loading && !loadError" :description="t('system.empty')" />
            <footer>
                <sys-ui-button :disabled="page === 1 || loading" @click="loadPage(page - 1)">{{
                    t('system.previous')
                }}</sys-ui-button>
                <span>{{ t('system.page', { page }) }}</span>
                <sys-ui-button :disabled="!hasMore || loading" @click="loadPage(page + 1)">{{
                    t('system.next')
                }}</sys-ui-button>
            </footer>
        </template>
        <sys-ui-dialog
            v-model:open="dialogOpen"
            :title="t(editing ? 'system.editTitle' : 'system.create')"
            :before-close="() => !saving"
        >
            <sys-ui-form
                v-if="dialogOpen"
                ref="form"
                :initial-values="draft"
                :fields="fields"
                :submit-action="saveUser"
                @success="handleSaved"
                @submit-error="handleSaveError"
            >
                <template #email="{ control }"
                    ><sys-ui-input v-bind="control" inputmode="email" maxlength="256"
                /></template>
                <template #password="{ control }"
                    ><sys-ui-input v-bind="control" type="password" autocomplete="new-password" maxlength="256"
                /></template>
                <template #actions="{ submitting }">
                    <sys-ui-button native-type="submit" variant="primary" :loading="submitting">{{
                        t(editing ? 'system.saveChanges' : 'system.save')
                    }}</sys-ui-button>
                    <sys-ui-button :disabled="submitting" @click="dialogOpen = false">{{
                        t('system.cancel')
                    }}</sys-ui-button>
                </template>
            </sys-ui-form>
        </sys-ui-dialog>
    </section>
</template>

<style scoped lang="scss">
.user-directory {
    display: grid;
    gap: 16px;

    header,
    footer {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 10px;
    }

    header {
        justify-content: space-between;
    }

    footer {
        justify-content: flex-end;
    }

    h1 {
        margin: 0;
    }

    p {
        color: var(--m-secondary);
        margin: 4px 0 0;
    }

    .notice {
        padding: 12px;
        border-radius: var(--m-radius-md);
        background: var(--m-soft);
    }
}
</style>
