import { isValidImageUrl } from '../../shared/components/imageValidator';
import { getLocalDateKey } from '../../shared/data/discoveries';
import {
  CategoryId,
  ContentPackPayload,
  Discovery,
  QuizQuestion,
  SourceReference,
} from '../../shared/types/domain';

export interface ContentValidationIssue {
  discoveryIndex: number;
  discoveryId?: string;
  field: string;
  message: string;
  severity: 'error' | 'warning';
}

export interface ContentImportPreview {
  packName: string;
  version: string;
  totalSubmitted: number;
  newDiscoveries: Discovery[];
  updatedDiscoveries: Discovery[];
  skippedBuiltInIds: string[];
  errors: ContentValidationIssue[];
  warnings: ContentValidationIssue[];
  canCommit: boolean;
}

const VALID_CATEGORIES = new Set<CategoryId>([
  'human-body',
  'space-astronomy',
  'animals-wildlife',
  'nature-earth',
  'physics-chemistry',
  'tech-inventions',
  'psychology-brain',
  'history-science',
]);

function isValidHttpUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function analyzeContentPack(
  raw: unknown,
  builtInDiscoveries: Discovery[],
  existingImported: Discovery[],
): ContentImportPreview {
  const emptyPreview = (message: string): ContentImportPreview => ({
    packName: 'Unknown Pack',
    version: '0.0.0',
    totalSubmitted: 0,
    newDiscoveries: [],
    updatedDiscoveries: [],
    skippedBuiltInIds: [],
    errors: [{ discoveryIndex: -1, field: 'root', message, severity: 'error' }],
    warnings: [],
    canCommit: false,
  });

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return emptyPreview('JSON root must be an object with packName, version, and a discoveries array.');
  }

  const payload = raw as Partial<ContentPackPayload>;
  const packName = typeof payload.packName === 'string' && payload.packName.trim() ? payload.packName.trim() : 'Untitled Content Pack';
  const version = typeof payload.version === 'string' && payload.version.trim() ? payload.version.trim() : '1.0.0';

  if (!Array.isArray(payload.discoveries) || payload.discoveries.length === 0) {
    return emptyPreview('Content pack must contain a non-empty "discoveries" array.');
  }

  const builtInIds = new Set(builtInDiscoveries.map((d) => d.id));
  const importedIds = new Set(existingImported.map((d) => d.id));
  const seenPackIds = new Set<string>();

  const errors: ContentValidationIssue[] = [];
  const warnings: ContentValidationIssue[] = [];
  const newDiscoveries: Discovery[] = [];
  const updatedDiscoveries: Discovery[] = [];
  const skippedBuiltInIds: string[] = [];

  const incomingIds = new Set(
    payload.discoveries
      .map((item) => (item && typeof item.id === 'string' ? item.id.trim() : ''))
      .filter(Boolean),
  );

  for (let i = 0; i < payload.discoveries.length; i++) {
    const item = payload.discoveries[i] as Partial<Discovery> | null | undefined;
    const itemErrorsBefore = errors.length;

    if (!item || typeof item !== 'object') {
      errors.push({
        discoveryIndex: i,
        field: 'discovery',
        message: `Entry #${i + 1} must be a valid JSON object.`,
        severity: 'error',
      });
      continue;
    }

    const id = typeof item.id === 'string' ? item.id.trim() : '';
    if (!id || !/^[a-z0-9][a-z0-9-_]{1,60}$/i.test(id)) {
      errors.push({
        discoveryIndex: i,
        discoveryId: id || undefined,
        field: 'id',
        message: 'ID is required and must be 2–61 letters, digits, hyphens, or underscores.',
        severity: 'error',
      });
    } else if (seenPackIds.has(id)) {
      errors.push({
        discoveryIndex: i,
        discoveryId: id,
        field: 'id',
        message: `Duplicate discovery ID "${id}" inside this pack.`,
        severity: 'error',
      });
    } else {
      seenPackIds.add(id);
    }

    if (id && builtInIds.has(id)) {
      skippedBuiltInIds.push(id);
      errors.push({
        discoveryIndex: i,
        discoveryId: id,
        field: 'id',
        message: `ID "${id}" belongs to a built-in verified discovery and cannot be overwritten. Use a unique custom prefix (e.g., "pack-...").`,
        severity: 'error',
      });
    }

    const title = typeof item.title === 'string' ? item.title.trim() : '';
    if (title.length < 6) {
      errors.push({
        discoveryIndex: i,
        discoveryId: id || undefined,
        field: 'title',
        message: 'Title must be at least 6 characters.',
        severity: 'error',
      });
    }

    if (typeof item.categoryId !== 'string' || !VALID_CATEGORIES.has(item.categoryId as CategoryId)) {
      errors.push({
        discoveryIndex: i,
        discoveryId: id || undefined,
        field: 'categoryId',
        message: `Invalid categoryId "${String(item.categoryId ?? '')}". Must be one of the 8 Curiosity science categories.`,
        severity: 'error',
      });
    }

    const hook = typeof item.hook === 'string' ? item.hook.trim() : '';
    if (hook.length < 15) {
      errors.push({
        discoveryIndex: i,
        discoveryId: id || undefined,
        field: 'hook',
        message: 'Hook summary must be at least 15 characters.',
        severity: 'error',
      });
    }

    const bodyParagraphs = Array.isArray(item.body)
      ? item.body.map((p) => (typeof p === 'string' ? p.trim() : '')).filter(Boolean)
      : [];
    if (bodyParagraphs.length === 0 || bodyParagraphs.join(' ').length < 40) {
      errors.push({
        discoveryIndex: i,
        discoveryId: id || undefined,
        field: 'body',
        message: 'Body must be an array of readable paragraphs (at least 40 characters total).',
        severity: 'error',
      });
    }

    const validatedSources: SourceReference[] = [];
    if (!Array.isArray(item.sourceReferences) || item.sourceReferences.length === 0) {
      errors.push({
        discoveryIndex: i,
        discoveryId: id || undefined,
        field: 'sourceReferences',
        message: 'At least one verified source reference with title, publisher, and URL is required.',
        severity: 'error',
      });
    } else {
      item.sourceReferences.forEach((ref, refIndex) => {
        if (!ref || typeof ref !== 'object' || !ref.title?.trim() || !ref.publisher?.trim() || !isValidHttpUrl(ref.url)) {
          errors.push({
            discoveryIndex: i,
            discoveryId: id || undefined,
            field: `sourceReferences[${refIndex}]`,
            message: `Source reference #${refIndex + 1} must include title, publisher, and a valid https:// URL.`,
            severity: 'error',
          });
        } else {
          validatedSources.push({
            title: ref.title.trim(),
            publisher: ref.publisher.trim(),
            url: ref.url.trim(),
            year: typeof ref.year === 'string' ? ref.year.trim() : undefined,
          });
        }
      });
    }

    let safeImageUrl: string | undefined;
    if (item.imageUrl !== undefined && item.imageUrl !== '') {
      if (isValidImageUrl(item.imageUrl)) {
        safeImageUrl = item.imageUrl.trim();
      } else {
        warnings.push({
          discoveryIndex: i,
          discoveryId: id || undefined,
          field: 'imageUrl',
          message: 'Unsupported imageUrl format ignored; article will use Curiosity’s vector editorial illustration.',
          severity: 'warning',
        });
      }
    }

    const validatedQuestions: QuizQuestion[] = [];
    if (Array.isArray(item.quizQuestions) && item.quizQuestions.length > 0) {
      item.quizQuestions.forEach((q, qIdx) => {
        const opts = Array.isArray(q?.options)
          ? q.options.map((o) => (typeof o === 'string' ? o.trim() : '')).filter(Boolean)
          : [];
        const validIndex =
          typeof q?.correctAnswerIndex === 'number' &&
          Number.isInteger(q.correctAnswerIndex) &&
          q.correctAnswerIndex >= 0 &&
          q.correctAnswerIndex <= 3;

        if (!q || typeof q.question !== 'string' || !q.question.trim() || opts.length !== 4 || !validIndex || typeof q.explanation !== 'string' || !q.explanation.trim()) {
          errors.push({
            discoveryIndex: i,
            discoveryId: id || undefined,
            field: `quizQuestions[${qIdx}]`,
            message: `Quiz question #${qIdx + 1} needs question text, 4 non-empty options, integer correctAnswerIndex (0–3), and an explanation.`,
            severity: 'error',
          });
        } else {
          validatedQuestions.push({
            id: typeof q.id === 'string' && q.id.trim() ? q.id.trim() : `${id}-q${qIdx + 1}`,
            discoveryId: id,
            question: q.question.trim(),
            options: [opts[0], opts[1], opts[2], opts[3]],
            correctAnswerIndex: q.correctAnswerIndex as 0 | 1 | 2 | 3,
            explanation: q.explanation.trim(),
          });
        }
      });
    } else {
      warnings.push({
        discoveryIndex: i,
        discoveryId: id || undefined,
        field: 'quizQuestions',
        message: 'No quiz questions provided; readers can still study the article, but adding 3–5 questions enables Article Quizzes.',
        severity: 'warning',
      });
    }

    const relatedIds = Array.isArray(item.relatedDiscoveryIds)
      ? item.relatedDiscoveryIds.map((r) => String(r).trim()).filter(Boolean)
      : [];
    const unknownRelated = relatedIds.filter(
      (rid) => !builtInIds.has(rid) && !importedIds.has(rid) && !incomingIds.has(rid),
    );
    if (unknownRelated.length > 0) {
      warnings.push({
        discoveryIndex: i,
        discoveryId: id || undefined,
        field: 'relatedDiscoveryIds',
        message: `Unknown related IDs ignored: ${unknownRelated.join(', ')}.`,
        severity: 'warning',
      });
    }

    if (errors.length > itemErrorsBefore) {
      continue;
    }

    const validOrigin =
      item.origin === 'builtin' || item.origin === 'manual-pack' || item.origin === 'daily-feed'
        ? item.origin
        : undefined;
    const validSourceType =
      item.sourceType === 'peer-reviewed' ||
      item.sourceType === 'preprint' ||
      item.sourceType === 'agency' ||
      item.sourceType === 'editorial'
        ? item.sourceType
        : undefined;
    const validDiscoveredDate =
      typeof item.discoveredDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.discoveredDate.trim())
        ? item.discoveredDate.trim()
        : undefined;
    const validCanonicalHash =
      typeof item.canonicalSourceHash === 'string' && item.canonicalSourceHash.trim()
        ? item.canonicalSourceHash.trim()
        : undefined;

    const normalized: Discovery = {
      id,
      title,
      categoryId: item.categoryId as CategoryId,
      hook,
      body: bodyParagraphs,
      additionalDetails: Array.isArray(item.additionalDetails)
        ? item.additionalDetails
            .filter((d) => d && typeof d.heading === 'string' && typeof d.detail === 'string')
            .map((d) => ({ heading: d.heading.trim(), detail: d.detail.trim() }))
        : [],
      didYouKnow: typeof item.didYouKnow === 'string' ? item.didYouKnow.trim() : '',
      imageUrl: safeImageUrl,
      diagramKind: item.diagramKind,
      imageCaption: typeof item.imageCaption === 'string' && item.imageCaption.trim() ? item.imageCaption.trim() : title,
      imageAttribution:
        typeof item.imageAttribution === 'string' && item.imageAttribution.trim()
          ? item.imageAttribution.trim()
          : `${packName} (${version})`,
      imageLicense:
        typeof item.imageLicense === 'string' && item.imageLicense.trim() ? item.imageLicense.trim() : 'Custom Pack',
      readingTimeMinutes:
        typeof item.readingTimeMinutes === 'number' && item.readingTimeMinutes >= 1
          ? Math.round(item.readingTimeMinutes)
          : Math.max(2, Math.round(bodyParagraphs.join(' ').split(/\s+/).length / 180)),
      difficulty:
        item.difficulty === 'Beginner' || item.difficulty === 'Intermediate' || item.difficulty === 'Advanced'
          ? item.difficulty
          : 'Beginner',
      tags: Array.isArray(item.tags) ? item.tags.map((t) => String(t).trim()).filter(Boolean) : [],
      sourceReferences: validatedSources,
      relatedDiscoveryIds: relatedIds.filter((rid) => !unknownRelated.includes(rid)),
      popularityScore: typeof item.popularityScore === 'number' ? Math.max(1, Math.min(100, item.popularityScore)) : 80,
      createdAt: typeof item.createdAt === 'string' && item.createdAt.trim() ? item.createdAt.trim() : getLocalDateKey(),
      quizQuestions: validatedQuestions,
      ...(validOrigin ? { origin: validOrigin } : {}),
      ...(validDiscoveredDate ? { discoveredDate: validDiscoveredDate } : {}),
      ...(validSourceType ? { sourceType: validSourceType } : {}),
      ...(validCanonicalHash ? { canonicalSourceHash: validCanonicalHash } : {}),
    };

    if (importedIds.has(id)) {
      updatedDiscoveries.push(normalized);
      warnings.push({
        discoveryIndex: i,
        discoveryId: id,
        field: 'id',
        message: `Will safely update existing imported article "${id}" while keeping bookmarks and reading progress intact.`,
        severity: 'warning',
      });
    } else {
      newDiscoveries.push(normalized);
    }
  }

  return {
    packName,
    version,
    totalSubmitted: payload.discoveries.length,
    newDiscoveries,
    updatedDiscoveries,
    skippedBuiltInIds,
    errors,
    warnings,
    canCommit: errors.length === 0 && (newDiscoveries.length > 0 || updatedDiscoveries.length > 0),
  };
}

