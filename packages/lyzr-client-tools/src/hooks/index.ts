/**
 * Hooks exported by lyzr-client-tools.
 */

// Co-located with the provider (shares the module-private context).
export { useLyzrClientTools } from '../components/LyzrClientToolsProvider';

export * from './clientTools/useToolRegistry';
export * from './clientTools/useRegisterLyzrClientTool';
export * from './clientTools/useClientToolsSchema';
export * from './clientTools/useClientToolsDescription';
export * from './clientTools/useExecuteClientToolCalls';
export * from './clientTools/useRegisterToolInteraction';
export * from './clientTools/useToolInteraction';
export * from './clientTools/useBeginTurn';
export * from './clientTools/useRegisterStateConflict';

// Shared-state hooks (app_state / subagent_states_scope / system prompt vars).
export * from './sharedState/useRegisterAppState';
export * from './sharedState/useAppState';
export * from './sharedState/useSubagentStatesScope';
export * from './sharedState/useSystemPromptVariables';
