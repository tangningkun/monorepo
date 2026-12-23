import { defineAsyncView } from '../foundation/async-view';

export default defineAsyncView(() => import('./prism-appearance.vue'));
