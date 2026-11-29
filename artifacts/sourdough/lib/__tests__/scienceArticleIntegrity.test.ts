import { FALLBACK_ARTICLES } from "@/constants/scienceContents";
import { fetchScienceArticleBySlug } from "../scienceArticles";

const mockSingle = jest.fn();
jest.mock("../supabase", () => ({
  supabase: { from: () => ({ select: () => ({ eq: () => ({ single: mockSingle }) }) }) },
}));

const unicode = "hr⁻¹ α β − Tₐ T^2";

it("keeps canonical fallback prose, markdown, fractions, and Greek symbols intact", () => {
  const article = FALLBACK_ARTICLES.bulk_thermodynamics;
  expect(article.slug).toBe("bulk_thermodynamics");
  expect(article.blocks.some(block => block.type === "paragraph" && block.text.includes("hr⁻¹"))).toBe(true);
  expect(article.blocks.some(block => block.type === "paragraph" && block.text.includes("α"))).toBe(true);
  expect(article.blocks.some(block => block.type === "paragraph" && block.text.includes("**Sourdough Bread Lab**"))).toBe(true);
  expect(article.blocks.some(block => block.type === "paragraph" && block.italic)).toBe(true);
  expect(article.blocks.some(block => block.type === "equation" && block.text.includes("\\frac") && block.text.includes("_{"))).toBe(true);
});

it("preserves Unicode and block properties through remote article mapping", async () => {
  const blocks = [
    { type: "paragraph", text: `Heat ${unicode} and **bold** *italic*.`, italic: true },
    { type: "equation", text: "\\frac{T_{\\alpha}}{2} - \\beta" },
  ];
  mockSingle.mockResolvedValueOnce({ data: {
    slug: "unicode_science", title: "Greek α", is_published: true,
    blocks, further_study_topics: [unicode], created_at: "created", updated_at: "updated",
  }, error: null });
  const article = await fetchScienceArticleBySlug("unicode_science");
  expect(article.blocks).toEqual(blocks);
  expect(article.blocks[0].text).toContain(unicode);
  expect(article.title).toBe("Greek α");
  expect(article.furtherStudyTopics).toEqual([unicode]);
});

it("prefers the published remote article at the canonical slug", async () => {
  const blocks = [{ type: "paragraph", text: "Remote α and hr⁻¹" }];
  mockSingle.mockResolvedValueOnce({ data: {
    id: "635264e8-9cd0-43e4-9796-2216ff89fb10",
    slug: "bulk_thermodynamics",
    title: "The Physics of Bulk Fermentation: Thermal Mass & Rate Tracking",
    is_published: true,
    blocks,
    further_study_topics: ["Remote topic"],
  }, error: null });
  const article = await fetchScienceArticleBySlug("bulk_thermodynamics");
  expect(article.id).toBe("635264e8-9cd0-43e4-9796-2216ff89fb10");
  expect(article.blocks).toEqual(blocks);
  expect(article).not.toBe(FALLBACK_ARTICLES.bulk_thermodynamics);
});

it.each([
  { data: null, error: { message: "network unavailable" } },
  { data: null, error: null },
])("uses only the canonical local fallback when remote lookup fails or is missing", async response => {
  mockSingle.mockResolvedValueOnce(response);
  await expect(fetchScienceArticleBySlug("bulk_thermodynamics"))
    .resolves.toEqual(FALLBACK_ARTICLES.bulk_thermodynamics);
});

it("uses the canonical fallback when the remote request rejects", async () => {
  mockSingle.mockRejectedValueOnce(new Error("offline"));
  await expect(fetchScienceArticleBySlug("bulk_thermodynamics"))
    .resolves.toEqual(FALLBACK_ARTICLES.bulk_thermodynamics);
});

it("does not substitute the bulk fallback for an unrelated slug", async () => {
  mockSingle.mockResolvedValueOnce({ data: null, error: { message: "missing" } });
  await expect(fetchScienceArticleBySlug("unknown_article")).rejects.toThrow("unknown_article");
});
