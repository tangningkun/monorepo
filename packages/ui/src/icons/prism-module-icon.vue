<script setup lang="ts">
import { isIconName, iconSize, type IconSize } from './registry';
import PrismIcon from './prism-icon.vue';

withDefaults(defineProps<{ icon: string; size?: IconSize }>(), { size: 'lg' });
</script>

<template>
    <prism-icon v-if="isIconName(icon)" :name="icon" :size="size" />
    <!-- 兼容旧清单中的 SVG path。 -->
    <svg
        v-else-if="/^[mM][\s\d.-]/.test(icon)"
        class="m-icon"
        :width="iconSize(size)"
        :height="iconSize(size)"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linejoin="round"
        stroke-linecap="round"
        aria-hidden="true"
    >
        <path :d="icon" />
    </svg>
    <prism-icon v-else name="grid" :size="size" />
</template>