export const CONTENT_SCHEMA_FIELDS: { field: string; required: boolean; spec: string }[] = [
  { field: 'packName / version', required: false, spec: 'Pack label and semantic version string (e.g. "1.0.0")' },
  { field: 'id', required: true, spec: 'Unique slug (2–61 chars, e.g. "pack-astro-01"); cannot reuse built-in IDs' },
  { field: 'title', required: true, spec: 'Editorial headline (at least 6 characters)' },
  { field: 'categoryId', required: true, spec: 'human-body | space-astronomy | animals-wildlife | nature-earth | physics-chemistry | tech-inventions | psychology-brain | history-science' },
  { field: 'hook', required: true, spec: '1–2 sentence lead summary (at least 15 characters)' },
  { field: 'body', required: true, spec: 'Array of plain-text paragraphs (recommended 150–300 words)' },
  { field: 'sourceReferences', required: true, spec: 'Array of { title, publisher, url } with valid https:// institutional links' },
  { field: 'quizQuestions', required: false, spec: 'Array of { id, discoveryId, question, options[4], correctAnswerIndex (0–3), explanation }' },
  { field: 'imageUrl / imageCaption', required: false, spec: 'Optional validated https:// or local image URL; falls back cleanly to editorial SVG diagrams' },
];

export const SAMPLE_TEMPLATE_PACK_JSON = JSON.stringify(
  {
    packName: 'Curiosity Starter Content Pack Template',
    version: '2.0.0',
    discoveries: [
      {
        id: 'pack-astro-01',
        title: 'How Rogue Planets Drift Between Stars Without a Sun',
        categoryId: 'space-astronomy',
        hook: 'Astronomers using infrared telescopes have detected planetary-mass worlds wandering interstellar space without orbiting any star.',
        body: [
          'Most planets remain gravitationally bound to the star around which they formed. Yet turbulent gravitational encounters inside young planetary systems—or direct collapse inside dense interstellar gas clouds—can send planetary-mass objects drifting freely through the Milky Way.',
          'Because rogue planets emit no visible reflected starlight, astronomers detect them either while they are still warm and glowing faintly in infrared light, or through gravitational microlensing when their gravity briefly magnifies the light of a distant background star.',
        ],
        additionalDetails: [
          {
            heading: 'Upcoming Space Surveys',
            detail: 'NASA’s Nancy Grace Roman Space Telescope is designed to conduct deep microlensing surveys expected to uncover hundreds of free-floating planets.',
          },
        ],
        didYouKnow: 'Estimates suggest there could be billions of free-floating planetary-mass objects across the Milky Way galaxy.',
        imageCaption: 'Orbital ejection trajectory of a free-floating planetary-mass world.',
        imageAttribution: 'Curiosity Content Pack Template',
        imageLicense: 'CC BY 4.0',
        readingTimeMinutes: 3,
        difficulty: 'Intermediate',
        tags: ['exoplanets', 'astronomy', 'microlensing'],
        sourceReferences: [
          {
            title: 'Rogue Worlds and Microlensing Surveys',
            publisher: 'NASA Nancy Grace Roman Space Telescope',
            url: 'https://roman.gsfc.nasa.gov/',
          },
        ],
        relatedDiscoveryIds: ['sa-01', 'sa-05'],
        popularityScore: 84,
        createdAt: '2026-04-01',
        quizQuestions: [
          {
            id: 'pack-astro-01-q1',
            discoveryId: 'pack-astro-01',
            question: 'Which astronomical effect allows telescopes to spot dark rogue planets passing in front of background stars?',
            options: ['Gravitational microlensing', 'Sonic boom', 'Solar wind', 'Magnetism'],
            correctAnswerIndex: 0,
            explanation: 'A rogue planet’s gravity bends and briefly brightens the light from a distant aligned star.',
          },
        ],
      },
    ],
  },
  null,
  2,
);

