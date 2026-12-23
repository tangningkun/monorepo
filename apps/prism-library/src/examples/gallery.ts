import type { examples } from '../catalog';
import { controlScenarios } from './scenarios';
import { gridScenarios } from './grid-scenarios';
import { formScenarios } from './form-scenarios';
import { feedbackScenarios } from './feedback-scenarios';
import { navigationScenarios } from './navigation-scenarios';
import { processScenarios } from './process-scenarios';
import { queryScenarios } from './query-scenarios';
import { treeScenarios } from './tree-scenarios';

export interface Scenario {
    file: string;
    title: string;
    titleEn: string;
    description: string;
    descriptionEn: string;
}

export const gallery = {
    ...controlScenarios,
    ...formScenarios,
    ...feedbackScenarios,
    ...navigationScenarios,
    ...processScenarios,
    ...queryScenarios,
    ...treeScenarios,
    'data-grid': gridScenarios,
} satisfies Record<(typeof examples)[number]['id'], readonly Scenario[]>;
