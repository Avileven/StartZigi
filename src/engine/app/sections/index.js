// StartZig Language - Section screens v0.3
// Created: 2026-12-22
// Changed: 2026-12-27: storefront, player, heatmap, recordings, countdown.
// Target path in the project: src/engine/app/sections/index.js
//
// One screen per section type of library/sections.js (the 13 core sections, phase 2).
// Phase 5 added the 9 sections for the ideas the test could not build.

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
import Canvas from "./Canvas";
import Desktop from "./Desktop";
import AiScreen from "./AiScreen";
import Storefront from "./Storefront";
import Player from "./Player";
import { Heatmap, Recordings } from "./Behavior";
import Countdown from "./Countdown";
import Live from "./Live";
import Game from "./Game";
import CodeBox from "./CodeBox";
import Voice from "./Voice";
import Model3D from "./Model3D";
import MapSection from "./MapSection";
import Device from "./Device";
import Metrics from "./Metrics";
import Alerts from "./Alerts";
import Sources from "./Sources";
import { Playground, ApiLogs, ApiKeys, Webhooks, ApiDocs } from "./DevConsole";
import { Path, Progress, Checkin, Challenges, Builder, Participants } from "./Program";
import { Automations, Runs, Templates, Connections } from "./Automation";
import { WidgetPreview, Install } from "./Widget";
import { PubHome, Archive, PubAbout, PubPosts, Subscribers } from "./Publication";

export const SECTION_VIEWS = {
  hero: Hero, collection: Collection, board: Board, calendar: CalendarSection, detail: DetailSection, form: FormSection,
  stats: Stats, feed: Feed, conversation: Conversation, notifications: Notifications, profile: Profile, action: ActionSection, generate: Generate,
  // phase 5 (22.12): for the ideas the 774-idea test could not build
  canvas: Canvas, desktop: Desktop, aiscreen: AiScreen, storefront: Storefront, player: Player, heatmap: Heatmap, recordings: Recordings, countdown: Countdown, live: Live, game: Game, code: CodeBox, voice: Voice, model3d: Model3D, map: MapSection, device: Device,
  // Data dashboard (25.12)
  metrics: Metrics, alerts: Alerts, sources: Sources,
  // Developer console (25.12)
  playground: Playground, apilogs: ApiLogs, apikeys: ApiKeys, webhooks: Webhooks, apidocs: ApiDocs,
  // Guided program (25.12)
  path: Path, progress: Progress, checkin: Checkin, challenges: Challenges, builder: Builder, participants: Participants,
  // Automation builder (25.12)
  automations: Automations, runs: Runs, templates: Templates, connections: Connections,
  // Widget on a site (25.12)
  widgetpreview: WidgetPreview, install: Install,
  // Publication (25.12)
  pubhome: PubHome, archive: Archive, pubabout: PubAbout, pubposts: PubPosts, subscribers: Subscribers,
  // not a Blueprint section: the pages that features bring (Cart, Orders, Applications, Matches, Plans, Approvals)
  feature: FeatureSection,
};

/** Section types that have screens now. The validator and the prompt use only these. */
export const BUILT_SECTIONS = Object.keys(SECTION_VIEWS).filter((k) => k !== "feature");
