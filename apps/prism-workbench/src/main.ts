import { trafficKey } from '@prism/domain/vue';
import { createMicroApp } from '@prism/micro';
import { traffic } from '@prism/mock';
import './styles/index.scss';
import App from './app.vue';
import { messages } from './locales';
import { createAppRouter } from '@/router';

createMicroApp(
    App,
    (app, context) => {
        app.provide(trafficKey, traffic);
        const router = createAppRouter(context);
        app.use(router);
        return router.dispose;
    },
    messages,
);
