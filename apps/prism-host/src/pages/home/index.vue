<script setup lang="ts">
import { Alert as AAlert, Button as AButton, Input as AInput, Pagination as APagination } from 'ant-design-vue';
import { computed, nextTick, onUnmounted, ref, watch } from 'vue';
import { storeToRefs } from '@prism/stores';
import { PrismIcon, PrismModuleIcon, useI18n, useLocalizedTitle } from '@prism/ui';
import { discovery, hasOfflineAccess, isDiscovered, isDiscovering, modules, sources } from '@/modules';
import type { ShellPage } from '@/modules/registry';
import { indexModule, matchesSearch, resolvePageKeys } from '@/modules/search';
import { clearRecentPages, readFavoritePages, readRecentPages, saveFavoritePages } from '@/router/home';
import { session } from '@/session';
import { usePreferencesStore } from '@/stores/preferences';

const emit = defineEmits<{ search: [] }>();
const { locale, t } = useI18n();
const getLocalizedTitle = useLocalizedTitle();
const { timeZone } = storeToRefs(usePreferencesStore());
const recentKeys = ref(readRecentPages());
const favoriteKeys = ref<string[]>([]);
const storageError = ref<'favoritesReadFailed' | 'storageFailed'>();
const feedback = ref<{ key: 'favoriteAdded' | 'favoriteRemoved' | 'recentCleared'; page?: ShellPage }>();
const view = ref<'apps' | 'pages'>('apps');
const query = ref('');
const selectedModule = ref('');
const pageNumber = ref(1);
const pageSize = 8;
const filterInputRef = ref<{ focus(): void }>();
const directoryRef = ref<HTMLElement>();
const shortcutsTitleRef = ref<HTMLHeadingElement>();
const recentTitleRef = ref<HTMLHeadingElement>();
const currentTime = ref(Date.now());
const clockTimer = window.setInterval(() => {
    currentTime.value = Date.now();
}, 30_000);
onUnmounted(() => window.clearInterval(clockTimer));

try {
    favoriteKeys.value = readFavoritePages();
} catch {
    storageError.value = 'favoritesReadFailed';
}

const dateFormatter = computed(
    () => new Intl.DateTimeFormat(locale.value, { timeZone: timeZone.value, dateStyle: 'full' }),
);
const timeFormatter = computed(
    () =>
        new Intl.DateTimeFormat(locale.value, {
            timeZone: timeZone.value,
            hour: '2-digit',
            minute: '2-digit',
            hourCycle: 'h23',
        }),
);
const pageIndex = computed(() => modules.value.flatMap(indexModule));
const favoritePages = computed(() => resolvePageKeys(pageIndex.value, favoriteKeys.value));
const recentPages = computed(() => resolvePageKeys(pageIndex.value, recentKeys.value));
const filteredPages = computed(() =>
    pageIndex.value.filter(
        ({ module, text }) =>
            (!selectedModule.value || module.name === selectedModule.value) && matchesSearch(text, query.value),
    ),
);
const apps = computed(() => {
    const matches = new Set(filteredPages.value.map(({ module }) => module.name));
    return modules.value
        .filter((module) => matches.has(module.name))
        .map((module) => ({
            module,
            landing: module.pages.find((page) => page.path === module.path) ?? module.pages[0],
            description: locale.value === 'en' ? module.descriptionEn || module.description : module.description,
        }));
});
const resultCount = computed(() => (view.value === 'apps' ? apps.value.length : filteredPages.value.length));
const visiblePages = computed(() =>
    filteredPages.value.slice((pageNumber.value - 1) * pageSize, pageNumber.value * pageSize),
);
const hasFilters = computed(() => !!query.value.trim() || !!selectedModule.value);
const overview = computed(
    () =>
        [
            { icon: 'grid', title: 'availableApps', value: modules.value.length, hint: 'availableHint' },
            { icon: 'icons', title: 'availablePages', value: pageIndex.value.length, hint: 'pagesHint' },
            { icon: 'pin', title: 'favoriteCount', value: favoritePages.value.length, hint: 'favoritesHint' },
        ] as const,
);
const guides = [
    { icon: 'search', title: 'findGuide', text: 'findGuideText' },
    { icon: 'pin', title: 'favoritesGuide', text: 'favoritesGuideText' },
    { icon: 'lock', title: 'accessGuide', text: 'accessGuideText' },
] as const;
const emptyDirectory = computed(() => {
    if (!isDiscovered.value) {
        return { title: 'module.discovering' };
    }
    if (!sources.length) {
        return { title: 'module.disabled', description: 'module.enable' };
    }
    return hasOfflineAccess.value
        ? { title: 'home.appsOffline', description: 'home.offlineHelp' }
        : { title: 'home.noApps', description: 'module.noPages' };
});

