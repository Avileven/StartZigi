// @ts-check
// StartZig Language - Example ideas v0.2
// Created: 2026-12-21. Changed 2026-12-22: one example for each of the other bases
// Target path in the project: src/engine/interpret/examples.js
//
// Three example ideas. On the site they are only shortcuts: the AI still reads them.
// In the clickable preview (no AI connected) their answers below are used instead, and the screen says so.
// The answers were written by Claude in the exact format the AI must return. They are not a test of the AI.

import { readAnswer } from './interpret.js';

const S = (title, description, price, unit, place, category, provider, spots, dates, bring = []) => ({ title, description, price, unit, place, category, provider, spots, dates, bring });

export const EXAMPLE_IDEAS = [
  {
    label: 'Cooking together',
    idea: 'A C2C platform where skilled home chefs host hands-on co-cooking dinner parties, and guests pay for a seat to cook and eat together.',
    raw: {
      structure: 'structure.marketplace', jobs: ['job.book'], objects: ['object.session'],
      traits: ['trait.paid', 'trait.limited', 'trait.in_person', 'trait.group', 'trait.active_participation'], modifiers: [], surface: 'unknown',
      roles: { provider: 'Host', consumer: 'Guest' }, names: { app: 'CoCook', item: 'Dinner', items: 'Dinners', action: 'Book a seat' },
      missing: [], evidence: { structure: 'C2C platform', jobs: 'pay for a seat', objects: 'dinner parties', traits: 'guests pay; hands-on; cook and eat together' },
      categories: ['Asian', 'Italian', 'Baking', 'Vegan'],
      samples: [
        S('Hand-rolled ramen night', 'Make noodles from scratch and a rich broth, then eat together.', 45, 'per seat', 'Tel Aviv', 'Asian', 'Maya', 8, ['Thu 19:30', 'Sun 19:30'], ['Apron']),
        S('Fresh pasta from scratch', 'Three shapes of pasta and two sauces in one evening.', 40, 'per seat', 'Haifa', 'Italian', 'Yossi', 6, ['Fri 13:00'], ['Apron']),
        S('Sourdough morning', 'Feed a starter, shape a loaf and take one home.', 55, 'per seat', 'Tel Aviv', 'Baking', 'Maya', 6, ['Sat 10:00'], ['A jar for starter']),
        S('Dumpling party', 'Fold three kinds of dumplings and steam them together.', 38, 'per seat', 'Jerusalem', 'Asian', 'Noa', 10, ['Wed 19:00', 'Sat 18:00']),
        S('Plant-based tasting menu', 'Five small vegan courses you cook as a team.', 50, 'per seat', 'Tel Aviv', 'Vegan', 'Noa', 8, ['Tue 19:30']),
        S('Pizza in a home oven', 'Dough, sauce and the tricks for a crisp base.', 35, 'per seat', 'Haifa', 'Italian', 'Yossi', 8, ['Mon 18:30']),
      ],
    },
  },
  {
    label: 'Renting camping gear',
    idea: 'People rent out their camping gear to others for a weekend instead of buying it.',
    raw: {
      structure: 'structure.marketplace', jobs: ['job.book'], objects: ['object.product'], traits: ['trait.paid', 'trait.time_bound'], modifiers: [], surface: 'unknown',
      roles: { provider: 'Owner', consumer: 'Renter' }, names: { app: 'GearShare', item: 'Gear', items: 'Gear', action: 'Rent it' },
      missing: [], evidence: { structure: 'people rent out ... to others', jobs: 'rent', objects: 'camping gear', traits: 'rent; for a weekend' },
      categories: ['Tents', 'Sleeping', 'Cooking', 'Bags'],
      samples: [
        S('4-person dome tent', 'Easy to pitch, fits two adults and two kids.', 15, 'per day', 'Tel Aviv', 'Tents', 'Ron', 1, ['This weekend', 'Next weekend']),
        S('Down sleeping bag', 'Warm to 0°C, packs small.', 8, 'per day', 'Haifa', 'Sleeping', 'Lior', 2, ['This weekend']),
        S('Camping stove kit', 'Stove, pot, pan and a gas can.', 6, 'per day', 'Tel Aviv', 'Cooking', 'Ron', 1, ['This weekend', 'Next weekend']),
        S('60 L hiking backpack', 'Fits a three-day trip.', 7, 'per day', 'Jerusalem', 'Bags', 'Tamar', 1, ['Next weekend']),
        S('Ultralight 2-person tent', 'Under 1.5 kg for long hikes.', 18, 'per day', 'Haifa', 'Tents', 'Lior', 1, ['This weekend']),
        S('Sleeping mat pair', 'Two self-inflating mats.', 5, 'per day', 'Jerusalem', 'Sleeping', 'Tamar', 2, ['This weekend', 'Next weekend']),
      ],
    },
  },
  {
    label: 'Private tutoring',
    idea: 'Students find a private tutor for math or English and book a lesson online or at home.',
    raw: {
      structure: 'structure.marketplace', jobs: ['job.find', 'job.book', 'job.learn'], objects: ['object.session'], traits: ['trait.one_to_one', 'trait.online', 'trait.in_person'], modifiers: [], surface: 'unknown',
      roles: { provider: 'Tutor', consumer: 'Student' }, names: { app: 'TutorUp', item: 'Lesson', items: 'Lessons', action: 'Book a lesson' },
      missing: ['trait.paid'], evidence: { structure: 'students find a private tutor', jobs: 'find; book a lesson', objects: 'lesson', traits: 'private; online or at home' },
      categories: ['Math', 'English', 'Exam prep'],
      samples: [
        S('Algebra from zero', 'Patient step-by-step algebra for high school.', 30, 'per hour', 'Online', 'Math', 'Dan', 1, ['Mon 17:00', 'Wed 17:00']),
        S('Spoken English practice', 'Conversation lessons to speak with confidence.', 25, 'per hour', 'Online', 'English', 'Sarah', 1, ['Tue 18:00', 'Thu 18:00']),
        S('Math exam bootcamp', 'Three focused sessions before the final exam.', 35, 'per hour', 'Tel Aviv', 'Exam prep', 'Dan', 1, ['Sun 16:00']),
        S('Essay writing', 'Plan, write and edit a strong essay.', 28, 'per hour', 'Online', 'English', 'Sarah', 1, ['Fri 10:00']),
        S('Geometry made visual', 'Drawings and models that make geometry click.', 30, 'per hour', 'Haifa', 'Math', 'Eli', 1, ['Mon 16:00']),
        S('English exam prep', 'Practice tests with feedback.', 32, 'per hour', 'Online', 'Exam prep', 'Eli', 1, ['Wed 19:00']),
      ],
    },
  },
];

/** For the preview: examples with their ready answers. */
export const PREVIEW_EXAMPLES = EXAMPLE_IDEAS.map((x) => ({ label: x.label, idea: x.idea, answer: readAnswer(x.raw) }));
/** v0.3 (22.12): one example for each of the other bases. Shortcuts only: the AI reads them like any idea. */
export const MORE_IDEAS = [
  { label: 'Habit tracker', idea: 'A simple app where I track my daily habits, see my streaks and get reminded in the evening.' },
  { label: 'Team tasks', idea: 'A small agency plans its projects: tasks on a board, who does what, deadlines and comments.' },
  { label: 'Book club', idea: 'A community for people who love fantasy series: they post reviews, like and comment, and follow each other.' },
  { label: 'AI photo fixer', idea: 'Upload a photo and the AI removes unwanted objects or people from it.' },
];

/** For the site: the examples, read by the AI. */
// 23.12: the founder decided the idea screen has no examples. The list stays empty.
export const SITE_EXAMPLES = [];
