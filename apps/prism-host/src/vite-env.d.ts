/// <reference types="vite/client" />

interface ImportMetaEnv {
    readonly VITE_SESSION_MODE?: string;
    readonly VITE_API_BASE_URL?: string;
    readonly VITE_SESSION_SIGN_IN?: string;
    readonly VITE_SESSION_CURRENT?: string;
    readonly VITE_SESSION_SIGN_OUT?: string;
    readonly VITE_WORKBENCH_ENTRY?: string;
    readonly VITE_ANALYTICS_ENTRY?: string;
    readonly VITE_TASKS_ENTRY?: string;
    readonly VITE_LIBRARY_ENTRY?: string;
}