watch([query, selectedModule, view], () => {
    pageNumber.value = 1;
});
watch(
    () => filteredPages.value.length,
    (count) => {
        pageNumber.value = Math.min(pageNumber.value, Math.max(1, Math.ceil(count / pageSize)));
    },
);
watch(modules, (available) => {
    if (selectedModule.value && !available.some((module) => module.name === selectedModule.value)) {
        selectedModule.value = '';
    }
});

/** 用稳定页面键判断是否在当前账号的收藏列表中。 */
function isFavorite(key: string) {
    return favoriteKeys.value.includes(key);
}

/** 为收藏切换按钮生成包含页面名称和下一步动作的读屏文本。 */
function favoriteLabel(page: ShellPage) {
    return t(isFavorite(page.key) ? 'home.removeFavorite' : 'home.addFavorite', { title: getLocalizedTitle(page) });
}

/** 保存成功后才更新收藏；原按钮随列表移除时将焦点还给标题。 */
function toggleFavorite(page: ShellPage, event: Event) {
    const removing = isFavorite(page.key);
    const keys = removing ? favoriteKeys.value.filter((key) => key !== page.key) : [...favoriteKeys.value, page.key];
    try {
        saveFavoritePages(keys);
    } catch {
        storageError.value = 'storageFailed';
        feedback.value = undefined;
        return;
    }
    favoriteKeys.value = keys;
    storageError.value = undefined;
    feedback.value = { key: removing ? 'favoriteRemoved' : 'favoriteAdded', page };
    const trigger = event.currentTarget;
    nextTick(() => {
        if (trigger instanceof HTMLElement && !trigger.isConnected) {
            shortcutsTitleRef.value?.focus();
        }
    });
}

/** 清除本账号最近访问记录；存储异常时保留当前列表并提示。 */
function clearRecent() {
    try {
        clearRecentPages();
    } catch {
        storageError.value = 'storageFailed';
        feedback.value = undefined;
        return;
    }
    recentKeys.value = [];
    storageError.value = undefined;
    feedback.value = { key: 'recentCleared' };
    nextTick(() => recentTitleRef.value?.focus());
}

/** 清空关键字与模块条件并将焦点移回检索框。 */
function resetFilters() {
    query.value = '';
    selectedModule.value = '';
    nextTick(() => filterInputRef.value?.focus());
}

/** 从快捷入口进入页面目录，可选限定模块并滚动到检索区。 */
function browsePages(moduleName = '') {
    resetFilters();
    selectedModule.value = moduleName;
    view.value = 'pages';
    nextTick(() => {
        directoryRef.value?.scrollIntoView({ block: 'start' });
        filterInputRef.value?.focus();
    });
}
</script>

