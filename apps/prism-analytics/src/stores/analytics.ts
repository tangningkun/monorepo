import { defineStore } from '@prism/stores';
import { shallowRef } from 'vue';
import { datedTraffic, type TrafficDay } from '../analytics';

export const useAnalyticsStore = defineStore('analytics.history', () => {
    const history = shallowRef<readonly TrafficDay[]>(datedTraffic());
    return { history };
});
