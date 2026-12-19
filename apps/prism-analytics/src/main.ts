import { createMicroApp } from '@prism/micro';
import { createPageRouter } from '@prism/micro/router';
import './style.scss';
import App from './app.vue';
import { analytics } from './catalog';
import { messages } from './messages';

createMicroApp(
    App,
    (app, context) => {
        const router = createPageRouter(context, analytics, {
            overview: () => import('./overview.vue'),
            reports: () => import('./reports.vue'),
        });
        app.use(router);
        return router.dispose;
    },
    messages,
);
