<script setup lang="ts">
import { computed, onActivated, onDeactivated, onMounted, ref, useId, watchEffect } from 'vue';
import { Avatar as AAvatar, Radio as ARadio, RadioGroup as ARadioGroup, Skeleton as ASkeleton } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const CONTACTS = {
    Lin: { name: 'Lin Chen', email: 'lin@example.org', team: '财务部', teamEn: 'Finance' },
    Mia: { name: 'Mia Li', email: 'mia@example.org', team: '采购部', teamEn: 'Procurement' },
    Alex: { name: 'Alex Wu', email: 'alex@example.org', team: '运营部', teamEn: 'Operations' },
};
type ContactId = keyof typeof CONTACTS;
const { locale } = useI18n();
const groupName = useId();
const selectedId = ref<ContactId>('Lin');
const loadedId = ref<ContactId>();
const isActive = ref(false);
const canAnimate = ref(false);
const isLoading = computed(() => selectedId.value !== loadedId.value);
const contact = computed(() => CONTACTS[selectedId.value]);

onMounted(() => (isActive.value = true));
onActivated(() => (isActive.value = true));
onDeactivated(() => (isActive.value = false));

watchEffect((onCleanup) => {
    if (!isActive.value || !isLoading.value) {
        return;
    }
    const id = selectedId.value;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    /** 只在等待资料期间同步系统偏好，减少动画时关闭骨架渐变。 */
    function syncMotion() {
        canAnimate.value = !motion.matches;
    }
    syncMotion();
    motion.addEventListener('change', syncMotion);
    const timer = setTimeout(() => (loadedId.value = id), 1000);
    onCleanup(() => {
        clearTimeout(timer);
        motion.removeEventListener('change', syncMotion);
    });
});
</script>

<template>
    <div class="grid w-full grid-cols-1 gap-3">
        <a-radio-group
            v-model:value="selectedId"
            :name="groupName"
            role="radiogroup"
            :aria-label="locale === 'en' ? 'Contact' : '联系人'"
        >
            <a-radio v-for="(_, id) in CONTACTS" :key="id" :value="id">{{ id }}</a-radio>
        </a-radio-group>
        <div role="status">
            <template v-if="isLoading">{{
                locale === 'en' ? `Loading ${selectedId}…` : `正在读取 ${selectedId} 的资料…`
            }}</template>
            <template v-else>{{ locale === 'en' ? `Loaded ${selectedId}` : `已读取 ${selectedId} 的资料` }}</template>
        </div>
        <div :aria-busy="isLoading">
            <a-skeleton
                v-if="isLoading"
                aria-hidden="true"
                avatar
                :active="canAnimate"
                :paragraph="{ rows: 2, width: ['75%', '50%'] }"
            />
            <div v-else class="flex items-start gap-4">
                <a-avatar size="large" aria-hidden="true">{{ selectedId[0] }}</a-avatar>
                <div class="grid min-w-0 gap-2 wrap-anywhere">
                    <strong>{{ contact.name }}</strong>
                    <span>{{ contact.email }}</span>
                    <span>{{ locale === 'en' ? contact.teamEn : contact.team }}</span>
                </div>
            </div>
        </div>
    </div>
</template>
