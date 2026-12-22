// artifacts/sourdough/constants/aboutContents.ts
export interface HelpSection {
  heading: string;
  bullets: string[];
}

export interface HelpTab {
  label: string;
  sections: HelpSection[];
}

export type ChangelogVersion = {
  version: string;
  changes: { type: "Added" | "Fixed" | "Changed" | "Removed"; content: string }[];
};

export const HELP: HelpTab[] = [
  {
    label: "The Lab: Planning and Analytics",
    sections: [
      {
        heading: "Vitality Analytics",
        bullets: [
          "Purpose: Found in the Lab, these charts show your starter's historical acidity and lifting curves to verify fermentation speeds and test variables like feed ratios or temperatures.",
          "Acidification Index: Traces real-time pH drop velocity against elapsed hours, visualizing how quickly your culture settles into a stable rhythm.",
          "Lifting Index: Maps hours-to-peak against expansion percentage, helping you diagnose yeast density and metabolic efficiency.",
          "Metabolic Map: Tracks the 'stiffness' (FCS) of your feeds over time, especially useful for stiff levains or pasta madre styles.",
          "Visual Indicators: Contrasts current feed data against your historical Vitality Average (last 5 refreshes).",
        ],
      },
      {
        heading: "Starter Acidification Rate",
        bullets: [
          "What it represents: Acidification rate describes how quickly the pH of a starter changes during a recorded feed session. Bread Lab uses this measurement in its underlying starter analytics.",
          "Calculation: The rate is calculated from the change in pH divided by the elapsed time, expressed in pH units per hour. The calculation uses the session's starting and ending pH values and their associated timestamps.",
          "Relationship to the former activity score: An earlier version of the landing page expressed acidification rate as a normalized percentage, using a reference rate of 0.3 pH units per hour as 100%. The landing page now emphasizes observed pH change over time instead of displaying that percentage.",
          "What it does not mean: Acidification rate is not a direct measurement of yeast or bacterial population, nor is it a comprehensive measure of starter health. It describes the observed pH change over the period measured.",
        ],
      },
      {
        heading: "Feed Planner",
        bullets: [
          "Purpose: Helps you build a levain that peaks on your schedule. It uses smart default estimates or your own history once you have logged 3 feeds.",
          "Sleep Zone Protection: If a levain would peak overnight (8PM–5AM), the advisor suggests optimized feed ratios to shift the peak to a better time.",
          "Automation: Once you have a schedule you like, hit 'Build this Levain' to transfer the data to the Bench and begin the tracker.",
        ],
      },
      {
        heading: "Recipe Builder",
        bullets: [
          "Purpose: Your master formula creation hub in the Lab.",
          "Phase Selection: Select from 21 baking-related phases (scald, autolyse, bulk ferment, etc.), each with customizable ingredients and instructions.",
          "Lineage Tracking: Recipes can be duplicated, allowing you to iterate on a formula while preserving the original version's data.",
          "How recipe labels are chosen: An inoculant label identifies the leavening ingredients Bread Lab can confidently recognize in a recipe: sourdough starter, commercial yeast, a combination of both, or a measured poolish, biga, or sponge. The label describes what the ingredient list specifies—not how the dough will ferment. If the ingredients are vague or incomplete, Bread Lab leaves the label off rather than guessing. No label doesn’t necessarily mean no leavening; it means there isn’t enough information to identify it confidently.",
        ],
      },
    ],
  },
  {
    label: "The Bench: Active Execution",
    sections: [
      {
        heading: "Feed Tracker",
        bullets: [
          "Purpose: Located on the Bench, this tool is used to track starter refreshes and audit the ongoing health of your sourdough starter. Once completed, each refresh is available for review in the Log Hub.",
          "Feed Amount Inputs: Captures exact input weights in grams for starter inoculation, flour, and water, and provides a feeding ratio.",
          "Enriched Dough Toggle: A specialized sugar switch to log data variations when feeding sweet doughs or specialized cultures.",
          "Flour Blend Sliders: A slider to precisely record custom percentage ratios of All-Purpose (AP) versus Whole Wheat (WW) flours.",
          "Initial Metric Logs: Records baseline numbers, including initial acidity (pH), temperature, and starter volume (in mL), right after a fresh mix. The starter volume is compared against the peak volume to give a rise percentage.",
          "Visual Baseline: Includes an integrated camera icon to instantly attach a 'Just Fed' photo, giving you a visual height benchmark to measure against the peak rise.",
          "Start Feed Timer: Starts a timer on the screen showing elapsed time since the most recent refresh.",
        ],
      },
      {
        heading: "Track a Feed (Active Session)",
        bullets: [
          "Active Elapsed Timer: Features a prominent digital stopwatch at the top during active refresh sessions.",
          "Active Metrics: A '+ Log Reading' button allows you to log pH, temperature, current volume, and observations during the refresh. Data points are timestamped to the stopwatch.",
          "Session Termination: A 'Mark as Peak' button allows for one final reading and photo before saving the data to the Log Hub.",
        ],
      },
      {
        heading: "Recipe Runner",
        bullets: [
          "Purpose: The active dashboard on the Bench used while you are hands-on in the kitchen during a live bake.",
          "Dynamic Scaling Controls: Provides instant global multiplier buttons (0.5× to 3×) that update all ingredient measurements automatically.",
          "Non-Linear Navigation: Features independent 'Start' buttons next to every step, allowing you to jump around or execute steps out of order based on dough progression.",
          "Independent Step Timers: Tracks the real-time duration of your active step alongside a global phase counter and progress bar.",
          "Journal Overlay: A full-screen scratchpad to log reflections. You can tag comments to specific phases to help dial in your recipe for the next bake.",
        ],
      },
    ],
  },
  {
    label: "The Log: Review and Improve",
    sections: [
      {
        heading: "Bake History",
        bullets: [
          "Purpose: Your high-level monthly log and baking schedule journal, located in the Log Hub.",
          "Activity Metric Badges: Highlights key stats like your current Day Streak and monthly activity totals.",
          "Data History Feed: Selecting a day on the calendar populates a ledger with your historical feed and bake logs.",
          "Detailed Review: Tap any entry to see its full data set, including pH readings, photos, and bake notes.",
          "Cloud Synchronization: Automated backups ensure your data is accessible across devices.",
        ],
      },
      {
        heading: "Diagnostic",
        bullets: [
          "Purpose: The scientific analysis engine under the Diagnostic tab of the Log Hub, translating post-bake outcomes into actionable single-variable recipe iterations.",
          "Defect Identification & Rating: Tag structural or visual defects (e.g., Fool's Crumb, Over-Proofed) and provide 1-5 star ratings across Crumb, Crust, and Flavor.",
          "Automated Diagnostic Analysis: Evaluated tagged defects against Bench telemetry (or smart fallback baselines) to isolate root-cause mechanisms and display recommendations.",
          "Science Deep Dives: Embedded scientific guides explaining the physical and biological drivers behind each defect.",
          "Single-Variable Iteration Loop: Generates isolated driver recommendations (+45 min bulk, -4 hrs cold retard) and hypothesis notes before committing the updated recipe to the Lab.",
        ],
      },
      {
        heading: "Resources",
        bullets: [
          "Purpose: Found under the Resources section of the Log Hub, providing app guides, documentation, and global settings.",
          "Global Preferences: Set your preferred units for temperature (°F/°C) and manage accessibility font scaling.",
          "Developer Contact: Email support for bugs, feature requests, or project feedback.",
          "Legal: Access the Privacy Policy and app version information.",
        ],
      },
    ],
  },

];

