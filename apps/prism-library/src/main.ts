import { createMicroApp } from '@prism/micro';
import App from './app.vue';
import { messages } from './locales';
import { createAppRouter } from '@/router';

createMicroApp(
    App,
    (app, context) => {
        const router = createAppRouter(context);
        app.use(router);
        return router.dispose;
    },
    messages,
);
