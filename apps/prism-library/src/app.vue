<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useMicro, type PublicPage } from '@prism/micro';
import PageOutlet from '@prism/micro/page-outlet';
import { pageSections } from '@prism/micro/registration';
import { SysUiStandaloneBar, SysUiModuleIcon, useI18n, useLocalizedTitle } from '@prism/ui';
import { examples, library } from './catalog';

const { host } = useMicro();
const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const getLocalizedTitle = useLocalizedTitle();
const sections = pageSections(library.pages, library.groups);
const pageTitle = computed(() => {
    const page = library.pages.find(({ id }) => id === route.name);
    return page ? getLocalizedTitle(page) : t('library.title');
});

function getExampleProps(page: PublicPage) {
    if (examples.some(({ id }) => id === page.id)) {
        return { id: page.id, title: getLocalizedTitle(page) };
    }
}

function handlePageChange(event: Event) {
    void router.push({ name: (event.target as HTMLSelectElement).value });
}
</script>

<template>
    <sys-ui-standalone-bar v-if="!host" :page-title="pageTitle" />
    <div :class="{ 'm-standalone library-layout': !host }">
        <nav v-if="!host" class="m-card library-nav" :aria-label="t('library.navigation')">
            <select :aria-label="t('library.choose')" :value="route.name" @change="handlePageChange">
                <optgroup
                    v-for="section in sections"
                    :key="section.group?.id"
                    :label="section.group ? getLocalizedTitle(section.group) : t('library.title')"
                >
                    <option v-for="page in section.pages" :key="page.id" :value="page.id">
                        {{ getLocalizedTitle(page) }}
                    </option>
                </optgroup>
            </select>
            <div v-for="section in sections" :key="section.group?.id">
                <strong>{{ section.group ? getLocalizedTitle(section.group) : t('library.title') }}</strong>
                <router-link v-for="page in section.pages" :key="page.id" :to="{ name: page.id }">
                    <sys-ui-module-icon :icon="page.icon" size="md" />{{ getLocalizedTitle(page) }}
                </router-link>
            </div>
        </nav>
        <div class="library-content">
            <page-outlet :catalog="library" :view-props="getExampleProps" />
        </div>
    </div>
</template>