export const CHANGELOG: ChangelogVersion[] = [
    {
      version: "v2.7.3", /* -- alpha-1 thru alpha-XX; published 202XXXXX -- */
      changes: [
        { type: "Changed", content: "" },
        { type: "Changed", content: "" },
      ],
    },
    {
      version: "v2.7.2", /* -- alpha-1 thru alpha-4; published 20261219 -- */
      changes: [
        { type: "Changed", content: "Recipe Builder and Recipe Picker now give recipe titles the same full card width while keeping names to two lines." },
        { type: "Changed", content: "Bulk Check-In now presents four compact measurements, follows your global temperature preference, and records optional pH readings in the bulk table." },
      ],
    },
    {
      version: "v2.7.1", /* -- alpha-1 thru alpha-6; published 20261205 -- */
      changes: [
        { type: "Changed", content: "Fixed two broken Candidate import pathways." },
        { type: "Changed", content: "If you complete a phase in the Recipe Runner while a previous phase is still open, the Runner will jump to that phase and it will flash to let you know." },
      ],
    },
    {
      version: "v2.7.0", /* -- alpha-1 thru alpha-12; published 20261130 -- */
      changes: [
        { type: "Changed", content: "Cleaned up the formatting of the science articles. Equations are now easier to read in dark mode, and long equations wrap." },
        { type: "Changed", content: "Brought the app into R8/Obfuscation compliance for continued use in the Play Store." },
      ],
    },
    {
      version: "v2.6.1", /* -- delta-1 thru zeta-14; published 20261128 -- */
      changes: [
        { type: "Changed", content: "Iterated recipe names now show their iteration number in the name field automatically - nothing needed on your end." },
        { type: "Changed", content: "Improved the handoff from completed bake to the History page; bakes now show up in History before they're reviewed and scored." },
        { type: "Added", content: "Added inoculation pills to the Recipe Builder cards, and improved the %age calculation." },
      ],
    },
    {
      version: "v2.6", /* -- published 20261121 -- */
      changes: [
        { type: "Added", content: "If sharing a recipe into the app runs into a network problem, the URL is stored until access is restored. This cache DOES NOT survive signing in or out before the candidate is brought in." },
        { type: "Fixed", content: "The overlay journal used for active bakes in Recipe Runner didn't have a dark mode treatment; now it does." },
        { type: "Fixed", content: "Better functionality in the Diagnostic Review page (some recipes would get stuck and report completed without completing)." },
        { type: "Changed", content: "Added more detail to the (shared or printed) Feed Session report." },
        { type: "Changed", content: "Cleaned up the Select Recipe (picker) screen to look more like Recipe Builder - rather than a long list, the recipes now show as stacked cards." },
      ],
    },
    {
      version: "v2.5.5", /* -- published 20261115 -- */
      changes: [
        { type: "Added", content: "Cleaned up the app landing page, and added some new functionality." },
        { type: "Added", content: "Moved the Recipe Candidate workflow to Recipe Builder, while preserving pasting a recipe as a Quick Action on the landing page." },
        { type: "Fixed", content: "Printing is Back: The Share and Print icons in Recipe Builder got shoved off the edge of the cards when we moved from flat to stacked. They've been recovered." },
        { type: "Fixed", content: "Improved use and functionality of the recipe cards in Recipe Builder. Duplicated recipes are now treated as Masters, etc." },
        { type: "Fixed", content: "UI tweaks (better contrast for some elements, both in light and dark mode), clearer wording of hints, etc." },
        { type: "Added", content: "Bake Data Collection and Governance: we are working toward a system of anonymized data collection to help improve the Bulk Fermentation engine, and to improve how bakers interact with the app. This is a notification only, implementation (and the tool to opt-out) will be released in the 3.0 update." },
        { type: "Changed", content: "Improving robustness: we have found some fragile workflows and are working to resolve them. We're starting upstream and working our way to the end. This will be an ongoing effort." },
      ],
    },
    {
      version: "v2.5.4", /* -- published 20261009 -- */
      changes: [
        { type: "Added", content: "Sharing recipes into Bread Lab is now functional, though a bit limited. Web pages are generally fine - it's definitely faster to use the Share button than to paste raw text (though that works too)." },
      ],
    },
    {
      version: "v2.5.3", /* -- published 20261002 -- */
      changes: [
        { type: "Added", content: "Recipe Picker Cards: Replaced horizontal list rows with standalone recipe cards." },
        { type: "Changed", content: "Fraction Preservation: Fractions entered into Recipe Builder are no longer scaled as decimals, but will retain their fraction-ness." },
        { type: "Changed", content: "Inoculation Parser: Commercial yeasts are now counted before wild yeast preferments, and those are detected better. Terms like discard, sponge, mother all count as sourdough starter." },
      ],
    },
    {
      version: "v2.5.2", /* -- published 20260925 -- */
      changes: [
        { type: "Fixed", content: "Diagnostic Success Evaluation: Positive bake attributes (like Airy Crumb or Strong Rise) no longer count as defects." },
        { type: "Fixed", content: "Iteration Versioning: Master recipes no longer contribute to the iteration count." },
        { type: "Added", content: "Flexible Bake Finish: Log & Finish button is no longer hidden, even when it wouldn't make sense to press it." },
        { type: "Fixed", content: "Recipe Linking: The Go to Recipe Builder button on the Recipe Runner landing page stopped working. We started it again." },
        { type: "Fixed", content: "Fold Timing Chits: The feature was built but never turned on. That's done now." },
      ],
    },
    {
      version: "v2.5.1", /* -- published 20260925 -- */
      changes: [
        { type: "Added", content: "Upgraded Bulk Ferment Engine: rebuilt it as an 8-layer state estimator architecture featuring Causal Thermal Exposure integration, P/D rate correction, latched target rise fraction, and confidence scoring (High/Med/Low)." },
        { type: "Added", content: "Fold Timing Chits: Added elapsed minute badges (+Xm) below completed fold indicators in PhaseCard to track fold intervals relative to phase start." },
        { type: "Changed", content: "Better Quality: Built a fair amount of code quality checks so that the app won't break as it scales, namely validation testing and harnessing." },
        { type: "Fixed", content: "Storage Self-Healing: Added defensive filtering in recipeStorage to automatically clean up duplicate or zombie active bakes that were already archived into history." },
      ],
    },
    {
      version: "v2.5.0", /* -- published 20260918 -- */
      changes: [
        { type: "Added", content: "Articles in Resources: We started a growing list of scholarly articles about kitchen science. To manage that, the app now includes full LaTeX support for equations." },
        { type: "Changed", content: "Better Quality: Built a fair amount of code quality checks so that the app won't break as it scales. Linting, better documentation, more typechecks, etc." },
        { type: "Fixed", content: "Phase Sorting: At some point, adding new phases to existing recipes caused them to append at the end. They now insert where they would in the baking process." },
      ],
    },
    {
      version: "v2.4.0", /* -- published 20260911 -- */
      changes: [
        { type: "Added", content: "Concurrent Bakes: Support for two simultaneous active sessions via a tabbed interface." },
        { type: "Added", content: "Overlapping Index Tabs: A new navigation pattern for recipe lineages that allows 1-tap switching between versions directly from the list." },
        { type: "Changed", content: "Descriptive PDF Naming: Renamed shared files from generic UUIDs to sanitized recipe titles." },
        { type: "Fixed", content: "Diagnostic Deletion Crash: Fixed app reset when deleting a bake currently being reviewed in the Diagnostic Hub." },
      ],
    },
    {
      version: "v2.3.0", /* -- published 20260904 -- */
      changes: [
        { type: "Changed", content: "Professional Diagnostic RCA: Overhauled the diagnostic engine with a 19-trait dictionary and logic trees to intelligently infer root causes for Bulk Fermentation and Final Proofing." },
        { type: "Changed", content: "Unified Diagnostic Summary: Replaced symptom cards with a consolidated summary featuring `Live Math` telemetry injection to explain yeast activity and structural results." },
        { type: "Added", content: "Instant Review Flow: Added a `Review & Log` button to completed bakes for instant rating and archiving to prevent backlogs." },
        { type: "Added", content: "Trait Glossary: Added a comprehensive, categorized Trait Glossary to the Resources page for permanent reference." },
        { type: "Fixed", content: "Print/Share Stability: Hardened the printing engine with lock-safety and UTF-8 encoding to resolve physical device hangs." },
      ],
    },
    {
      version: "v2.2.1", /* -- published 20260829 -- */
      changes: [
        { type: "Fixed", content: "Reliable Saves: Fixed a freeze when saving bake reviews on physical devices; saves are now instantaneous locally with background sync." },
        { type: "Fixed", content: "Smoother Save Experience: Reviews immediately switch to read-only mode, dismiss the keyboard, and show a saving indicator to prevent double-submits." },
        { type: "Fixed", content: "The Fold Counter in Recipe Runner disappeared for a time; it's back now." },
        { type: "Fixed", content: "Navigating to the History page in the Log now correctly highlights today, rather than no day." },
        { type: "Fixed", content: "Lingering visual fixes." },
      ],
    },
    {
      version: "v2.2.0", /* -- published 20260828 -- */
      changes: [
        { type: "Fixed", content: "Stale Sync Mapping: Fixed a bug where the outcome object was being omitted during API-to-local storage mapping, causing reviews to disappear after a manual refresh." },
        { type: "Added", content: "Optional Log & Finish: Bakers can now record scores and defects for a successful bake without being forced to create a new recipe iteration in the Lab." },
        { type: "Added", content: "Stars Rating in History: Graded bakes now feature indicators in the History Calendar and star ratings (1-5) directly in the history list for quick performance tracking." },
        { type: "Added", content: "Past Bake Review: Added a 'Score & Review Bake' button in the bake history details, allowing users to deep-link into a diagnostic post-mortem for any past session" },
      ],
    },
    {
      version: "v2.1.0", /* -- published 20260816 -- */
      changes: [
        { type: "Changed", content: "The Log now acts as your baker's journal, showing recent bake notes and allowing recipe updates directly from history." },
        { type: "Added", content: "Recipe Card Stacks: The Lab Hub now organizes recipes into stacks of 3 (Master + 2 recent), soft-archiving intermediate versions to keep your workspace clean while preserving historical grain for future trend analysis." },
        { type: "Added", content: "Science Deep Dives: A new catalog of 8 detailed articles explaining the biochemistry of common bake defects (Fool's Crumb, Over-Proofed, etc.), accessible directly from Diagnostics and the Science Hub." },
     ],
    },
    {
      version: "v2.0.0", /* -- published 20260814 -- */
      changes: [
        { type: "Changed", content: "Architecture Overhaul: Features are now categorized into three distinct hubs: The Bench (Execution), The Lab (Planning), and The Log (History)." },
        { type: "Added", content: "Bakers new to sourdough starters can complete a guided program to establish a new starter. Check in each day for instructions!" },
        { type: "Added", content: "Recipes may now be duplicated, and their lineage is tracked so you don't lose data when iterating." },
      ],
    },
    {
      version: "v1.1.1", /* -- published 20260807 -- */
      changes: [
        { type: "Fixed", content: "The print feature works again, including with checkboxes." },
        { type: "Fixed", content: "Some bakers had difficulty accessing or changing their name+name login. That has been resolved." },
      ],
    },
    {
      version: "v1.1.0", /* -- published 20260727 -- */
      changes: [
        { type: "Added", content: "On demand, you can take a tour of the app to see or be reminded of the many different ways that the Sourdough Bread Lab app can help turn bakers into scientists, and back again. Start your tour by clicking the Tour button in the About tab." },
        { type: "Changed", content: "Recipe cards are now structured differently, increasing their functionality. Both ingredients and instructions have checkboxes so that you always know where you are. This change, and the tour, are big enough to justify the rev jump to 1.1." },
        { type: "Changed", content: "Tweaked the Stiffness slider of the Plan a Feed page. The extreme limits are now more reasonable and a reset button has been added." },
        { type: "Fixed", content: "The yield value in Recipe Builder wasn't being written to the database so the wrong info was being pulled by the Recipe Runner." },
        { type: "Added", content: "Recipe yield is now visible on a recipe card summary." },
      ],
    },
    {
      version: "v1.0.16", /* -- published 20260714 -- */
      changes: [
        { type: "Fixed", content: "The Metabolic Map wasn't showing individual data points correctly - a constant was called in the wrong spot." },
      ],
    },
     {
      version: "v1.0.15", /* -- published 20260711 -- */
      changes: [
        { type: "Fixed", content: "Lingering visual fixes." },
        { type: "Changed", content: "Increased the accuracy of the Bulk Ferment completion estimate. We now calculate your recipe's inoculation percent and use it as either 10%, 20%, or 30% to build a better timeframe." },
        { type: "Added", content: "A new graph on the Graph tab, Metabolic Map, tracks the stiffness of your feeds over time. If you feed or build levains other than 1:1:1, this will be an especially useful tool." },
        { type: "Changed", content: "Updated the Plan a Feed page to allow for predicting rise times of those stiffer or slacker refreshes and levains." },
        { type: "Added", content: "The app's privacy policy has been added as a clickable link in the About & Legal section of the About tab." },
        { type: "Added", content: "Small banners showing items we use in the kitchen are now at the bottom of the Feed tab and the Recipe Runner. As an Amazon Affiliate, we believe in these products and use them when we bake." },
      ],
    },
    {
      version: "v1.0.14", /* -- published 20260703 -- */
      changes: [
        { type: "Fixed", content: "A typo caused a silent crash when clicking on the Graph tab. Rookie mistake." },
      ],
    },
    {
      version: "v1.0.13", /* -- published 20260703 -- */
      changes: [
        { type: "Fixed", content: "Changed the Plan a Feed model from using linear regression to an exponential model. Exceedingly long target feed times no longer generate funky feed ratios." },
        { type: "Changed", content: "More back-end refactoring (which means more bug-hunting)." },
        { type: "Added", content: "Recipes printed from the Recipe Builder now have checkboxes next to ingredients and instructions. Bakers using paper should be able to keep track of where they are and what they've done." },
        { type: "Added", content: "The Bulk Fermentation phase of an active bake now helps you predict when the dough will be ready for shaping. By observing your dough and logging some readings, you can better predict when your dough is ready." },
        { type: "Changed", content: "Moved to an Artisan Hearth style for the app visuals." },
      ],
    },
    {
      version: "v1.0.12", /* -- published 20260626 -- */
      changes: [
        { type: "Fixed", content: "Unified the view for data entry during an active feed. The initial reading, active log entries, and peak all allow you to gather the same data in the same format." },
        { type: "Added", content: "Increased the amount of refresh data shown on the 'report card' in the Calendar tab." },
        { type: "Changed", content: "Loosened the data collection requirements for the Refresh tab. Some users may simply want to track their refreshes by volume and time." },
        { type: "Changed", content: "Not directly tied to the app, but backend code has been modified to accommodate a web version." },
        { type: "Changed", content: "Made the printed PDFs 'prettier'. They now look like the cards in the app or webapp rather than a 1990s data table." },
        { type: "Added", content: "The Plan a Feed page on the Feed tab is now live. If you have logged at least 3 refreshes in the app, your starter vitality data is used to estimate time-to-peak, and can warn you if it's scheduled to peak overnight." },
        { type: "Added", content: "Device sync has worked for active bakes, now it works for active feeds. If you started a refresh on the web, you can see it on your phone within a few minutes. We use the rule `last write wins`, so whichever device updated the feed most recently gets updated to all other devices." },
        { type: "Changed", content: "The notepad in the Recipe Runner (have you used it yet?) now handles phase tags much more cleanly." },
      ],
    },
    {
      version: "v1.0.11", /* -- published 20260620 -- */
      changes: [
        { type: "Added", content: "Global preferences (e.g., °F or °C) section in the About tab." },
        { type: "Changed", content: "Some significant code 'refactoring' to make future development easier." },
        { type: "Added", content: "The Initial Readings section of the Feed tab now asks for a starting temperature and this initial data is immediately shown in the Live Vitality Curve." },
        { type: "Changed", content: "Sections in the About tab are now collapsible to keep the page manageable to read." },
        { type: "Added", content: "A floating Save button in the Recipe Builder. No more need to scroll back up to the top of a new recipe to save (though that still exists for now)." },
        { type: "Added", content: "Fold markers are now available in the Stretching and Folding phase of a bake. No need to use the timer to know how many folds you have completed, just tap the circle." },
        { type: "Changed", content: "Cleaned up the Recipe print feature to look a bit nicer (e.g., nicer font)." },
        { type: "Changed", content: "Cleaned up the Live Feed data to make analysis easier." },
      ],
    },
    {
      version: "v1.0.10",
      changes: [
        { type: "Added", content: "Plan a Feed placeholder toggle at the top of the Feed tab." },
        { type: "Added", content: "Enabled React Native 'New Architecture' (Fabric) — significantly boosting UI responsiveness and gesture performance across the app." },
        { type: "Changed", content: "Switched to Row-Level Security (RLS) with passwordless anonymous sign-ins, cryptographically locking your data to your identity." },
        { type: "Added", content: "Yield Pill persistence — batch sizes now sync from the Recipe Builder and are preserved in the cloud and Bake History." },
        { type: "Added", content: "Dynamic Scaling Engine — the Recipe Runner now live-scales yield counts and all ingredient measurements based on your selected multiplier (0.5× to 3×)." },
        { type: "Added", content: "Smart Rounding Logic — scaled measurements follow professional baker rules for precision." },
        { type: "Changed", content: "Yield entry UX — the default '1' in the Builder is now a grey breadcrumb placeholder that is overwritten instantly." },
        { type: "Fixed", content: "Resolved a 6000ms timeout crash on Web/Emulator browsers caused by blocking reset dialogs." },
        { type: "Fixed", content: "Modernized workspace infrastructure to resolve cloud synchronization and dependency conflicts." },
      ],
    },
    {
      version: "v1.0.9",
      changes: [
        { type: "Added", content: "Acidification Index interpretation guide on this screen." },
        { type: "Changed", content: "Acidification Index y-axis now hard-floors at 0 and uses a median-based ceiling." },
        { type: "Added", content: "Outlier pill badges for data points exceeding the computed ceiling." },
      ],
    },
    {
      version: "v1.0.8",
      changes: [
        { type: "Added", content: "°F/°C temperature unit toggle in the Log Reading modal." },
        { type: "Added", content: "Live Vitality Curve — pH chart now includes temperature overlay and fermentation bands." },
        { type: "Added", content: "Temperature zone labels shown in crosshair tooltip." },
        { type: "Added", content: "Analytics charts gain horizontal scrolling after 20 data points." },
        { type: "Changed", content: "Temperature overlay and band colors are theme-aware." },
      ],
    },
    {
      version: "v1.0.6",
      changes: [
        { type: "Added", content: "Graph tab now shows individual session lines for selected tags." },
        { type: "Added", content: "Long-press crosshair on pH chart to scrub and read exact values." },
        { type: "Added", content: "Recipe list A–Z index tabs with vintage keycap design." },
        { type: "Added", content: "Settings section to toggle 'Respect full system font size'." },
      ],
    },
    {
      version: "v1.0.4",
      changes: [
        { type: "Added", content: "Cloud sync via Supabase — data is now backed up and accessible across devices." },
        { type: "Added", content: "Share a completed bake as a PDF directly from the detail card." },
        { type: "Fixed", content: "Resolved calendar sync and recipe restoration bugs." },
      ],
    },
    {
      version: "v1.0.1",
      changes: [
        { type: "Removed", content: "pH over-time chart from the Active Feed view and Help reference." },
      ],
    },
];

