import crypto from 'node:crypto';
import { CategoryId } from '../src/shared/types/domain';
import { RawScienceCandidate } from './pipelineTypes';

const USER_AGENT = 'CuriosityScienceApp/3.0 (+https://github.com/curiosity-science)';
const ARXIV_CATEGORIES = ['astro-ph', 'q-bio', 'physics.pop-ph', 'cs.AI'] as const;
export const ARXIV_DELAY_MS = 3000;
export const MIN_ABSTRACT_WORDS = 50;
const FETCH_TIMEOUT_MS = 15_000;

export function normalizeCanonicalUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  try {
    const parsed = new URL(trimmed);
    parsed.hash = '';
    const pathname = parsed.pathname.replace(/\/+$/, '') || '/';
    return `${parsed.protocol}//${parsed.host.toLowerCase()}${pathname}${parsed.search}`;
  } catch {
    return trimmed.toLowerCase();
  }
}

export function computeCanonicalSourceHash(canonicalUrlOrDoi: string): string {
  const normalized = normalizeCanonicalUrl(canonicalUrlOrDoi);
  return crypto.createHash('sha256').update(normalized).digest('hex').slice(0, 24);
}

export function stripHtml(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

export function reconstructOpenAlexAbstract(
  invertedIndex?: Record<string, number[]> | null,
): string {
  if (!invertedIndex || typeof invertedIndex !== 'object') return '';
  const words: string[] = [];
  for (const [word, positions] of Object.entries(invertedIndex)) {
    if (!Array.isArray(positions)) continue;
    for (const pos of positions) {
      if (typeof pos === 'number' && pos >= 0) {
        words[pos] = word;
      }
    }
  }
  return words.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractXmlTag(block: string, tag: string): string {
  const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const match = block.match(regex);
  return match ? stripHtml(match[1]) : '';
}

export async function fetchNasaApodCandidates(): Promise<RawScienceCandidate[]> {
  try {
    const res = await fetch(
      'https://science.nasa.gov/wp-json/wp/v2/apod-basic?per_page=5',
      {
        headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      },
    );
    if (!res.ok) return [];
    const data = (await res.json()) as Array<Record<string, unknown>>;
    if (!Array.isArray(data)) return [];

    const results: RawScienceCandidate[] = [];
    for (const item of data) {
      const titleObj = item.title as { rendered?: string } | string | undefined;
      const title = stripHtml(typeof titleObj === 'string' ? titleObj : titleObj?.rendered ?? '');
      const contentObj = item.content as { rendered?: string } | undefined;
      const excerptObj = item.excerpt as { rendered?: string } | undefined;
      const explanation = stripHtml(
        String(item.explanation ?? contentObj?.rendered ?? excerptObj?.rendered ?? ''),
      );
      const link = typeof item.link === 'string' ? item.link : 'https://apod.nasa.gov/apod/astropix.html';
      const dateStr = typeof item.date === 'string' ? item.date.slice(0, 10) : new Date().toISOString().slice(0, 10);
      if (!title || countWords(explanation) < MIN_ABSTRACT_WORDS) continue;

      results.push({
        sourceKey: 'nasa-apod',
        sourceType: 'agency',
        title,
        abstractText: explanation,
        canonicalUrl: link,
        canonicalSourceHash: computeCanonicalSourceHash(link),
        publisher: 'NASA Astronomy Picture of the Day',
        publishedDate: dateStr,
        suggestedCategoryId: 'space-astronomy',
      });
    }
    return results;
  } catch (error) {
    console.warn('[pipeline:fetchNasaApodCandidates] Source skipped:', error);
    return [];
  }
}

export async function fetchOpenAlexCandidates(): Promise<RawScienceCandidate[]> {
  const since = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const url = `https://api.openalex.org/works?filter=from_publication_date:${since},has_abstract:true,is_oa:true,type:article&sort=cited_by_count:desc&per-page=12`;
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { results?: Array<Record<string, unknown>> };
    const works = Array.isArray(data.results) ? data.results : [];

    const results: RawScienceCandidate[] = [];
    for (const work of works) {
      const title = stripHtml(String(work.title ?? ''));
      const abstractText = reconstructOpenAlexAbstract(
        work.abstract_inverted_index as Record<string, number[]> | undefined,
      );
      const doi = typeof work.doi === 'string' && work.doi.startsWith('http') ? work.doi : '';
      const canonicalUrl = doi || (typeof work.id === 'string' ? work.id : '');
      const primaryLoc = work.primary_location as { source?: { display_name?: string } } | undefined;
      const publisher = primaryLoc?.source?.display_name || 'OpenAlex Open-Access Journal';
      const publishedDate =
        typeof work.publication_date === 'string'
          ? work.publication_date.slice(0, 10)
          : new Date().toISOString().slice(0, 10);

      if (!title || !canonicalUrl || countWords(abstractText) < MIN_ABSTRACT_WORDS) continue;
      results.push({
        sourceKey: 'openalex',
        sourceType: 'peer-reviewed',
        title,
        abstractText,
        canonicalUrl,
        canonicalSourceHash: computeCanonicalSourceHash(canonicalUrl),
        publisher,
        publishedDate,
      });
    }
    return results;
  } catch (error) {
    console.warn('[pipeline:fetchOpenAlexCandidates] Source skipped:', error);
    return [];
  }
}

export async function fetchArxivCandidates(): Promise<RawScienceCandidate[]> {
  const results: RawScienceCandidate[] = [];
  const categoryHints: Record<(typeof ARXIV_CATEGORIES)[number], CategoryId> = {
    'astro-ph': 'space-astronomy',
    'q-bio': 'human-body',
    'physics.pop-ph': 'physics-chemistry',
    'cs.AI': 'tech-inventions',
  };

  for (let idx = 0; idx < ARXIV_CATEGORIES.length; idx++) {
    const cat = ARXIV_CATEGORIES[idx];
    if (idx > 0) {
      await delay(ARXIV_DELAY_MS);
    }
    const url = `https://export.arxiv.org/api/query?search_query=cat:${encodeURIComponent(cat)}&sortBy=submittedDate&sortOrder=descending&max_results=4`;
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if (!res.ok) continue;
      const xml = await res.text();
      const entries = xml.match(/<entry>[\s\S]*?<\/entry>/gi) ?? [];

      for (const entry of entries) {
        const title = extractXmlTag(entry, 'title');
        const summary = extractXmlTag(entry, 'summary');
        const idUrl = extractXmlTag(entry, 'id').replace(/^http:\/\//i, 'https://');
        const published = extractXmlTag(entry, 'published').slice(0, 10);
        if (!title || !idUrl || countWords(summary) < MIN_ABSTRACT_WORDS) continue;

        results.push({
          sourceKey: 'arxiv',
          sourceType: 'preprint',
          title,
          abstractText: summary,
          canonicalUrl: idUrl,
          canonicalSourceHash: computeCanonicalSourceHash(idUrl),
          publisher: `arXiv (${cat})`,
          publishedDate: published || new Date().toISOString().slice(0, 10),
          suggestedCategoryId: categoryHints[cat],
        });
      }
    } catch (error) {
      console.warn(`[pipeline:fetchArxivCandidates] arXiv category ${cat} skipped:`, error);
    }
  }
  return results;
}

export async function fetchNihMedlineCandidates(): Promise<RawScienceCandidate[]> {
  const feedUrls = [
    'https://www.nih.gov/news-events/news-releases/feed',
    'https://medlineplus.gov/feeds/whatsnew.xml',
  ];
  const results: RawScienceCandidate[] = [];

  for (const feedUrl of feedUrls) {
    try {
      const res = await fetch(feedUrl, {
        headers: { 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if (!res.ok) continue;
      const xml = await res.text();
      const items = xml.match(/<item>[\s\S]*?<\/item>/gi) ?? [];
      for (const item of items.slice(0, 5)) {
        const title = extractXmlTag(item, 'title');
        const description = extractXmlTag(item, 'description');
        const link = extractXmlTag(item, 'link');
        const pubDateRaw = extractXmlTag(item, 'pubDate');
        const parsedDate = pubDateRaw ? new Date(pubDateRaw) : new Date();
        const publishedDate = Number.isNaN(parsedDate.getTime())
          ? new Date().toISOString().slice(0, 10)
          : parsedDate.toISOString().slice(0, 10);

        if (!title || !link || countWords(description) < MIN_ABSTRACT_WORDS) continue;
        results.push({
          sourceKey: 'nih-medlineplus',
          sourceType: 'agency',
          title,
          abstractText: description,
          canonicalUrl: link,
          canonicalSourceHash: computeCanonicalSourceHash(link),
          publisher: feedUrl.includes('medlineplus') ? 'MedlinePlus (NLM / NIH)' : 'National Institutes of Health (NIH)',
          publishedDate,
          suggestedCategoryId: 'human-body',
        });
      }
    } catch (error) {
      console.warn(`[pipeline:fetchNihMedlineCandidates] Feed ${feedUrl} skipped:`, error);
    }
  }
  return results;
}
