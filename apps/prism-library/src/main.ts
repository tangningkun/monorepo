import { createMicroApp } from '@prism/micro';
import './style.scss';
import App from './app.vue';
import { messages } from './messages';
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