export const ACIDIFICATION_DATA = {
  title: "Acidification Index",
  body: "Each data point is your starter's average pH drop per hour for that feed session. For a standard flour-and-water or whole wheat starter, a flattening or downward trend over time indicates a maturing, well-balanced culture — the bacteria have settled into a stable rhythm. For a sweet starter, an upward trend is the healthy signal: your culture is overcoming sugar pressure and acidifying more aggressively with each feed.",
  sections: [
    {
      heading: "The Sweet Spot (Low & Stable)",
      visual: "A tight, flat line right above zero (0.05-0.15 ΔpH/hr).",
      diagnosticStandard: "A mellow yeast-leaning culture with minimal bacterial activity.",
      diagnosticSweet: "With a low hydration, this is perfect for a pasta madre style dough.",
      italicLabel: "pasta madre",
      insight: "If kept in an 80°F environment, you have a low-acid runway for the yeast to build lifting power.",
      status: "Ready for enriched bakes."
    },
    {
      heading: "The Awakening (Low & Increasing)",
      visual: "The graph line starts near zero and steps steadily upward over 3–4 consecutive feeds.",
      diagnosticStandard: "The culture is waking up from refrigeration or recovering from neglect. Biomass is expanding exponentially.",
      diagnosticSweet: "The yeast and bacteria are successfully neutralizing the high osmotic pressure of the sugar and are learning how to ferment well in a low-moisture environment.",
      insight: "Your culture is actively building metabolic velocity and adapting to its environment. If this is a sweet starter, it confirms the cells are successfully overcoming sugar pressure.",
      status: "Hold. Wait for the velocity to flatten before baking."
    },
    {
      heading: "The Acid Tank (High & Stable)",
      visual: "The line plateaus aggressively high on the Y-axis (well above 0.35 ΔpH/hr), refusing to drop from feed to feed.",
      diagnosticStandard: "Hyper-acidic runaway. The bacteria are completely outrunning the yeast, dropping the pH into the high 3s almost immediately. This creates an extreme risk of proteolysis (gluten-melt).",
      diagnosticSweet: "Severe acid shock. The yeast is completely paralyzed by sugar pressure, stretching the hours-to-peak denominator out, while high-stress bacteria panic-produce acid.",
      insight: "Acidification velocity is dangerously high, meaning bacteria are outrunning your yeast. This risks degrading your dough's gluten structure, leading to a sticky, unmanageable mix.",
      status: "Do Not Bake. Dilute immediately with a high-ratio refresh (e.g., 1:2:2 or 1:3:3) to reset the baseline."
    },
    {
      heading: "The Compression Slide (High & Decreasing)",
      visual: "The line starts at a high peak and slopes downward over several consecutive feeds.",
      diagnosticStandard: "Systemic exhaustion or product inhibition. The starter has accumulated so much residual acid that it is beginning to inhibit its own bacteria. This indicates acid accumulation slowing the bacteria; advise diluting the acid pool with a large refresh.",
      diagnosticSweet: "The yeast population has adapted to the sugar and is exploding. Because the yeast is crushing the timeline and driving down the \"hours to peak\" window, it compresses the hours. This is an excellent sign that surging yeast speed is compressing the fermentation window.",
      insight: "Acid velocity is tapering down.",
      status: "Balanced and ready if yeast capacity is high."
    }
  ]
};

