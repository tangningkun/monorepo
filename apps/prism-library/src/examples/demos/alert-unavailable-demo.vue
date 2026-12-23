<script setup lang="ts">
import { ref, useId } from 'vue';
import { Alert as AAlert, Button as AButton } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
const reasonId = useId();
const isShowingHistory = ref(true);

/** 按当前语言返回账号概览和登录记录的提示。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
</script>

<template>
    <div class="grid w-full grid-cols-1 gap-3">
        <a-alert
            v-if="isShowingHistory"
            :id="reasonId"
            type="warning"
            role="status"
            show-icon
            :message="label('登录记录服务尚未接入', 'Sign-in history is not connected')"
            :description="
                label(
                    '暂时无法查询或导出记录。如需核查，请联系系统管理员。',
                    'History cannot be viewed or exported here. Contact your administrator to check a sign-in.',
                )
            "
        />
        <div v-else role="status" class="wrap-anywhere">
            <strong>{{ label('账号概览', 'Account overview') }}</strong> · Lin Chen · lin@example.org
        </div>
        <div class="flex flex-wrap gap-2">
            <a-button @click="isShowingHistory = !isShowingHistory">
                {{
                    isShowingHistory
                        ? label('返回账号概览', 'Back to account')
                        : label('查看登录记录', 'View sign-in history')
                }}
            </a-button>
            <a-button v-if="isShowingHistory" :aria-describedby="reasonId" disabled>{{
                label('导出记录', 'Export history')
            }}</a-button>
        </div>
    </div>
</template>
