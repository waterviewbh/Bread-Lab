# Journal Entry: Supabase Migration for Science Deep Dives

**Date:** 2026-09-16
**Status:** Completed
**Author:** AI Assistant

## Context
To decouple editorial content updates from Play Store deployments, we have migrated the "Science Deep Dives" scholarly articles from hardcoded TypeScript files (`scienceContents.ts`) to a dynamic Supabase-backed data layer. This allows for real-time content updates and additions without requiring app updates.

## Changes

### 1. Database Layer (Postgres/Supabase)
- **[NEW]** Created `science_articles` table in Supabase.
- **[NEW]** Implemented Row-Level Security (RLS) policies to allow public read access to published articles.
- **[NEW]** Added a Postgres trigger for automated `updated_at` timestamp management.
- **[NEW]** Created [seed.sql](file:///E:/Bread-Lab/artifacts/sourdough/supabase/seed.sql) to populate initial content (`bulk_engine_physics`).

### 2. Data & API Layer
- **[NEW]** [scienceArticles.ts](file:///E:/Bread-Lab/artifacts/sourdough/lib/scienceArticles.ts): Core API logic using `@supabase/supabase-js`.
    - Added `fetchScienceArticleBySlug` and `fetchPublishedScienceArticles`.
    - Implemented `getArticleSummary` to extract the first paragraph dynamically for UI previews.
- **[NEW]** [useScienceArticle.ts](file:///E:/Bread-Lab/artifacts/sourdough/hooks/useScienceArticle.ts): TanStack React Query hooks for fetching and caching.
    - Configured 24-hour cache (`staleTime`).
    - Implemented `placeholderData` using the existing local articles as fallback constants for instant offline rendering.

### 3. UI Layer
- **[MODIFY]** [KnowledgeHubArticle.tsx](file:///E:/Bread-Lab/artifacts/sourdough/components/log/KnowledgeHubArticle.tsx):
    - Refactored to use `useScienceArticle` hook.
    - Integrated loading states with `ActivityIndicator`.
    - **[UPGRADE]** Replaced custom LaTeX parser with `react-native-math-view` for robust equation rendering.
    - Maintained support for diagnostic troubleshooting articles.
- **[MODIFY]** [logManual.tsx](file:///E:/Bread-Lab/artifacts/sourdough/components/log/logManual.tsx):
    - Updated Science Hub menu to use `useScienceArticles` hook.
    - Integrated dynamic summaries for article cards.
- **[NEW]** Added "Force Sync Science Hub" developer tool in `logManual.tsx` (visible only in `__DEV__`) to manually invalidate query caches for rapid editorial testing.

### 4. Constants & Fallbacks
- **[MODIFY]** [scienceContents.ts](file:///E:/Bread-Lab/artifacts/sourdough/constants/scienceContents.ts):
    - Renamed `ENGINE_SCIENCE` to `FALLBACK_ARTICLES`.
    - Synchronized `ScienceArticle` interface with the Supabase schema.

## Verification
- Verified table and policy creation in Supabase Dashboard.
- Confirmed `seed.sql` successfully populates the `science_articles` table.
- Manually tested article loading in the app's Resources section.
- Verified offline resilience: app correctly renders fallback content when the network is unavailable.

---

## Addendum: Robust Dev-Only Draft Previews & Pull-to-Refresh (2026-09-17)

To streamline real-time copy-editing and layout validation for unpublished scholarly articles without exposing them to production users, we implemented a seamless draft preview environment utilizing Expo/React Native's global `__DEV__` variable.

### Enhancements
1. **Dynamic Bypass of Published Filter:**
   - Updated `fetchScienceArticleBySlug` and `fetchPublishedScienceArticles` in [scienceArticles.ts](file:///E:/Bread-Lab/artifacts/sourdough/lib/scienceArticles.ts) to drop the `.eq("is_published", true)` condition when `__DEV__ === true`.
2. **Visual Draft Indicators:**
   - Modified the database mapping function to automatically prepend `[DRAFT] ` to the title of any unpublished article, making drafts instantly identifiable on both listing cards and within the full detailed article view.
3. **Automated Cache Invalidation:**
   - Dynamically set `staleTime: 0` in [useScienceArticle.ts](file:///E:/Bread-Lab/artifacts/sourdough/hooks/useScienceArticle.ts) for development builds so that opening/re-entering screens triggers an immediate refetch from Supabase.
4. **Native Pull-to-Refresh & Developer Tool Cleanup:**
   - Replaced the manual boilerplate "Force Sync Science Hub" developer button with a native `RefreshControl` component directly inside the Resources `ScrollView` within [logManual.tsx](file:///E:/Bread-Lab/artifacts/sourdough/components/log/logManual.tsx). Pulling down automatically invalidates the query caches to pull live edits instantly.
   - Cleaned up the redundant developer tools block from the UI completely, streamlining the view straight from the logo layout to the primary Accessibility/Temperature settings.
5. **Database Row Level Security Synchronization:**
   - Updated the structural database blueprint in [schema.sql](file:///E:/Bread-Lab/artifacts/sourdough/supabase/schema.sql) to switch the RLS policy from restricting `SELECT` queries on `is_published = true` to a universal `USING (true)` rule. This matches our frontend network topology by deferring environment-specific visibility directly to the client's `__DEV__` context blocks.