export const LIFTING_DATA = {
  title: "Lifting Index",
  body: "Bars show how many hours it took your starter to reach peak volume; open triangles show how much it expanded at peak (rise %). Bar fill varies by starter type: solid for standard, diagonal hatch for sweet, cross-hatch for whole wheat.\n\nThe two axes are locked to a shared metabolic baseline: 4 hours to peak and 100% expansion always sit at the same vertical position. Both axes scale up together when either value exceeds that target. The spatial relationship between the top of a bar and its triangle is directly diagnostic. Check the baker's notes for any session to see the context recorded at the time.",
  sections: [
    {
      heading: "The Golden Gap",
      visual: "A short bar with a triangle floating well above it.",
      diagnostic: "High metabolic efficiency — the yeast achieves maximum volumetric output in minimum time.",
      insight: "The wild yeast population is dense, stress-tolerant, and actively outrunning gluten degradation. This starter will yield a light, airy crumb and an explosive oven spring. Check the baker's notes for this session — a recent flour switch, a pinch of rye, or an especially warm proof will often explain the surge."
    },
    {
      heading: "The Parallel Alignment",
      visual: "The triangle and the top of the bar sit at roughly the same height, in the upper or middle section of the chart.",
      diagnostic: "Balanced vitality — the culture is hitting its exact baseline targets and is highly predictable.",
      insight: "The yeast is working at a steady pace that perfectly matches the structural strength of the flour. This is the green light for standard dough scheduling. Check the baker's notes for this session to confirm the schedule and temperature matched what you were targeting."
    },
    {
      heading: "The Stretched Gap",
      visual: "A very tall bar with a triangle sitting close to — but still above — the bar top.",
      diagnostic: "Sluggish endurance — the yeast has gas capacity but its metabolic rate is slow.",
      insight: "The yeast population is viable but likely sparse or cold-dormant. If used in a final dough now, bulk fermentation will drag on for hours, risking over-acidification before the dough doubles. Check the baker's notes for this session — a cold kitchen overnight or a reduced feed ratio are the most common culprits."
    },
    {
      heading: "The Compressed Deficit",
      visual: "A tall bar with the triangle buried beneath the bar top.",
      diagnostic: "A structural or metabolic wall — the yeast took a long time and still achieved very little lift.",
      insight: "Severe stress — either osmotic shock (too much sugar paralyzing the yeast cells) or proteolysis (acid produced so fast, or the starter sat so long that the gluten network liquefied and dropped the gas before momentum built). Check the baker's notes for this session; a higher sugar ratio, a missed feed, or an unusually long ferment will point to the cause."
    },
    {
      heading: "If You See This: The Truncated Session",
      visual: "Both the bar and the triangle are low on the chart.",
      diagnostic: "Likely premature termination — the session ended before the starter reached true peak capacity.",
      insight: "The record was probably closed out early rather than at a natural stopping point. Check the baker's notes for this session — you may have logged a reason at the time."
    }
  ]
};

