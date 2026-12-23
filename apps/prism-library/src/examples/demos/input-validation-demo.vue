<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import { Input as AInput } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
const hintId = useId();
const handle = ref('');
const touched = ref(false);
const valid = computed(() => /^[a-z][a-z0-9_]{2,15}$/i.test(handle.value));
</script>

<template>
    <a-input
        v-model:value="handle"
        :aria-label="locale === 'en' ? 'Public handle' : '公开用户名'"
        :status="touched && !valid ? 'error' : ''"
        :aria-invalid="touched && !valid"
        :aria-describedby="hintId"
        placeholder="prism_web"
        allow-clear
        @blur="touched = true"
    >
        <template #prefix>@</template>
    </a-input>
    <span :id="hintId" role="status" class="text-(--m-secondary)">
        <template v-if="valid">{{ locale === 'en' ? 'Valid format' : '格式正确' }}</template>
        <template v-else>
            <strong v-if="touched" class="text-(--m-negative)">{{
                locale === 'en' ? 'Check the format:' : '请检查格式：'
            }}</strong>
            {{
                locale === 'en'
                    ? 'Use 3–16 letters, digits or underscores, starting with a letter.'
                    : '用 3–16 位英文字母、数字或下划线，以字母开头。'
            }}
        </template>
    </span>
</template>
