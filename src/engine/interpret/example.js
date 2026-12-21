// @ts-check
// StartZig Language - A saved interpreter answer for the co-cooking idea v0.1
// Created: 2026-12-21
// Target path in the project: src/engine/interpret/example.js
// Lets the lab run without an AI call (for checking the engine). It is shown as "saved answer", never as a live call.

export const EXAMPLE_IDEA = "A C2C platform enabling skilled home chefs to host hands-on co-cooking dinner parties where guests pay to collectively prepare and eat technical meals together.";

export const EXAMPLE_OUTPUT = {
  structure: 'structure.marketplace',
  jobs: ['job.book'],
  objects: ['object.session'],
  traits: ['trait.paid', 'trait.limited', 'trait.in_person', 'trait.group', 'trait.active_participation'],
  modifiers: [],
  surface: 'surface.phone',
  roles: { provider: 'Host', consumer: 'Guest' },
  names: { app: 'CoCook', item: 'Dinner', items: 'Dinners', action: 'Book a seat' },
  missing: [],
  evidence: { structure: 'C2C platform', jobs: 'host ... guests pay', objects: 'dinner parties', traits: 'guests pay; hands-on; collectively prepare' },
  samples: [
    { title: 'Hand-rolled ramen night', provider: 'Maya', when: 'Thu 19:30', place: 'Tel Aviv', price: '₪180', seats: 8, taken: 5, level: 'Intermediate', checklist: ['Apron', 'Hair tie'] },
    { title: 'Fresh pasta from scratch', provider: 'Yossi', when: 'Fri 13:00', place: 'Haifa', price: '₪150', seats: 6, taken: 2, level: 'Beginner', checklist: ['Apron'] },
    { title: 'Sourdough & fermentation', provider: 'Maya', when: 'Sat 10:00', place: 'Tel Aviv', price: '₪220', seats: 6, taken: 6, level: 'Advanced', checklist: ['Apron', 'A jar to take starter home'] },
  ],
};
