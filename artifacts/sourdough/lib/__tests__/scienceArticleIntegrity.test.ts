import { FALLBACK_ARTICLES } from "@/constants/scienceContents";
import { fetchScienceArticleBySlug } from "../scienceArticles";

const mockSingle = jest.fn();
jest.mock("../supabase", () => ({
  supabase: { from: () => ({ select: () => ({ eq: () => ({ single: mockSingle }) }) }) },
}));

const unicode = "hr⁻¹ α β − Tₐ T^2";

it("keeps canonical fallback prose, markdown, fractions, and Greek symbols intact", () => {
  const article = FALLBACK_ARTICLES.bulk_engine_physics;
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
