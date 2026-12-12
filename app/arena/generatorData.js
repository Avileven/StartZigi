// ============================================================
// FILE DESTINATION: app/arena/generatorData.js  (NEW file — nothing existing is touched)
//
// The fixed lists of the Generator tab. Plain data, no React: the component and the prompts both read it,
// so a domain or a model is written in ONE place only.
// ============================================================

// Step 1. Each domain has an icon NAME; GeneratorTab.jsx maps the name to the lucide icon.
export const DOMAINS = [
  { name: "Travel & flights", icon: "Plane" },
  { name: "Transport & cars", icon: "Car" },
  { name: "Food & cooking", icon: "Utensils" },
  { name: "Restaurants & going out", icon: "Wine" },
  { name: "Health", icon: "HeartPulse" },
  { name: "Fitness & sports", icon: "Dumbbell" },
  { name: "Sleep & mental wellbeing", icon: "Moon" },
  { name: "Parenting & babies", icon: "Baby" },
  { name: "Kids & teens", icon: "Backpack" },
  { name: "Pets", icon: "PawPrint" },
  { name: "Home & maintenance", icon: "Wrench" },
  { name: "Housing & renting", icon: "House" },
  { name: "Money & finance", icon: "Landmark" },
  { name: "Shopping & retail", icon: "ShoppingBag" },
  { name: "Fashion & beauty", icon: "Shirt" },
  { name: "Dating & relationships", icon: "Heart" },
  { name: "Friends & community", icon: "Users" },
  { name: "Events", icon: "CalendarDays" },
  { name: "Games", icon: "Gamepad2" },
  { name: "Music, video & content", icon: "Clapperboard" },
  { name: "Learning & education", icon: "GraduationCap" },
  { name: "Languages", icon: "Languages" },
  { name: "Career & hiring", icon: "Briefcase" },
  { name: "Bureaucracy & law", icon: "Scale" },
  { name: "Privacy & security", icon: "Shield" },
  { name: "Seniors & accessibility", icon: "Accessibility" },
  { name: "Hobbies & outdoors", icon: "Tent" },
  { name: "Routine & productivity", icon: "ListChecks" },
  { name: "Sales & customers", icon: "Target" },
  { name: "Marketing & social media", icon: "Megaphone" },
  { name: "E-commerce & marketplaces", icon: "Store" },
  { name: "Software development", icon: "Code" },
  { name: "AI tools", icon: "Sparkles" },
  { name: "Creators", icon: "Pencil" },
  { name: "Agencies & services", icon: "Handshake" },
  { name: "Websites & email", icon: "Mail" },
];

// Step 2. "who" is the line under the model name.
export const MODELS = [
  { name: "B2C", who: "A person pays", icon: "User" },
  { name: "B2B", who: "A business pays", icon: "Building2" },
  { name: "B2G", who: "A public body pays", icon: "Landmark" },
  { name: "C2C", who: "Connects private people", icon: "ArrowLeftRight" },
];

// Step 3.
export const VALUES = [
  { name: "Saves money and time", icon: "PiggyBank" },
  { name: "Extra income", icon: "Coins" },
  { name: "New experience", icon: "Sparkles" },
  { name: "Improved process", icon: "Workflow" },
];
