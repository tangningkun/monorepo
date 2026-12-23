import { zh } from './zh-CN';
import { en } from './en';
import { diagnostics } from './diagnostics';

export const messages = import.meta.env.DEV
    ? { 'zh-CN': { ...zh, diagnostics: diagnostics['zh-CN'] }, en: { ...en, diagnostics: diagnostics.en } }
    : { 'zh-CN': zh, en };