<template>
    <div class="home-page">
        <section class="home-hero" aria-labelledby="home-title">
            <div class="hero-copy">
                <div class="hero-date">
                    <prism-icon name="calendar" size="sm" />
                    <time :datetime="new Date(currentTime).toISOString()"
                        >{{ dateFormatter.format(currentTime) }} · {{ timeFormatter.format(currentTime) }}</time
                    >
                    <span class="hero-zone">{{ timeZone }}</span>
                </div>
                <h1 id="home-title">
                    {{ t('home.welcome', { name: session.snapshot.value?.user.displayName ?? '' }) }}
                </h1>
                <p>{{ t('home.intro') }}</p>
                <div class="flex flex-wrap gap-2.5">
                    <router-link v-if="recentPages[0]" :to="recentPages[0].page.path" class="hero-search">
                        {{ t('home.continue', { title: getLocalizedTitle(recentPages[0].page) }) }}
                        <prism-icon name="arrow" size="sm" />
                    </router-link>
                    <a-button
                        class="hero-search"
                        :class="{ 'hero-search-alt': recentPages.length }"
                        type="text"
                        @click="emit('search')"
                    >
                        <prism-icon name="search" size="sm" />
                        {{ t('search.title') }}
                    </a-button>
                </div>
            </div>
            <div class="hero-art" aria-hidden="true">
                <div class="prism-orbit"></div>
                <div class="prism-object">
                    <span></span>
                    <span></span>
                    <span></span>
                    <span></span>
                </div>
            </div>
        </section>

        <dl class="overview-grid" :aria-label="t('home.overview')">
            <div v-for="item in overview" :key="item.title" class="overview-card">
                <span class="overview-icon"><prism-icon :name="item.icon" /></span>
                <div>
                    <dt>{{ t(`home.${item.title}`) }}</dt>
                    <dd>{{ isDiscovered ? item.value : '—' }}</dd>
                    <small>{{ t(`home.${item.hint}`) }}</small>
                </div>
            </div>
        </dl>

        <section class="shortcuts-section" aria-labelledby="home-shortcuts">
            <header class="section-heading">
                <div>
                    <h2 id="home-shortcuts" ref="shortcutsTitleRef" tabindex="-1">{{ t('home.shortcuts') }}</h2>
                    <p>{{ t('home.shortcutsHint') }}</p>
                </div>
                <a-button type="text" class="text-button" @click="browsePages()">
                    {{ t('home.browsePages') }}<prism-icon name="arrow" size="sm" />
                </a-button>
            </header>
            <a-alert
                v-if="storageError"
                type="error"
                show-icon
                class="storage-error"
                :message="t(`home.${storageError}`)"
            />
            <ul v-if="favoritePages.length" class="shortcut-grid">
                <li v-for="{ module, page } in favoritePages" :key="page.key" class="shortcut-card">
                    <router-link :to="page.path" class="shortcut-link">
                        <span class="recent-icon"><prism-module-icon :icon="page.icon" /></span>
                        <span class="recent-text"
                            ><strong>{{ getLocalizedTitle(page) }}</strong
                            ><small>{{ getLocalizedTitle(module) }}</small></span
                        >
                    </router-link>
                    <a-button
                        type="text"
                        class="m-icon-button favorite-button"
                        :aria-label="favoriteLabel(page)"
                        :title="favoriteLabel(page)"
                        aria-pressed="true"
                        @click="toggleFavorite(page, $event)"
                    >
                        <prism-icon name="unpin" size="sm" />
                    </a-button>
                </li>
            </ul>
            <div v-else class="favorites-empty">
                <span class="empty-icon"><prism-icon name="pin" /></span>
                <div>
                    <strong>{{ t('home.noFavorites') }}</strong>
                    <p>{{ t('home.favoriteHint') }}</p>
                </div>
            </div>
            <p v-if="isDiscovered && favoriteKeys.length > favoritePages.length" class="availability-hint">
                {{ t('home.favoritesUnavailable') }}
            </p>
            <p class="home-feedback" role="status">
                {{
                    feedback
                        ? t(`home.${feedback.key}`, { title: feedback.page ? getLocalizedTitle(feedback.page) : '' })
                        : ''
                }}
            </p>
        </section>

        <div class="home-content">
            <section ref="directoryRef" class="directory-section" aria-labelledby="home-directory">
                <header class="section-heading">
                    <div>
                        <h2 id="home-directory">{{ t('home.directory') }}</h2>
                        <p>{{ t('home.directoryHint') }}</p>
                    </div>
                    <a-button
                        v-if="sources.length"
                        type="text"
                        class="m-icon-button directory-refresh"
                        :aria-label="t('module.detect')"
                        :title="t('module.detect')"
                        :disabled="isDiscovering"
                        @click="discovery.refresh()"
                    >
                        <prism-icon name="refresh" size="sm" />
                    </a-button>
                </header>
                <div v-if="modules.length" class="mb-3 grid gap-3">
                    <div class="directory-toolbar flex flex-wrap gap-2.5">
                        <a-input
                            ref="filterInputRef"
                            v-model:value="query"
                            type="search"
                            allow-clear
                            :aria-label="t('home.filter')"
                            :placeholder="t('home.filterPlaceholder')"
                            ><template #prefix><prism-icon name="search" size="sm" /></template
                        ></a-input>
                        <div class="view-toggle" role="group" :aria-label="t('home.view')">
                            <a-button type="text" :aria-pressed="view === 'apps'" @click="view = 'apps'">
                                <prism-icon name="grid" size="sm" />{{ t('home.appView') }}
                            </a-button>
                            <a-button type="text" :aria-pressed="view === 'pages'" @click="view = 'pages'">
                                <prism-icon name="menu" size="sm" />{{ t('home.pageView') }}
                            </a-button>
                        </div>
                    </div>
                    <div class="app-filters" role="group" :aria-label="t('home.filterApps')">
                        <a-button type="text" :aria-pressed="!selectedModule" @click="selectedModule = ''">
                            {{ t('home.allApps') }}
                        </a-button>
                        <a-button
                            v-for="module in modules"
                            :key="module.name"
                            type="text"
                            :aria-pressed="selectedModule === module.name"
                            @click="selectedModule = module.name"
                        >
                            {{ getLocalizedTitle(module) }}
                        </a-button>
                    </div>
                    <div class="result-summary">
                        <span role="status">{{ t('home.resultCount', { count: resultCount }) }}</span><a-button
                            v-if="hasFilters"
                            type="text"
                            class="text-button"
                            @click="resetFilters"
                        >
                            {{ t('home.clearFilters') }}
                        </a-button>
                    </div>
                </div>
                <ul v-if="modules.length && resultCount && view === 'apps'" class="app-grid">
                    <li v-for="{ module, landing, description } in apps" :key="module.name" class="app-card">
                        <router-link :to="module.path" class="app-card-link">
                            <div class="app-card-body">
                                <span class="app-icon"><prism-module-icon :icon="module.icon" size="lg" /></span>
                                <span class="online-badge">{{ t('home.online') }}</span>
                                <h3>{{ getLocalizedTitle(module) }}</h3>
                                <p v-if="description">{{ description }}</p>
                            </div>
                            <div class="app-card-footer">
                                <span>{{ getLocalizedTitle(landing) }}</span>
                                <small>{{
                                    t(module.pages.length === 1 ? 'home.onePage' : 'home.pageCount', {
                                        count: module.pages.length,
                                    })
                                }}</small>
                            </div>
                        </router-link>
                        <div class="app-card-actions flex items-center justify-between gap-2.5">
                            <a-button
                                type="text"
                                class="text-button"
                                :aria-label="t('home.viewPages', { title: getLocalizedTitle(module) })"
                                @click="browsePages(module.name)"
                            >
                                {{ t('home.pageView') }}<prism-icon name="arrow" size="xs" />
                            </a-button>
                            <a-button
                                type="text"
                                class="m-icon-button favorite-button"
                                :aria-label="favoriteLabel(landing)"
                                :title="favoriteLabel(landing)"
                                :aria-pressed="isFavorite(landing.key)"
                                @click="toggleFavorite(landing, $event)"
                            >
                                <prism-icon :name="isFavorite(landing.key) ? 'unpin' : 'pin'" size="sm" />
                            </a-button>
                        </div>
                    </li>
                </ul>
                <ul v-else-if="modules.length && resultCount" class="page-list">
                    <li v-for="{ module, page, group } in visiblePages" :key="page.key" class="page-item">
                        <router-link :to="page.path" class="page-link">
                            <span class="recent-icon"><prism-module-icon :icon="page.icon" /></span>
                            <span class="recent-text"
                                ><strong>{{ getLocalizedTitle(page) }}</strong
                                ><small
                                    >{{ getLocalizedTitle(module)
                                    }}<template v-if="group"> · {{ getLocalizedTitle(group) }}</template></small
                                ></span
                            >
                        </router-link>
                        <a-button
                            type="text"
                            class="m-icon-button favorite-button"
                            :aria-label="favoriteLabel(page)"
                            :title="favoriteLabel(page)"
                            :aria-pressed="isFavorite(page.key)"
                            @click="toggleFavorite(page, $event)"
                        >
                            <prism-icon :name="isFavorite(page.key) ? 'unpin' : 'pin'" size="sm" />
                        </a-button>
                    </li>
                </ul>
                <div v-else-if="modules.length" class="empty-state" role="status">
                    <span class="empty-icon"><prism-icon name="search" size="lg" /></span>
                    <strong>{{ t('home.noResults') }}</strong>
                    <p>{{ t('home.noResultsHint') }}</p>
                    <a-button type="text" class="text-button" @click="resetFilters">
                        {{ t('home.clearFilters') }}
                    </a-button>
                </div>
                <div v-else class="empty-state" role="status" :aria-busy="!isDiscovered">
                    <span class="empty-icon"><prism-icon name="grid" size="lg" /></span>
                    <strong>{{ t(emptyDirectory.title) }}</strong>
                    <p v-if="emptyDirectory.description">{{ t(emptyDirectory.description) }}</p>
                </div>
                <nav
                    v-if="view === 'pages' && filteredPages.length > pageSize"
                    class="directory-pagination flex flex-wrap items-center gap-3 tabular-nums"
                    :aria-label="t('ui.pagination.label')"
                >
                    <span>{{ t('ui.pagination.total', { count: filteredPages.length }, filteredPages.length) }}</span>
                    <a-pagination
                        v-model:current="pageNumber"
                        :total="filteredPages.length"
                        :page-size="pageSize"
                        :show-size-changer="false"
                        size="small"
                    />
                </nav>
            </section>

            <div class="home-aside">
                <section aria-labelledby="home-recent">
                    <header class="section-heading recent-heading">
                        <h2 id="home-recent" ref="recentTitleRef" tabindex="-1">{{ t('home.recent') }}</h2>
                        <a-button
                            v-if="recentKeys.length"
                            type="text"
                            class="m-icon-button"
                            :aria-label="t('home.clearRecent')"
                            :title="t('home.clearRecent')"
                            @click="clearRecent"
                        >
                            <prism-icon name="trash" size="sm" />
                        </a-button>
                    </header>
                    <ul v-if="recentPages.length" class="recent-list">
                        <li v-for="{ module, page } in recentPages" :key="page.key">
                            <router-link :to="page.path" class="recent-link">
                                <span class="recent-icon"><prism-module-icon :icon="page.icon" /></span>
                                <span class="recent-text">
                                    <strong>{{ getLocalizedTitle(page) }}</strong>
                                    <small v-if="module.hasCatalog">{{ getLocalizedTitle(module) }}</small>
                                </span>
                                <prism-icon name="right" size="xs" />
                            </router-link>
                        </li>
                    </ul>
                    <div v-else class="empty-state" :aria-busy="!isDiscovered">
                        <span class="empty-icon"><prism-icon name="clock" size="lg" /></span>
                        <strong>{{ t(isDiscovered ? 'home.noRecent' : 'home.loadingRecent') }}</strong>
                        <p v-if="isDiscovered">{{ t('home.recentHint') }}</p>
                    </div>
                </section>
                <section class="workspace-guide" aria-labelledby="home-guide">
                    <h2 id="home-guide"><prism-icon name="info" size="sm" />{{ t('home.guide') }}</h2>
                    <details v-for="guide in guides" :key="guide.title">
                        <summary>
                            <prism-icon :name="guide.icon" size="sm" />{{ t(`home.${guide.title}`)
                            }}<prism-icon name="down" size="xs" class="guide-chevron" />
                        </summary>
                        <p>{{ t(`home.${guide.text}`) }}</p>
                    </details>
                    <div class="auto-check"><span></span>{{ t('home.autoCheck') }}</div>
                </section>
            </div>
        </div>
    </div>
