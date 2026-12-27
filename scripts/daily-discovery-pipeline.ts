import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyzeContentPack } from '../src/features/settings/contentCms';
import { BUILT_IN_DISCOVERIES } from '../src/shared/data/discoveries';
import { ContentPackPayload, Discovery } from '../src/shared/types/domain';
import {
  triageCandidatesWithGemini,
  writeGroundedArticleWithGemini,
} from './pipelineGemini';
import {
  computeCanonicalSourceHash,
  countWords,
  fetchArxivCandidates,
  fetchNasaApodCandidates,
  fetchOpenAlexCandidates,
  fetchNihMedlineCandidates,
  MIN_ABSTRACT_WORDS,
} from './pipelineSources';
import { RawScienceCandidate } from './pipelineTypes';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FEED_FILE_PATH = path.resolve(__dirname, '../public/feeds/daily-discoveries.json');
const MAX_FEED_ARTICLES = 60;

function readExistingFeed(): ContentPackPayload {
  try {
    if (!fs.existsSync(FEED_FILE_PATH)) {
      return {
        packName: 'Curiosity Daily Science Discoveries',
        version: '1.0.0',
        discoveries: [],
      };
    }
    const raw = JSON.parse(fs.readFileSync(FEED_FILE_PATH, 'utf8')) as Partial<ContentPackPayload>;
    return {
      packName: raw.packName || 'Curiosity Daily Science Discoveries',
      version: raw.version || '1.0.0',
      discoveries: Array.isArray(raw.discoveries) ? raw.discoveries : [],
    };
  } catch (error) {
    console.error('[daily-pipeline:readExistingFeed] Failed to parse existing feed:', error);
    return {
      packName: 'Curiosity Daily Science Discoveries',
      version: '1.0.0',
      discoveries: [],
    };
  }
}

function collectKnownHashesAndIds(existingFeed: Discovery[]): {
  knownIds: Set<string>;
  knownHashes: Set<string>;
} {
  const knownIds = new Set<string>();
  const knownHashes = new Set<string>();

  const register = (item: Discovery) => {
    knownIds.add(item.id);
    if (item.canonicalSourceHash) {
      knownHashes.add(item.canonicalSourceHash);
    }
    for (const ref of item.sourceReferences) {
      if (ref.url) {
        knownHashes.add(computeCanonicalSourceHash(ref.url));
      }
    }
  };

  for (const builtIn of BUILT_IN_DISCOVERIES) register(builtIn);
  for (const existing of existingFeed) register(existing);

  return { knownIds, knownHashes };
}

function filterAndDeduplicateCandidates(
  rawCandidates: RawScienceCandidate[],
  knownHashes: Set<string>,
): RawScienceCandidate[] {
  const seenBatchHashes = new Set<string>();
  const accepted: RawScienceCandidate[] = [];

  for (const candidate of rawCandidates) {
    if (countWords(candidate.abstractText) < MIN_ABSTRACT_WORDS) {
      continue;
    }
    if (knownHashes.has(candidate.canonicalSourceHash) || seenBatchHashes.has(candidate.canonicalSourceHash)) {
      continue;
    }
    seenBatchHashes.add(candidate.canonicalSourceHash);
    accepted.push(candidate);
  }

  return accepted;
}

async function runPipeline(): Promise<void> {
  const todayKey = new Date().toISOString().slice(0, 10);
  console.log(`[daily-pipeline] Starting Curiosity Daily Science Discovery run for ${todayKey}`);

  const existingPack = readExistingFeed();
  const { knownIds, knownHashes } = collectKnownHashesAndIds(existingPack.discoveries);

  console.log('[daily-pipeline] Fetching NASA APOD, OpenAlex, and NIH/MedlinePlus...');
  const [nasa, openAlex, nih] = await Promise.all([
    fetchNasaApodCandidates(),
    fetchOpenAlexCandidates(),
    fetchNihMedlineCandidates(),
  ]);
  console.log(
    `[daily-pipeline] Sources fetched — NASA: ${nasa.length}, OpenAlex: ${openAlex.length}, NIH/MedlinePlus: ${nih.length}. Fetching arXiv...`,
  );
  // arXiv runs sequentially with strict 3-second pauses between category queries
  const arxiv = await fetchArxivCandidates();
  console.log(`[daily-pipeline] arXiv fetched: ${arxiv.length} candidates.`);

  const allRaw = [...nasa, ...openAlex, ...nih, ...arxiv];
  const candidates = filterAndDeduplicateCandidates(allRaw, knownHashes);
  console.log(
    `[daily-pipeline] Harvested ${allRaw.length} raw items -> ${candidates.length} deduplicated quality candidates`,
  );

  if (candidates.length === 0) {
    console.log('[daily-pipeline] No fresh candidates available today. Leaving feed untouched.');
    return;
  }

  const winners = await triageCandidatesWithGemini(candidates, 3);
  console.log(`[daily-pipeline] Stage 1 triage selected ${winners.length} winner(s).`);

  if (winners.length === 0) {
    console.log('[daily-pipeline] No winners returned from triage. Exiting cleanly.');
    return;
  }

  const generatedArticles: Discovery[] = [];
  for (const winner of winners) {
    const candidate = candidates[winner.candidateIndex];
    try {
      const draft = await writeGroundedArticleWithGemini(
        candidate,
        winner.discipline,
        winner.angleNote,
        todayKey,
      );

      if (draft.quizQuestions.length !== 5) {
        console.warn(
          `[daily-pipeline] Skipping "${draft.title}" because generated quiz had ${draft.quizQuestions.length} questions (expected 5).`,
        );
        continue;
      }

      if (knownIds.has(draft.id)) {
        draft.id = `${draft.id.slice(0, 52)}-${Date.now().toString(36).slice(-5)}`;
      }

      // Validate through Curiosity's ACTUAL CMS Content Pack validator before accepting
      const validation = analyzeContentPack(
        {
          packName: existingPack.packName,
          version: todayKey,
          discoveries: [draft],
        },
        BUILT_IN_DISCOVERIES,
        existingPack.discoveries,
      );

      if (!validation.canCommit || validation.newDiscoveries.length !== 1) {
        console.warn(
          `[daily-pipeline] CMS validator rejected "${draft.id}":`,
          validation.errors.map((e) => `${e.field}: ${e.message}`).join('; '),
        );
        continue;
      }

      const verified = validation.newDiscoveries[0];
      generatedArticles.push(verified);
      knownIds.add(verified.id);
    } catch (error) {
      console.error(`[daily-pipeline] Stage 2 failed for "${candidate.title}":`, error);
    }
  }

  if (generatedArticles.length === 0) {
    console.log('[daily-pipeline] No generated articles passed CMS validation. Feed unchanged.');
    return;
  }

  const combined = [...generatedArticles, ...existingPack.discoveries].slice(0, MAX_FEED_ARTICLES);
  const nextPack: ContentPackPayload = {
    packName: 'Curiosity Daily Science Discoveries',
    version: todayKey,
    discoveries: combined,
  };

  fs.mkdirSync(path.dirname(FEED_FILE_PATH), { recursive: true });
  fs.writeFileSync(FEED_FILE_PATH, `${JSON.stringify(nextPack, null, 2)}\n`, 'utf8');
  console.log(
    `[daily-pipeline] Wrote ${generatedArticles.length} new verified discovery(s) to public/feeds/daily-discoveries.json (total cached: ${combined.length}).`,
  );
}

runPipeline().catch((error) => {
  console.error('[daily-pipeline] Fatal error:', error);
  process.exitCode = 1;
});
