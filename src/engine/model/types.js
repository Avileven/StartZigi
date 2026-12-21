// @ts-check
// StartZig Language - Model types v0.1
// Created: 2026-12-20
// Target path in the project: src/engine/model/types.js
//
// Type definitions only (JSDoc). No runtime code.
// Editors check every engine file that starts with // @ts-check against these types.
// Layers marked "reserved" exist in the shape now and stay empty until a later version uses them.

/**
 * One word of the language.
 * @typedef {Object} DictEntry
 * @property {string} id                 Canonical id, e.g. "job.book"
 * @property {'structure'|'job'|'object'|'trait'|'concept'|'relationship'|'modifier'|'surface'} kind
 * @property {string} name               English display name
 * @property {string[]} aliases          Lower-case words seen in real descriptions
 * @property {'entity'|'actor'} [category]   For concepts (categories from the long doc)
 * @property {string[]} [roles]          For structures: roles inside the app
 * @property {number} [share]            For structures: share of the 843 products
 * @property {boolean} [demo]            For structures: a pattern exists and can be shown
 * @property {boolean} [noScreens]       For structures with no app screens (API, human service)
 * @property {string} [source]           For relationships
 * @property {string} [target]           For relationships
 * @property {'one-to-one'|'many-to-one'|'one-to-many'|'many-to-many'} [cardinality]
 */

/**
 * A fixed phrase that fills several words at once.
 * @typedef {Object} Expression
 * @property {string} id
 * @property {string[]} match
 * @property {{ structure?: string, jobs?: string[], objects?: string[], traits?: string[] }} sets
 * @property {string} [note]
 */

/**
 * The only answer the AI interpreter is allowed to give.
 * Every id must exist in the dictionary. Anything not stated in the idea goes to `missing`.
 * @typedef {Object} InterpreterOutput
 * @property {string|null} structure     e.g. "structure.marketplace"
 * @property {string[]} jobs             e.g. ["job.book", "job.learn"]
 * @property {string[]} objects          e.g. ["object.session"]
 * @property {string[]} traits           e.g. ["trait.paid", "trait.limited"]
 * @property {string[]} modifiers
 * @property {string|null} surface
 * @property {{ provider?: string, consumer?: string }} roles   Display names, e.g. Host / Guest
 * @property {{ app?: string, item?: string, items?: string, action?: string }} names
 * @property {string[]} missing          Units the idea does not state, e.g. ["trait.paid"]
 * @property {Object<string, string>} evidence   Unit -> exact words from the idea
 * @property {SampleItem[]} samples      3 example items for the demo
 */

/**
 * @typedef {Object} SampleItem
 * @property {string} title
 * @property {string} [provider]
 * @property {string} [when]
 * @property {string} [place]
 * @property {string} [price]
 * @property {number} [seats]
 * @property {number} [taken]
 * @property {string} [level]
 * @property {string[]} [checklist]
 */

/**
 * Attribute types (from the long doc, Technical Specification 01).
 * @typedef {'id'|'string'|'text'|'integer'|'decimal'|'boolean'|'date'|'time'|'datetime'|'enum'|'reference'|'array'|'money'|'location'|'file'} AttrType
 */

/**
 * @typedef {Object} EntityDef
 * @property {string} concept            Dictionary concept id, e.g. "scheduling.session"
 * @property {string} [label]            Display name, e.g. "Dinner"
 * @property {Object<string, AttrType | { type: AttrType, required?: boolean, values?: string[], ref?: string }>} attributes
 */

/**
 * @typedef {Object} RelationshipDef
 * @property {string} type               Relationship id, e.g. "rel.created_by"
 * @property {string} source             Entity key in this model
 * @property {string} target             Entity key in this model
 */

/**
 * @typedef {Object} CapabilityRef
 * @property {string} ref                Capability id, e.g. "cap.booking"
 * @property {Object<string, string>} [bind]    Contract role -> entity key, e.g. { item: "session" }
 * @property {Object<string, string>} [labels]  Per-app wording, e.g. { title: "Ingredients" }
 * @property {'pattern'|'interpreter'|'user'|'dependency'} [addedBy]
 */

/**
 * @typedef {Object} ViewDef
 * @property {'list'|'detail'|'form'|'feed'} type
 * @property {string} entity             Entity key
 */

/**
 * The application graph. Same shape for every app; content differs.
 * @typedef {Object} ApplicationModel
 * @property {'0.1'} modelVersion
 * @property {{ id: string, name: string, pattern: string|null, surface: string|null, idea: string, primaryEntity: string }} application
 * @property {{ structure: string|null, jobs: string[], objects: string[], traits: string[], modifiers: string[], missing: string[] }} meaning
 * @property {Object<string, { label: string }>} roles
 * @property {Object<string, EntityDef>} entities
 * @property {Object<string, RelationshipDef>} relationships
 * @property {Object<string, CapabilityRef>} capabilities
 * @property {Object<string, ViewDef>} views
 * @property {SampleItem[]} samples
 * @property {{ overrides: Object<string, string> }} content   Inline text edits made on screen
 * @property {Object} actions            reserved
 * @property {Object} events             reserved
 * @property {Object} rules              reserved
 * @property {Object} stateMachines      reserved
 * @property {Object} workflows          reserved
 */

/**
 * What every capability declares. The engine reads this; it never reads capability code to decide.
 * @typedef {Object} CapabilityContract
 * @property {string} id                 e.g. "cap.rating"
 * @property {'feature'|'module'} kind
 * @property {string} version
 * @property {{ en: string, he: string }} labels
 * @property {{ capabilities: string[], bind: string[] }} requires
 * @property {{ entities: EntityTemplate[], actions: string[], events: string[] }} provides
 * @property {string[]} consumes         Events it listens to
 * @property {string[]} rules            Plain-language rules it enforces
 * @property {string[]} slots            Where its UI may be placed
 * @property {{ structure?: string[], jobs?: string[], objects?: string[], traits?: string[] }} recommendWhen
 * @property {Object<string, string>} [defaultLabels]   Wording the app can override
 */

/**
 * An entity a capability adds to the model when it is installed.
 * Relation targets: an entity key, or "@item" for the entity the capability is bound to.
 * @typedef {Object} EntityTemplate
 * @property {string} key                Entity key in the model, e.g. "booking"
 * @property {string} concept            Dictionary concept id
 * @property {Object<string, AttrType | { type: AttrType, required?: boolean, values?: string[], ref?: string }>} attributes
 * @property {{ type: string, target: string }[]} [relations]
 */

/**
 * One finding of the validator.
 * @typedef {Object} ValidationIssue
 * @property {string} rule               e.g. "V002"
 * @property {'error'|'warning'} level
 * @property {string} path               Exact place in the model, e.g. "relationships.session-host.target"
 * @property {string} message
 */

export {};
