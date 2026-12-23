import { useTraffic } from '@prism/domain/vue';
import { defineStore } from '@prism/stores';
import { shallowRef } from 'vue';
import type { TrafficDay } from '@prism/domain';
import { datedTraffic } from '../features/traffic/model';

/** 共享同一次挂载的日期快照；各页面的时间范围和选中指标仍由页面管理。 */
export const useAnalyticsStore = defineStore('analytics.history', () => {
    const history = shallowRef<readonly TrafficDay[]>(datedTraffic(useTraffic()));
    return { history };
});