export const EXAMPLE_MULTI_PACK_JSON = JSON.stringify(
  {
    packName: 'Curiosity Example Pack: Extreme Materials & Deep Ocean',
    version: '1.0.0',
    discoveries: [
      {
        id: 'pack-phys-aerogel',
        title: 'Aerogel: The Solid Smoke Made of 99 Percent Air',
        categoryId: 'physics-chemistry',
        hook: 'By removing liquid from a gel without collapsing its microscopic silica web, chemists created the lightest solid thermal insulator on Earth.',
        body: [
          'Silica aerogel looks like a ghostly cube of frozen blue smoke, yet it can support thousands of times its own weight and shield a flower from a blowtorch flame. Invented by Samuel Kistler in 1931, aerogel is formed by supercritical drying—heating and pressurizing a wet silica gel past its liquid-gas boundary so fluid escapes without surface tension pulling the delicate nanopores flat.',
          'What remains is a wispy glass-like sponge whose pores measure tens of nanometers across—too small for air molecules to circulate freely and carry heat by convection. NASA used translucent aerogel tiles aboard the Stardust spacecraft to gently catch hypervelocity comet dust particles without vaporizing them.',
        ],
        additionalDetails: [
          {
            heading: 'Rayleigh Blue Tint',
            detail: 'Like Earth’s daytime sky, aerogel’s nanometer-scale silica struts scatter short-wavelength blue light preferentially, giving clear blocks their signature hazy blue glow.',
          },
        ],
        didYouKnow: 'Some laboratory graphene aerogels are less dense than air itself—weighing just a fraction of a milligram per cubic centimeter.',
        imageCaption: 'Nanoporous silica aerogel scaffold suppressing gaseous thermal conduction.',
        imageAttribution: 'Curiosity Example Content Pack',
        imageLicense: 'CC BY 4.0',
        readingTimeMinutes: 3,
        difficulty: 'Intermediate',
        tags: ['aerogel', 'materials', 'insulation', 'nasa'],
        sourceReferences: [
          {
            title: 'Aerogels: Thinner, Lighter, Stronger',
            publisher: 'NASA Jet Propulsion Laboratory (JPL)',
            url: 'https://www.jpl.nasa.gov/missions/stardust',
          },
        ],
        relatedDiscoveryIds: ['pc-03', 'pc-04'],
        popularityScore: 86,
        createdAt: '2026-04-02',
        quizQuestions: [
          {
            id: 'pack-phys-aerogel-q1',
            discoveryId: 'pack-phys-aerogel',
            question: 'What drying method removes liquid from wet gel without collapsing its nanopores into ordinary glass?',
            options: ['Supercritical drying', 'Boiling in open air', 'Freezing with table salt', 'Centrifuging'],
            correctAnswerIndex: 0,
            explanation: 'Supercritical drying avoids liquid surface tension, leaving the delicate nanoscale silica skeleton intact.',
          },
        ],
      },
      {
        id: 'pack-earth-mariana',
        title: 'Mariana Trench Pressure: How Life Thrives 11 Kilometers Down',
        categoryId: 'nature-earth',
        hook: 'At the bottom of Challenger Deep, water pressure exceeds 1,000 atmospheres—yet amphipods and snailfish survive using special pressure-stabilizing molecules.',
        body: [
          'The Mariana Trench in the western Pacific plunges nearly 11,000 meters below sea level where the Pacific tectonic plate subducts beneath the Mariana plate. At that depth, the weight of the overlying ocean exerts roughly 1,086 bars of hydrostatic pressure—equivalent to balancing dozens of commercial jets on a dinner plate.',
          'Ordinary proteins and cell membranes crumple and stop functioning under such compression. Deep-sea organisms such as hadal snailfish pack their cells with high levels of an organic osmolyte called trimethylamine N-oxide (TMAO), which stabilizes water shells around proteins so enzymes keep folding and firing cleanly even at crushing abyssal pressures.',
        ],
        additionalDetails: [
          {
            heading: 'Piezo-Adapted Membranes',
            detail: 'Hadal animals enrich their cell membranes with unsaturated fatty acids whose kinked tails prevent membranes from freezing into stiff waxy sheets under high pressure.',
          },
        ],
        didYouKnow: 'Scientists discovered that deep-sea fish appear to hit a physiological depth ceiling near 8,200 to 8,400 meters, where TMAO concentrations would otherwise make cells draw in too much seawater.',
        imageCaption: 'Subduction bathymetry of Challenger Deep and biochemical TMAO protein stabilization.',
        imageAttribution: 'Curiosity Example Content Pack',
        imageLicense: 'CC BY 4.0',
        readingTimeMinutes: 3,
        difficulty: 'Intermediate',
        tags: ['mariana-trench', 'deep-sea', 'extremophiles', 'oceanography'],
        sourceReferences: [
          {
            title: 'How Deep Is the Ocean? Exploring the Mariana Trench',
            publisher: 'NOAA Ocean Exploration',
            url: 'https://oceanexplorer.noaa.gov/facts/mariana-trench.html',
          },
        ],
        relatedDiscoveryIds: ['ne-01', 'ne-03'],
        popularityScore: 88,
        createdAt: '2026-04-02',
        quizQuestions: [
          {
            id: 'pack-earth-mariana-q1',
            discoveryId: 'pack-earth-mariana',
            question: 'Which cellular molecule helps deep-sea snailfish keep their proteins functioning under extreme abyssal pressure?',
            options: ['Trimethylamine N-oxide (TMAO)', 'Chlorophyll-a', 'Hemocyanin', 'Starch'],
            correctAnswerIndex: 0,
            explanation: 'TMAO acts as a piezolyte that protects protein structure against crushing deep-sea hydrostatic pressure.',
          },
        ],
      },
    ],
  },
  null,
  2,
);
