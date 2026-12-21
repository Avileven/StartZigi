// @ts-check
// StartZig Language - Engine entry point v0.1
// Created: 2026-12-21
// Target path in the project: src/engine/index.js
// Import from here: import { compose, addCapability } from '@/engine';

export { DICTIONARY_VERSION, getEntry, isKnownId, resolveAlias, idsOf, checkDictionary } from './dictionary/dictionary.js';
export { CONTRACTS, getContract } from './capabilities/contracts.js';
export { validateInterpretation, validateModel } from './validate/validate.js';
export { compose, addCapability, removeCapability, editText, recommend, diff, PATTERNS } from './compose/compose.js';
export { buildInterpreterPrompt, responseSchema } from './interpret/prompt.js';