</template>

<style scoped lang="scss">
.home-page {
    max-width: 1240px;
    margin-inline: auto;
    container-type: inline-size;
}

.home-hero {
    isolation: isolate;
    position: relative;
    display: flex;
    align-items: center;
    overflow: hidden;
    min-height: 258px;
    padding: clamp(24px, 4.2cqw, 52px);
    color: #fff;
    border-radius: 20px;
    background:
        radial-gradient(ellipse at 78% 105%, color-mix(in srgb, var(--m-solid) 65%, #101631), transparent 65%),
        linear-gradient(120deg, #131b34 18%, #1e2b52 74%, #192445);
}

.hero-copy {
    z-index: 1;
    width: min(74%, 680px);

    h1 {
        margin: 0;
        font-size: clamp(1.85rem, 4.6cqw, 3.75rem);
        font-weight: var(--m-weight-bold);
        letter-spacing: -0.045em;
        overflow-wrap: anywhere;
    }

    p {
        margin: 14px 0 22px;
        color: #e4eaff;
        font-size: clamp(0.9rem, 1.55cqw, 1.05rem);
    }
}

.hero-date {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin-bottom: 16px;
    color: #d7e2ff;
    font-size: var(--m-font-sm);
}

.hero-zone {
    padding: 2px 6px;
    border: 1px solid rgb(228 234 255 / 23%);
    border-radius: 5px;
    font-size: 0.75rem;
}

.hero-search {
    height: auto;
    white-space: normal;
    display: inline-flex;
    align-items: center;
    gap: 10px;
    min-height: 42px;
    padding: 9px 14px;
    border-radius: 9px;
    background: #fff;
    color: #192646;
    font-weight: var(--m-weight-semibold);
    overflow-wrap: anywhere;

    .m-icon {
        flex: none;
    }

    &:hover {
        background: #e9eeff;
    }

    &.hero-search-alt {
        background: rgb(255 255 255 / 10%);
        color: #fff;
        border: 1px solid rgb(255 255 255 / 30%);

        &:hover {
            background: rgb(255 255 255 / 20%);
        }
    }

    &:focus-visible {
        outline-color: #fff;
    }
}

.hero-art {
    position: absolute;
    inset: 0 0 0 50%;
    display: grid;
    place-items: center;
    background: radial-gradient(circle, rgb(216 228 255 / 20%) 1px, transparent 1.5px) 50% 50% / 19px 19px;
    mask-image: linear-gradient(90deg, transparent, #000 36%);
    pointer-events: none;
}

.prism-orbit {
    position: absolute;
    width: min(82%, 400px);
    aspect-ratio: 1;
    transform: rotate(-18deg) scaleY(0.55);
    border: 1px solid rgb(207 222 255 / 23%);
    border-radius: 50%;
    box-shadow:
        0 0 0 30px rgb(190 210 255 / 6%),
        0 0 0 66px rgb(190 210 255 / 5%);
}

.prism-object {
    position: relative;
    width: clamp(126px, 19cqw, 226px);
    aspect-ratio: 1;
    transform: translateX(9%) rotate(-12deg);
    filter: drop-shadow(0 16px 28px rgb(7 12 31 / 48%));

    span {
        position: absolute;
        inset: 0;
    }

    span:nth-child(1) {
        clip-path: polygon(50% 1%, 96% 27%, 50% 53%, 4% 27%);
        background: linear-gradient(140deg, #f6f9ff, #b9c7ff 32%, var(--m-solid) 82%);
    }

    span:nth-child(2) {
        clip-path: polygon(4% 27%, 50% 53%, 50% 99%, 4% 73%);
        background: linear-gradient(150deg, #e0e9ff, var(--m-solid) 94%);
    }

    span:nth-child(3) {
        clip-path: polygon(50% 53%, 96% 27%, 96% 73%, 50% 99%);
        background: linear-gradient(152deg, #bacbff, var(--m-solid) 45%, #142448 96%);
    }

    span:nth-child(4) {
        clip-path: polygon(50% 16%, 70% 27%, 50% 38%, 30% 27%);
        background: linear-gradient(145deg, #f9fcff, #dae5ff);
    }
}

.home-content {
    display: grid;
    grid-template-columns: minmax(0, 2.15fr) minmax(0, 1fr);
    gap: clamp(18px, 2.5cqw, 30px);
    margin-top: 10px;
}

.overview-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
    margin: 18px 0 26px;
}

.overview-card {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 18px;
    border: 1px solid var(--m-line);
    border-radius: var(--m-radius-lg);
    background: var(--m-surface);

    dt {
        color: var(--m-secondary);
        font-size: var(--m-font-sm);
    }

    dd {
        margin: 4px 0;
        font-size: 1.9rem;
        font-weight: var(--m-weight-bold);
        font-variant-numeric: tabular-nums;
        line-height: 1.2;
    }

    &:nth-child(2) {
        --app-accent: var(--m-teal);
    }

    &:nth-child(3) {
        --app-accent: var(--m-purple);
    }
}

.section-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-height: 52px;
    margin-bottom: 12px;

    h2 {
        margin: 0;
        font-size: 1.25rem;
    }

    p {
        margin: 3px 0 0;
        color: var(--m-muted);
        font-size: var(--m-font-sm);
    }
}

.recent-heading {
    min-height: 52px;
}

.directory-refresh {
    flex: none;
    background: var(--m-surface);
    border: 1px solid var(--m-line);
}

.app-grid,
.recent-list,
.shortcut-grid,
.page-list {
    margin: 0;
    padding: 0;
    list-style: none;
}

.app-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;

    li:nth-child(4n + 2) {
        --app-accent: var(--m-teal);
    }

    li:nth-child(4n + 3) {
        --app-accent: var(--m-orange);
    }

    li:nth-child(4n + 4) {
        --app-accent: var(--m-purple);
    }
}

.app-card,
.recent-list,
.page-list,
.shortcut-card,
.empty-state {
    border: 1px solid var(--m-line);
    border-radius: var(--m-radius-lg);
    background: var(--m-surface);
    box-shadow: var(--m-shadow);
}

.app-card {
    display: flex;
    flex-direction: column;
    height: 100%;
    transition: var(--m-transition-color);
    overflow: hidden;

    &:hover,
    &:focus-within {
        border-color: var(--m-primary);
    }
}

.app-card-link {
    display: flex;
    flex: 1;
    flex-direction: column;
    color: var(--m-text);

    &:hover h3 {
        color: var(--m-primary);
    }
}

.app-card-body {
    position: relative;
    flex: 1;
    padding: 16px;

    h3 {
        margin: 10px 0 3px;
        font-size: 1.02rem;
    }

    p {
        margin: 0;
        color: var(--m-secondary);
        font-size: var(--m-font-sm);
    }
}

.app-icon,
.recent-icon,
.empty-icon,
.overview-icon {
    display: inline-grid;
    flex: none;
    place-items: center;
    width: 38px;
    aspect-ratio: 1;
    border-radius: 10px;
    color: var(--app-accent, var(--m-primary));
    background: color-mix(in srgb, currentcolor 10%, var(--m-surface));
}

.online-badge {
    position: absolute;
    top: 20px;
    right: 16px;
    padding: 2px 7px;
    border-radius: 20px;
    color: var(--m-teal);
    background: color-mix(in srgb, var(--m-teal) 10%, var(--m-surface));
    font-size: 0.75rem;
}

.app-card-footer {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 3px 10px;
    border-top: 1px solid var(--m-line);
    padding: 8px 16px;
    color: var(--m-secondary);
    font-size: var(--m-font-sm);
}

.app-card-actions {
    padding: 4px 10px 4px 16px;
    border-top: 1px solid var(--m-line);
}

.text-button {
    height: auto;
    padding: 0;
    white-space: normal;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 34px;
    color: var(--m-primary);
    font-size: var(--m-font-sm);
    text-align: start;

    &:hover {
        text-decoration: underline;
    }
}

.favorite-button {
    flex: none;
    color: var(--m-muted);

    &[aria-pressed='true'] {
        color: var(--m-primary);
        background: var(--m-soft);
    }
}

.shortcut-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
}

.shortcut-card,
.page-item {
    display: flex;
    align-items: center;
    gap: 4px;
    padding-inline-end: 10px;
}

.shortcut-link,
.page-link {
    display: flex;
    flex: 1;
    min-width: 0;
    align-items: center;
    gap: 10px;
    padding: 12px;
    color: var(--m-text);
    border-radius: var(--m-radius-lg);

    &:hover {
        background: var(--m-hover);
    }
}

.favorites-empty {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 18px;
    border: 1px dashed var(--m-line);
    border-radius: var(--m-radius-lg);
    background: color-mix(in srgb, var(--m-surface) 70%, transparent);

    p {
        margin: 4px 0 0;
        color: var(--m-muted);
        font-size: var(--m-font-sm);
    }
}

.storage-error {
    margin-bottom: 12px;
}

.home-feedback,
.availability-hint {
    margin: 6px 0 0;
    color: var(--m-secondary);
    font-size: var(--m-font-sm);
}

.home-feedback {
    min-height: 1.5em;
}

.directory-section {
    min-width: 0;
    scroll-margin-top: 18px;
}

.directory-toolbar {
    > .ant-input-affix-wrapper {
        flex: 1 1 210px;
        min-width: 0;
    }
}

.view-toggle,
.app-filters {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;

    .ant-btn {
        height: auto;
        white-space: normal;
        display: inline-flex;
        justify-content: center;
        align-items: center;
        gap: 6px;
        min-height: 34px;
        padding: 5px 10px;
        border-radius: var(--m-radius-md);
        color: var(--m-secondary);
        font-size: var(--m-font-sm);

        &:hover {
            background: var(--m-hover);
        }

        &[aria-pressed='true'] {
            color: var(--m-primary);
            background: var(--m-soft);
            font-weight: var(--m-weight-semibold);
        }
    }
}

.view-toggle {
    padding: 2px;
    border: 1px solid var(--m-line);
    border-radius: var(--m-radius-md);
    background: var(--m-surface);
}

.app-filters {
    gap: 6px;

    .ant-btn {
        border: 1px solid var(--m-line);
        border-radius: 20px;
    }
}

.result-summary {
    display: flex;
    justify-content: space-between;
    align-items: center;
    min-height: 28px;
    gap: 10px;
    color: var(--m-muted);
    font-size: var(--m-font-sm);

    .text-button {
        min-height: 28px;
    }
}

.page-list {
    overflow: hidden;
}

.page-item + .page-item {
    border-top: 1px solid var(--m-line);
}

.directory-pagination {
    margin-top: 14px;
}

.home-aside {
    display: grid;
    align-content: start;
    gap: 24px;
    min-width: 0;
}

.workspace-guide {
    padding: 16px;
    border: 1px solid var(--m-line);
    border-radius: var(--m-radius-lg);
    background: var(--m-surface);

    h2 {
        display: flex;
        align-items: center;
        gap: 8px;
        margin: 0 0 12px;
        font-size: 1rem;
    }

    details + details {
        border-top: 1px solid var(--m-line);
    }

    summary {
        display: flex;
        align-items: center;
        gap: 8px;
        min-height: 42px;
        padding-block: 8px;
        font-size: var(--m-font-sm);
        cursor: pointer;
        list-style: none;

        &::-webkit-details-marker {
            display: none;
        }
    }

    .guide-chevron {
        flex: none;
        margin-inline-start: auto;
    }

    details[open] .guide-chevron {
        transform: rotate(180deg);
    }

    p {
        margin: 0 0 12px;
        color: var(--m-secondary);
        font-size: var(--m-font-sm);
        line-height: 1.7;
    }
}

.auto-check {
    display: flex;
    align-items: center;
    gap: 7px;
    margin-top: 12px;
    color: var(--m-muted);
    font-size: 0.75rem;

    span {
        flex: none;
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: var(--m-teal);
    }
}

small {
    color: var(--m-muted);
    font-size: var(--m-font-sm);
}

.recent-list li + li {
    border-top: 1px solid var(--m-line);
}

.recent-link {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 11px 14px;
    color: var(--m-text);
    border-radius: var(--m-radius-lg);

    &:hover {
        background: var(--m-hover);
    }
}

.recent-text {
    display: grid;
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
}

.empty-state {
    display: grid;
    justify-items: center;
    align-content: center;
    gap: 8px;
    min-height: 166px;
    padding: 20px;
    text-align: center;

    p {
        margin: 0;
        color: var(--m-muted);
        font-size: var(--m-font-sm);
    }
}

@container (width < 740px) {
    .home-content {
        grid-template-columns: minmax(0, 1fr);
        margin-top: 18px;
    }

    .recent-heading {
        min-height: 28px;
    }

    .shortcut-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .overview-card {
        padding: 14px;
    }

    .overview-icon {
        display: none;
    }
}

@container (width < 475px) {
    .home-hero {
        min-height: 214px;
    }

    .hero-copy {
        width: 100%;
    }

    .hero-art {
        inset-inline-start: 48%;
        opacity: 0.35;
    }

    .prism-object {
        transform: translate(24%, 4%) rotate(-12deg);
    }

    .app-grid {
        grid-template-columns: minmax(0, 1fr);
    }

    .shortcut-grid {
        grid-template-columns: minmax(0, 1fr);
    }

    .overview-grid {
        gap: 6px;
    }

    .overview-card {
        padding: 10px;

        dd {
            font-size: 1.6rem;
        }

        small {
            display: none;
        }
    }

    .section-heading {
        flex-wrap: wrap;
    }

    .hero-date {
        gap: 4px;
    }
}

@media (prefers-reduced-motion: reduce) {
    .app-card {
        transition: none;
    }
}
</style>
