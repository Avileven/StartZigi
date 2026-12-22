// StartZig Language - Section screens v0.3
// Created: 2026-12-22
// Target path in the project: src/engine/app/sections/index.js
//
// One screen per section type of library/sections.js (the 13 core sections, phase 2).
// The sections of phase 5 (canvas, desktop, live, game, code, voice, model3d, map, device) are added here when built.

import Hero from "./Hero";
import Collection from "./Collection";
import Board from "./Board";
import CalendarSection from "./CalendarSection";
import DetailSection from "./Detail";
import FormSection from "./Form";
import Stats from "./Stats";
import Feed from "./Feed";
import Conversation from "./Conversation";
import Notifications from "./Notifications";
import Profile from "./Profile";
import ActionSection from "./Action";
import Generate from "./Generate";
import FeatureSection from "./Features";

export const SECTION_VIEWS = {
  hero: Hero, collection: Collection, board: Board, calendar: CalendarSection, detail: DetailSection, form: FormSection,
  stats: Stats, feed: Feed, conversation: Conversation, notifications: Notifications, profile: Profile, action: ActionSection, generate: Generate,
  // not a Blueprint section: the pages that features bring (Cart, Orders, Applications, Matches, Plans, Approvals)
  feature: FeatureSection,
};

/** Section types that have screens now. The validator and the prompt use only these. */
export const BUILT_SECTIONS = Object.keys(SECTION_VIEWS).filter((k) => k !== "feature");
