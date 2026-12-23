<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import { Breadcrumb as ABreadcrumb, Button as AButton, Input as AInput } from 'ant-design-vue';
import { useI18n, useLocalizedTitle } from '@prism/ui';
import { createSearchMatcher } from '@prism/utils';

const { locale } = useI18n();
const getLocalizedTitle = useLocalizedTitle();
const MEMBERS = [
    { id: 'lin', title: '林溪', titleEn: 'Lin', role: 'PM' },
    { id: 'chen', title: '陈雨', titleEn: 'Chen', role: 'UX' },
    { id: 'zhou', title: '周宁', titleEn: 'Zhou', role: 'QA' },
];
type Member = (typeof MEMBERS)[number];
const query = ref('');
const member = ref<Member>();
const currentRef = ref<HTMLElement>();
const matches = computed(() => {
    const matchesQuery = createSearchMatcher(query.value);
    return MEMBERS.filter(({ title, titleEn, role }) => matchesQuery(`${title} ${titleEn} ${role}`));
});
const routes = computed(() => {
    const list = { path: 'members', breadcrumbName: locale.value === 'en' ? 'Members' : '成员列表' };
    return member.value ? [list, { path: member.value.id, breadcrumbName: getLocalizedTitle(member.value) }] : [list];
});

/** 在结果与成员资料之间切换，只更新选中的成员，不重置搜索词或写入浏览器历史。 */
async function showMember(selected?: Member) {
    member.value = selected;
    await nextTick();
    currentRef.value?.focus({ preventScroll: true });
}
</script>

<template>
    <div class="grid w-full grid-cols-1 gap-3">
        <a-breadcrumb :routes="routes" separator="›" :aria-label="locale === 'en' ? 'Member path' : '成员路径'">
            <template #itemRender="{ route }">
                <a-button v-if="member && route.path === 'members'" size="small" type="link" @click="showMember()">{{
                    route.breadcrumbName
                }}</a-button>
                <span v-else ref="currentRef" tabindex="-1" aria-current="page">{{ route.breadcrumbName }}</span>
            </template>
        </a-breadcrumb>
        <div v-if="member" class="flex flex-wrap gap-3">
            <strong>{{ getLocalizedTitle(member) }} · {{ member.role }}</strong>
            <span class="text-(--m-secondary)">{{ member.id }}@example.com</span>
        </div>
        <div v-else class="flex flex-wrap items-center gap-2">
            <div class="w-56 max-w-full">
                <a-input
                    v-model:value="query"
                    allow-clear
                    :aria-label="locale === 'en' ? 'Filter members' : '筛选成员'"
                    :placeholder="locale === 'en' ? 'Name or role' : '姓名或岗位'"
                />
            </div>
            <a-button v-for="item in matches" :key="item.id" @click="showMember(item)"
                >{{ getLocalizedTitle(item) }} · {{ item.role }}</a-button
            >
            <output v-if="!matches.length">{{ locale === 'en' ? 'No matching members' : '没有匹配的成员' }}</output>
        </div>
    </div>
</template>