export const BULK_ENGINE_DATA = {
  title: "Bulk Ferment Engine",
  body: "The Bulk Ferment Engine is a Proportional-Derivative (PD) model designed to predict dough readiness based on real-time volumetric data, thermal kinetics, and biological priors. It shifts from theoretical models to real-time physics as your bake progresses, helping you time the transition from bulk to shaping with precision.",
  sections: [
    {
      heading: "The Biological Prior",
      visual: "The engine anchors its initial estimate to your recipe's inoculation percentage (mapped to 10%, 20%, or 30%).",
      diagnostic: "Establishes the expected fermentation velocity based on Doughlab biological reference charts.",
      insight: "Early in the bulk, the engine trusts the chart more than your readings. This prevents erratic 'Time Remaining' jumps caused by the dough settling or initial degassing during the mix."
    },
    {
      heading: "Smart Hydration Scaling",
      visual: "Recognizes the water content of Milk (87%), Eggs (75%), Honey (18%), and other hydrators.",
      diagnostic: "Higher hydration reduces projected bulk time by 0.8% for every 1% hydration above 70% (capped at 10%).",
      insight: "High-hydration doughs offer less physical resistance to expansion and higher nutrient mobility for yeast. The engine automatically accelerates its baseline projections to account for this increased metabolic speed."
    },
    {
      heading: "Thermal Target Rise",
      visual: "The engine dynamically adjusts the target rise percentage (e.g., 50% vs 100%) based on dough temperature.",
      diagnostic: "Warmer doughs (80°F+) target a smaller volumetric rise to account for continued fermentation during the cool-down phase in the fridge.",
      insight: "Cooler doughs can safely rise further on the bench because they have less 'thermal momentum.' The engine ensures you don't over-proof warm doughs that will keep expanding after shaping."
    },
    {
      heading: "The Complementary Filter (Alpha)",
      visual: "A time-weighted 'Alpha' value that blends Baseline Velocity with Measured Velocity.",
      diagnostic: "As bulk progresses, the engine trusts your specific dough's measured expansion rate more and more.",
      insight: "By the time you are near the target, the engine has virtually ignored the starting charts and is calculating your finish time based purely on the actual physics of your bowl."
    }
  ]
};
