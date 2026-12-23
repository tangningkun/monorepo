<script setup lang="ts">
import { computed, onActivated, onDeactivated, ref, watch } from 'vue';
import { Button as AButton, Empty as AEmpty, Input as AInput, Skeleton as ASkeleton } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const MEMBERS = ['lin.chen', 'alex.wu', 'mia.li'];
const { locale } = useI18n();
const query = ref('');
const isActive = ref(true);
const searchRef = ref<{ focus(): void }>();
const term = computed(() => query.value.trim().toLowerCase());
const loadedTerm = ref('');
const isLoading = computed(() => term.value !== loadedTerm.value);
const members = computed(() => MEMBERS.filter((name) => name.includes(loadedTerm.value)));

/** 返回搜索控件和结果状态的本地化文案。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);

onActivated(() => (isActive.value = true));
onDeactivated(() => (isActive.value = false));
watch([term, isActive], ([value, active], _, onCleanup) => {
    if (!active || !isLoading.value) {
        return;
    }
    if (!value) {
        loadedTerm.value = '';
        return;
    }
    const timer = setTimeout(() => (loadedTerm.value = value), 600);
    onCleanup(() => clearTimeout(timer));
});

/** 从空结果恢复全部成员，并把焦点移回搜索框。 */
function clearSearch() {
    query.value = '';
    searchRef.value?.focus();
}
</script>

<template>
    <div class="grid w-full grid-cols-1 gap-3">
        <a-input
            ref="searchRef"
            v-model:value="query"
            type="search"
            :aria-label="label('搜索成员账号', 'Search members')"
            :placeholder="label('输入账号，如 lin', 'Account name, e.g. lin')"
            allow-clear
        />
        <div role="status">
            {{
                isLoading
                    ? label('正在查找成员…', 'Finding members…')
                    : label(`找到 ${members.length} 人`, `Members found: ${members.length}`)
            }}
        </div>
        <div :aria-busy="isLoading">
            <a-skeleton
                v-if="isLoading"
                round
                :title="false"
                :paragraph="{ rows: 3, width: ['55%', '40%', '50%'] }"
                aria-hidden="true"
            />
            <ul v-else-if="members.length" class="grid gap-2">
                <li v-for="name in members" :key="name">{{ name }}</li>
            </ul>
            <a-empty
                v-else
                :image="AEmpty.PRESENTED_IMAGE_SIMPLE"
                :description="label('没有匹配的账号', 'No matching accounts')"
            >
                <a-button @click="clearSearch">{{ label('清除筛选', 'Clear filter') }}</a-button>
            </a-empty>
        </div>
    </div>
</template>
