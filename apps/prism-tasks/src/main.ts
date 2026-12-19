import { createMicroApp } from '@prism/micro';
import { createPageRouter } from '@prism/micro/router';
import './style.scss';
import App from './app.vue';
import { tasks } from './catalog';
import { messages } from './messages';

createMicroApp(
    App,
    (app, context) => {
        const router = createPageRouter(context, tasks, {
            list: () => import('./list.vue'),
            board: () => import('./board.vue'),
        });
        app.use(router);
        return router.dispose;
    },
    messages,
);
