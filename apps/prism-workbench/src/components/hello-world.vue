<script setup lang="ts">
import { ref } from 'vue';
import AButton from 'ant-design-vue/es/button';
import ALink from 'ant-design-vue/es/typography/Link';

defineProps<{ msg: string }>();

const clickCount = ref(0);
</script>

<template>
    <h1>{{ msg }}</h1>

    <div class="card">
        <a-button @click="clickCount++">count is {{ clickCount }}</a-button>
        <p>
            Edit
            <code>components/hello-world.vue</code> to test HMR
        </p>
    </div>

    <p>
        Check out
        <a-link href="https://vuejs.org/guide/quick-start.html#local" target="_blank">create-vue</a-link>, the official
        Vue + Vite starter
    </p>
    <p>
        Install
        <a-link href="https://github.com/vuejs/language-tools" target="_blank">Volar</a-link>
        in your IDE for a better DX
    </p>
    <p class="read-the-docs">Click on the Vite and Vue logos to learn more</p>
</template>

<style scoped lang="scss">
.read-the-docs {
    color: #888;
}
</style>
