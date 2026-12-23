<script setup lang="ts">
import { computed, type Component } from 'vue';
import { Icon, type IconifyIcon } from '@iconify/vue/offline';
import { icons, iconSize, isIconName, type IconName, type IconSize } from './registry';

const props = defineProps<{ name?: IconName; icon?: Component; size?: IconSize }>();
const iconDimension = computed(() => iconSize(props.size));
const namedIcon = computed<Component | IconifyIcon>(() =>
    props.name && isIconName(props.name) ? icons[props.name] : icons.grid,
);
const iconifyIcon = computed(() => (!props.icon && isIconData(namedIcon.value) ? namedIcon.value : undefined));
const svgComponent = computed(() => props.icon ?? (isIconData(namedIcon.value) ? icons.grid : namedIcon.value));

/** 区分离线 Iconify 描述与本地 Vue 图标，供渲染时选择对应入口。 */
function isIconData(icon: Component | IconifyIcon): icon is IconifyIcon {
    return 'body' in icon && typeof icon.body === 'string';
}
</script>

<template>
    <Icon
        v-if="iconifyIcon"
        class="m-icon"
        :icon="iconifyIcon"
        :width="iconDimension"
        :height="iconDimension"
        aria-hidden="true"
        focusable="false"
    />
    <component
        :is="svgComponent"
        v-else
        class="m-icon"
        :width="iconDimension"
        :height="iconDimension"
        :stroke-width="1.8"
        aria-hidden="true"
        focusable="false"
    />
</template>
