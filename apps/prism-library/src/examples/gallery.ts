import type { examples } from '../catalog';
import { controlScenarios } from './scenarios';
import { gridScenarios } from './grid-scenarios';
import { formScenarios } from './form-scenarios';

export interface Scenario {
    file: string;
    title: string;
    titleEn: string;
    description: string;
    descriptionEn: string;
}

export const gallery = { ...controlScenarios, ...formScenarios, 'data-grid': gridScenarios } satisfies Record<
    (typeof examples)[number]['id'],
    readonly Scenario[]
>;
