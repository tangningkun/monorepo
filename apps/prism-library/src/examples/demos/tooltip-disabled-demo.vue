<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, useId } from 'vue';
import { Button as AButton, Checkbox as ACheckbox, Tooltip as ATooltip } from 'ant-design-vue';
import { useI18n, useTooltipOpen } from '@prism/ui';

const { locale } = useI18n();
const isVerified = ref(false);
const isSubmitted = ref(false);
const reasonId = useId();
const triggerRef = ref<HTMLElement>();
const isOpen = useTooltipOpen(triggerRef);
const verificationRef = shallowRef<{ focus: () => void }>();
const newClaimRef = shallowRef<{ focus: () => void }>();
const submitLabel = computed(() => (locale.value === 'en' ? 'Submit claim' : '提交报销单'));
const reason = computed(() =>
    locale.value === 'en' ? 'Verify the receipt amount before submitting.' : '请先核对发票金额，再提交报销单。',
);

/** 提交后让焦点跟随可执行操作，而不是随提交按钮一起消失。 */
async function submitClaim() {
    isSubmitted.value = true;
    await nextTick();
    newClaimRef.value?.focus();
}

/** 新报销单须重新核对金额，焦点回到核对项。 */
async function resetClaim() {
    isSubmitted.value = false;
    isVerified.value = false;
    await nextTick();
    verificationRef.value?.focus();
}
</script>

<template>
    <div class="relative flex flex-wrap items-center gap-3">
        <a-checkbox ref="verificationRef" v-model:checked="isVerified" :disabled="isSubmitted" @change="isOpen = false">
            {{ locale === 'en' ? 'Receipt amount verified' : '发票金额已核对' }} · ¥ 128.00
        </a-checkbox>
        <a-tooltip
            v-if="!isVerified"
            v-model:open="isOpen"
            :trigger="['hover', 'focus']"
            :mouse-enter-delay="0"
            placement="topLeft"
            destroy-tooltip-on-hide
            :get-popup-container="(trigger) => trigger.parentElement ?? trigger"
        >
            <template #title
                ><span :id="reasonId">{{ reason }}</span></template
            >
            <span
                ref="triggerRef"
                tabindex="0"
                role="group"
                :aria-label="submitLabel"
                :aria-describedby="isOpen ? reasonId : undefined"
                class="inline-block cursor-not-allowed rounded-(--m-radius-sm) focus-visible:outline-2 focus-visible:outline-(--m-primary)"
            >
                <a-button type="primary" class="pointer-events-none!" disabled>{{ submitLabel }}</a-button>
            </span>
        </a-tooltip>
        <a-button v-else-if="!isSubmitted" type="primary" @click="submitClaim">{{ submitLabel }}</a-button>
        <template v-else>
            <output class="text-(--m-primary)">{{ locale === 'en' ? 'Submitted' : '已提交' }}</output>
            <a-button ref="newClaimRef" @click="resetClaim">{{
                locale === 'en' ? 'New claim' : '新建报销单'
            }}</a-button>
        </template>
    </div>
</template>
