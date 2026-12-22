// @ts-check
// StartZig Language - Field types v0.3
// Created: 2026-12-22
// Target path in the project: src/engine/library/fields.js
//
// The only field types a Blueprint may use. The validator maps known other words (aliases)
// to a type and logs it; anything else becomes "text" and is logged (rule B002).
// media, file and link were added on 22.12 after the 774-idea test.

export const FIELD_TYPES = [
  { id: 'text', name: 'Short text', aliases: ['string', 'title', 'name', 'email', 'phone', 'tag', 'code'] },
  { id: 'longtext', name: 'Long text', aliases: ['description', 'textarea', 'body', 'paragraph', 'markdown', 'notes', 'content'] },
  { id: 'number', name: 'Number', aliases: ['int', 'integer', 'float', 'count', 'quantity', 'decimal', 'percent', 'score'] },
  { id: 'money', name: 'Money', aliases: ['price', 'currency', 'amount', 'cost', 'fee', 'salary'] },
  { id: 'date', name: 'Date', aliases: ['datetime', 'day', 'deadline', 'due', 'timestamp'] },
  { id: 'time', name: 'Time', aliases: ['hour', 'clock', 'duration'] },
  { id: 'image', name: 'Picture', aliases: ['photo', 'picture', 'avatar', 'cover', 'thumbnail', 'logo'] },
  { id: 'choice', name: 'Choice', aliases: ['enum', 'select', 'status', 'stage', 'category', 'type', 'priority', 'level'] },
  { id: 'person', name: 'Person', aliases: ['user', 'owner', 'assignee', 'member', 'author', 'contact'] },
  { id: 'place', name: 'Place', aliases: ['location', 'address', 'city', 'venue', 'geo'] },
  { id: 'bool', name: 'Yes / no', aliases: ['boolean', 'checkbox', 'flag', 'done', 'toggle'] },
  { id: 'rating', name: 'Rating', aliases: ['stars', 'review score'] },
  { id: 'link', name: 'Link', aliases: ['url', 'website', 'href', 'uri'] },
  { id: 'media', name: 'Video or audio', aliases: ['video', 'audio', 'sound', 'clip', 'podcast', 'recording', 'song', 'music'] },
  { id: 'file', name: 'File', aliases: ['document', 'pdf', 'attachment', 'upload', 'doc', 'spreadsheet'] },
];

const IDS = new Set(FIELD_TYPES.map((f) => f.id));
const ALIAS = new Map(FIELD_TYPES.flatMap((f) => f.aliases.map((a) => [a, f.id])));

/** @param {string} t */
export const isFieldType = (t) => IDS.has(t);

/**
 * Turns any word into a field type.
 * @param {unknown} word
 * @returns {{ type: string, how: 'exact'|'alias'|'default' }}
 */
export function toFieldType(word) {
  const w = String(word || '').trim().toLowerCase();
  if (IDS.has(w)) return { type: w, how: 'exact' };
  if (ALIAS.has(w)) return { type: /** @type {string} */ (ALIAS.get(w)), how: 'alias' };
  return { type: 'text', how: 'default' };
}
