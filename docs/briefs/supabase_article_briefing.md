# Developer Briefing: Supabase Integration for Science Deep Dives

## Overview
To decouple editorial content updates from Play Store deployments, we are migrating the "Science Deep Dives" scholarly articles from hardcoded TypeScript files (`scienceContents.ts`) to a dynamic Supabase table.

This document defines the database schema, security rules, and data-fetching patterns using our existing `@supabase/supabase-js` and `@tanstack/react-query` stack.

---

## 1. Database Schema (`science_articles`)

Create a table named `science_articles` in Supabase with the following column structure:

| Column Name | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | Primary Key, Default: `gen_random_uuid()` | Unique record identifier |
| `slug` | `text` | Unique, Not Null | Article lookup key (e.g., `bulk_thermodynamics`) |
| `title` | `text` | Not Null | Article display title |
| `is_published` | `boolean` | Default: `false` | Controls draft vs. live state |
| `blocks` | `jsonb` | Not Null | Array of structured content blocks |
| `further_study_topics` | `jsonb` | Default: `[]` | Array of follow-up study topic strings |
| `created_at` | `timestamptz` | Default: `now()` | Record creation timestamp |
| `updated_at` | `timestamptz` | Default: `now()` | Last modification timestamp |

### Row-Level Security (RLS)
Ensure Row-Level Security is enabled on `science_articles`:
* **Read Access:** Public `SELECT` policy allowed where `is_published = true`.
* **Write Access:** Restricted to service-role / authenticated admin accounts.

---

## 2. TypeScript Type Definitions

Update or sync `@workspace/api-spec` (or your local schema types) to reflect the database model (code is example, not strict requirement):

```typescript
export interface ArticleBlock {
  type: "paragraph" | "heading" | "equation";
  text: string;
  italic?: boolean;
}

export interface ScienceArticle {
  id: string;
  slug: string;
  title: string;
  isPublished: boolean;
  blocks: ArticleBlock[];
  furtherStudyTopics: string[];
  createdAt: string;
  updatedAt: string;
}

```

---

## 3. Data Fetching Pattern (`React Query` + Supabase)

Wrap the Supabase fetch query in a custom hook using `@tanstack/react-query` to ensure instant loading, local caching, and graceful fallback.

### Fetch Function (`src/api/scienceArticles.ts`)

```typescript
import { supabase } from '../lib/supabase';
import { ScienceArticle } from '../types';

export const fetchScienceArticleBySlug = async (slug: string): Promise<ScienceArticle> => {
  const { data, error } = await supabase
    .from('science_articles')
    .select('*')
    .eq('slug', slug)
    .eq('is_published', true)
    .single();

  if (error) {
    throw new Error(`Failed to fetch article [${slug}]: ${error.message}`);
  }

  return {
    id: data.id,
    slug: data.slug,
    title: data.title,
    isPublished: data.is_published,
    blocks: data.blocks,
    furtherStudyTopics: data.further_study_topics,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
};

```

### Custom Hook (`src/hooks/useScienceArticle.ts`)

```typescript
import { useQuery } from '@tanstack/react-query';
import { fetchScienceArticleBySlug } from '../api/scienceArticles';
import { FALLBACK_ARTICLES } from '../data/fallbackArticles';

export const useScienceArticle = (slug: string) => {
  return useQuery({
    queryKey: ['scienceArticle', slug],
    queryFn: () => fetchScienceArticleBySlug(slug),
    staleTime: 1000 * 60 * 60 * 24, // Cache for 24 hours
    placeholderData: FALLBACK_ARTICLES[slug], // Instant render offline or during initial fetch
  });
};

```

---

## 4. UI Layer Constraints (`KnowledgeHubArticle.tsx`)

1. **Fallback Readiness:** Ensure `KnowledgeHubArticle.tsx` handles loading states gracefully while displaying local fallback data from `FALLBACK_ARTICLES` during network latency.
2. **Generic Block Rendering:** Render `blocks` dynamically from the returned object without relying on static local imports from `scienceContents.ts`.
3. **Type Guard Routing:** Retain the `isEngineScienceArticle` type guard to route seamlessly between static defect troubleshooting guides and dynamic scholarly engine articles.
4. **Data Encoding Note:** Store standard single-escaped LaTeX strings directly in Supabase JSON fields (e.g., "\frac{dT}{dt}"). Do not double-escape backslashes when inserting into jsonb columns, as the native JSON parser will handle string unescaping upon retrieval.

```