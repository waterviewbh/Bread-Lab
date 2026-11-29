// lib/scienceArticles.ts
import { supabase } from "./supabase";
import { FALLBACK_ARTICLES } from "@/constants/scienceContents";

export type ScienceContentBlock =
  | { type: "paragraph"; text: string; italic?: boolean }
  | { type: "heading"; text: string }
  | { type: "equation"; text: string };

export interface ScienceArticle {
  id?: string;
  slug: string;
  title: string;
  isPublished?: boolean;
  blocks: ScienceContentBlock[];
  furtherStudyTopics: string[];
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Maps Supabase snake_case response to TypeScript camelCase interface
 */
function mapArticle(data: any): ScienceArticle {
  return {
    id: data.id,
    slug: data.slug,
    title: data.is_published === false ? `[DRAFT] ${data.title}` : data.title,
    isPublished: data.is_published,
    blocks: data.blocks,
    furtherStudyTopics: data.further_study_topics,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}

/**
 * Fetches a single science article by its slug.
 */
export async function fetchScienceArticleBySlug(slug: string): Promise<ScienceArticle> {
  const fallback = Object.prototype.hasOwnProperty.call(FALLBACK_ARTICLES, slug)
    ? FALLBACK_ARTICLES[slug]
    : undefined;

  try {
    if (!supabase) throw new Error("Supabase client not initialized");

    let query = supabase
      .from("science_articles")
      .select("*")
      .eq("slug", slug);

    if (!__DEV__) {
      query = query.eq("is_published", true);
    }

    const { data, error } = await query.single();

    if (error || !data) {
      throw new Error(`Failed to fetch article [${slug}]: ${error?.message ?? "article not found"}`);
    }

    return mapArticle(data);
  } catch (error) {
    if (fallback) return fallback;
    throw error;
  }
}

/**
 * Fetches all published science articles for the hub menu.
 */
export async function fetchPublishedScienceArticles(): Promise<ScienceArticle[]> {
  if (!supabase) return [];

  let query = supabase
    .from("science_articles")
    .select("*");

  if (!__DEV__) {
    query = query.eq("is_published", true);
  }

  const { data, error } = await query.order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching science articles:", error);
    return [];
  }

  return data.map(mapArticle);
}

/**
 * Extracts a brief summary from the first paragraph block of an article.
 * Used for UI previews to avoid database schema bloat.
 */
export function getArticleSummary(article: ScienceArticle): string {
  const firstParagraph = article.blocks.find(b => b.type === "paragraph");
  if (!firstParagraph) return "";

  const text = firstParagraph.text.replace(/\*\*|\*/g, '');
  return text.length > 120 ? text.substring(0, 117) + "..." : text;
}

/**
 * Selects an article deterministically based on the current date,
 * ensuring it remains stable throughout a given day and rotates the next day.
 */
export function getDailyScienceArticle(articles: ScienceArticle[], timestamp: number = Date.now()): ScienceArticle | null {
  if (!articles || articles.length === 0) return null;
  const dayNumber = Math.floor(timestamp / (1000 * 60 * 60 * 24));
  const index = Math.abs(dayNumber) % articles.length;
  return articles[index];
}
