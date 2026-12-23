import { fileURLToPath } from 'node:url';
import { loadAppEnv } from '@setting/vite';
import { reportDevHealth } from '../src/modules/health';
import { manifest } from '../src/modules/manifest';
import { resolveSources } from '../src/modules/registry';

const { env, port } = loadAppEnv('development', fileURLToPath(new URL('../', import.meta.url)));
if (!(await reportDevHealth(port, resolveSources(manifest(env))))) {
    process.exitCode = 1;
}
