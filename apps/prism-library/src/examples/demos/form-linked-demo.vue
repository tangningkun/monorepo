<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n, SysUiForm, SysUiButton, SysUiSwitch, fieldFor, type Option } from '@prism/ui';
import { mockDelay } from '@prism/mock';
const { locale } = useI18n();
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const initial = { onsite: true, region: 'east', city: 'sh' as string | null };
const fail = ref(false);
const ready = ref(false);
const field = fieldFor<typeof initial>();
async function cities(model: Readonly<typeof initial>, signal: AbortSignal): Promise<Option[]> {
    const east = model.region === 'east';
    await mockDelay(east ? 750 : 200, signal);
    if (fail.value) {
        fail.value = false;
        throw new Error('offline');
    }
    return east
        ? [
              { value: 'sh', label: '上海', labelEn: 'Shanghai' },
              { value: 'hz', label: '杭州', labelEn: 'Hangzhou' },
          ]
        : [
              { value: 'sz', label: '深圳', labelEn: 'Shenzhen' },
              { value: 'gz', label: '广州', labelEn: 'Guangzhou' },
          ];
}
const fields = computed(() => [
    field({ path: 'onsite', label: label('现场交付', 'On-site delivery'), editor: { kind: 'switch' }, span: 2 }),
    field({
        path: 'region',
        label: label('区域', 'Region'),
        editor: {
            kind: 'select',
            options: [
                { value: 'east', label: '华东', labelEn: 'East' },
                { value: 'south', label: '华南', labelEn: 'South' },
            ],
        },
        visible: (m) => m.onsite,
    }),
    field({
        path: 'city',
        label: label('城市', 'City'),
        editor: { kind: 'select' },
        visible: (m) => m.onsite,
        dependsOn: ['region'],
        rules: [{ required: true }],
        loadOptions: cities,
    }),
]);
</script>

<template>
    <sys-ui-form
        :fields="fields"
        :initial-values="initial"
        :columns="2"
        @submit="ready = true"
        @field-change="ready = false"
    >
        <template #actions>
            <sys-ui-button native-type="submit" variant="primary">{{
                label('确认交付', 'Confirm delivery')
            }}</sys-ui-button>
            <sys-ui-switch v-model="fail">{{ label('下次加载失败', 'Fail next load') }}</sys-ui-switch>
            <output v-if="ready">{{ label('交付方式已确认', 'Delivery confirmed') }}</output>
        </template>
    </sys-ui-form>
</template>
