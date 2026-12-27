import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark as BookmarkIcon,
  CheckCircle2,
  ExternalLink,
  FolderPlus,
  HelpCircle,
  Share2,
} from 'lucide-react';
import { getCategoryById } from '../../../shared/data/categories';
import { DiscoveryArtwork } from '../../../shared/components/DiscoveryArtwork';
import {
  Collection,
  Discovery,
  PersistedUserState,
  TextSize,
} from '../../../shared/types/domain';
import { PreprintBadge } from '../../dailyFeed';
import { getRelatedDiscoveries } from '../../explore';

interface ArticleScreenProps {
  discovery: Discovery;
  allDiscoveries: Discovery[];
  userState: PersistedUserState;
  onBack: () => void;
  onOpenArticle: (discoveryId: string) => void;
  onToggleBookmark: (discoveryId: string) => void;
  onAssignCollection: (discoveryId: string, collectionId: string) => void;
  onMarkCompleted: (discoveryId: string) => { xpAwarded: number };
  onUpdateScrollProgress: (discoveryId: string, percent: number) => void;
  onChangeTextSize: (size: TextSize) => void;
  onStartArticleQuiz: (discovery: Discovery) => void;
}

const TEXT_SIZE_STYLES: Record<TextSize, { size: string; lh: string; label: string }> = {
  small: { size: '0.96rem', lh: '1.72', label: 'Small' },
  medium: { size: '1.08rem', lh: '1.8', label: 'Medium' },
  large: { size: '1.22rem', lh: '1.86', label: 'Large' },
};

export const ArticleScreen: React.FC<ArticleScreenProps> = ({
  discovery,
  allDiscoveries,
  userState,
  onBack,
  onOpenArticle,
  onToggleBookmark,
  onAssignCollection,
  onMarkCompleted,
  onUpdateScrollProgress,
  onChangeTextSize,
  onStartArticleQuiz,
}) => {
  const [scrollPercent, setScrollPercent] = useState(
    userState.readingProgress[discovery.id]?.scrollPercent ?? 10,
  );
  const [shareMessage, setShareMessage] = useState<string | null>(null);
  const [completionBanner, setCompletionBanner] = useState<string | null>(null);
  const [showCollections, setShowCollections] = useState(false);

  const category = getCategoryById(discovery.categoryId);
  const bookmark = userState.bookmarks[discovery.id];
  const isBookmarked = Boolean(bookmark);
  const isCompleted = Boolean(userState.readingProgress[discovery.id]?.completed);
  const relatedDiscoveries = getRelatedDiscoveries(discovery, allDiscoveries, 3);
  const currentTextSize = userState.preferences.textSize;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    setCompletionBanner(null);
    setShowCollections(false);
    // Record initial visit progress cleanly
    onUpdateScrollProgress(discovery.id, Math.max(15, userState.readingProgress[discovery.id]?.scrollPercent ?? 15));
  }, [discovery.id]);

  useEffect(() => {
    let lastReported = 0;
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) return;
      const pct = Math.min(100, Math.max(10, Math.round((scrollTop / docHeight) * 100)));
      setScrollPercent(pct);
      if (pct - lastReported >= 15 || pct === 100) {
        lastReported = pct;
        onUpdateScrollProgress(discovery.id, pct);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [discovery.id, onUpdateScrollProgress]);

  const handleShare = async () => {
    const shareText = `${discovery.title} — ${discovery.hook}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: discovery.title,
          text: shareText,
          url: window.location.href,
        });
        setShareMessage('Shared');
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(`${shareText} (${window.location.href})`);
        setShareMessage('Summary copied to clipboard');
      } else {
        setShareMessage('Ready to share from browser menu');
      }
    } catch (error) {
      console.error('[article:handleShare] Share cancelled or unavailable:', error);
      setShareMessage('Copy link from your browser address bar');
    }
    window.setTimeout(() => setShareMessage(null), 3000);
  };

  const handleCompleteClick = () => {
    const result = onMarkCompleted(discovery.id);
    if (result.xpAwarded > 0) {
      setCompletionBanner(`Discovery completed — +${result.xpAwarded} XP added to your profile.`);
    } else {
      setCompletionBanner('Already recorded in your completed library.');
    }
  };

  const typographyStyle = {
    fontSize: TEXT_SIZE_STYLES[currentTextSize].size,
    lineHeight: TEXT_SIZE_STYLES[currentTextSize].lh,
  };

  return (
    <article className="pb-12">
      {/* Reading Progress Hairline */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[3px] z-50 bg-transparent pointer-events-none"
      >
        <div
          className="h-full bg-[#1D4ED8] dark:bg-[#3B82F6] transition-all duration-150"
          style={{ width: `${scrollPercent}%` }}
        />
      </div>

      {/* Article Utility Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#E4DED2] dark:border-[#273140]">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 min-h-[44px] pr-3 text-sm font-medium text-[#57534E] dark:text-[#9CA3AF] hover:text-[#171614] dark:hover:text-[#F3F4F6] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-2">
          {/* Text Size Segmented Control */}
          <div
            role="group"
            aria-label="Adjust article text size"
            className="inline-flex items-center rounded-lg border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] p-0.5"
          >
            {(['small', 'medium', 'large'] as TextSize[]).map((size, idx) => (
              <button
                key={size}
                type="button"
                onClick={() => onChangeTextSize(size)}
                aria-label={`Set text size to ${size}`}
                aria-pressed={currentTextSize === size}
                className={`min-h-[36px] min-w-[36px] px-2.5 rounded-md font-medium transition-colors cursor-pointer ${
                  idx === 0 ? 'text-xs' : idx === 1 ? 'text-sm' : 'text-base'
                } ${
                  currentTextSize === size
                    ? 'bg-[#171614] text-[#F8F6F1] dark:bg-[#F3F4F6] dark:text-[#0D1117]'
                    : 'text-[#57534E] dark:text-[#9CA3AF] hover:text-[#171614] dark:hover:text-[#F3F4F6]'
                }`}
              >
                A
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onToggleBookmark(discovery.id)}
            aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark discovery'}
            aria-pressed={isBookmarked}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] text-[#57534E] dark:text-[#9CA3AF] hover:border-[#1D4ED8] transition-colors cursor-pointer"
          >
            <BookmarkIcon
              className={`w-4 h-4 ${isBookmarked ? 'fill-[#1D4ED8] text-[#1D4ED8] dark:fill-[#60A5FA] dark:text-[#60A5FA]' : ''}`}
              aria-hidden="true"
            />
          </button>

          {isBookmarked && (
            <button
              type="button"
              onClick={() => setShowCollections((v) => !v)}
              aria-label="Organize into collection"
              aria-expanded={showCollections}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] text-[#57534E] dark:text-[#9CA3AF] hover:border-[#1D4ED8] transition-colors cursor-pointer"
            >
              <FolderPlus className="w-4 h-4" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={() => void handleShare()}
            aria-label="Share discovery"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] text-[#57534E] dark:text-[#9CA3AF] hover:border-[#1D4ED8] transition-colors cursor-pointer"
          >
            <Share2 className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {shareMessage && (
        <div
          role="status"
          className="mt-4 px-4 py-2.5 rounded-lg bg-[#F1EDE4] dark:bg-[#1C2430] text-xs font-medium text-[#171614] dark:text-[#F3F4F6]"
        >
          {shareMessage}
        </div>
      )}

      {showCollections && isBookmarked && (
        <div className="mt-4 p-4 rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24]">
          <p className="text-xs font-medium text-[#57534E] dark:text-[#9CA3AF] mb-2.5">
            Assign to your personal collections:
          </p>
          <div className="flex flex-wrap gap-2">
            {userState.collections.map((col: Collection) => {
              const inCollection = bookmark.collectionIds.includes(col.id);
              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => onAssignCollection(discovery.id, col.id)}
                  aria-pressed={inCollection}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    inCollection
                      ? 'bg-[#1D4ED8] text-white dark:bg-[#3B82F6]'
                      : 'border border-[#E4DED2] dark:border-[#273140] text-[#171614] dark:text-[#F3F4F6] hover:border-[#1D4ED8]'
                  }`}
                >
                  {inCollection ? `✓ ${col.name}` : `+ ${col.name}`}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Editorial Header */}
      <header className="max-w-3xl mx-auto pt-8">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E] dark:text-[#9CA3AF]">
          <span className="font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">{category.name}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{discovery.readingTimeMinutes} min read</span>
          <span aria-hidden="true">·</span>
          <span>{discovery.difficulty}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            {discovery.discoveredDate ?? discovery.createdAt}
          </span>
          {discovery.origin === 'daily-feed' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
                Daily Feed
              </span>
            </>
          )}
        </div>

        <h1 className="mt-3 font-editorial text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold leading-[1.15] tracking-tight text-[#171614] dark:text-[#F3F4F6] headline-balance">
          {discovery.title}
        </h1>

        {discovery.sourceType === 'preprint' && <PreprintBadge variant="article" />}

        <p className="mt-5 text-lg sm:text-xl leading-relaxed text-[#57534E] dark:text-[#D1D5DB] font-editorial">
          {discovery.hook}
        </p>
      </header>

      {/* Hero Artwork & Figure Caption */}
      <figure className="max-w-4xl mx-auto mt-8">
        <div className="rounded-xl overflow-hidden border border-[#E4DED2] dark:border-[#273140]">
          <DiscoveryArtwork discovery={discovery} aspectClass="aspect-[16/9]" priority />
        </div>
        <figcaption className="mt-2.5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 text-xs text-[#57534E] dark:text-[#9CA3AF]">
          <span className="italic">{discovery.imageCaption}</span>
          <span className="shrink-0">
            {discovery.imageAttribution} · {discovery.imageLicense}
          </span>
        </figcaption>
      </figure>

      {/* Main Reading Column (Optimal 65–72ch measure) */}
      <div className="max-w-2xl mx-auto mt-10 space-y-6 text-[#171614] dark:text-[#E5E7EB]" style={typographyStyle}>
        {discovery.body.map((paragraph, idx) => (
          <p
            key={idx}
            className={
              idx === 0
                ? 'first-letter:font-editorial first-letter:text-5xl first-letter:font-semibold first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:leading-[0.85] first-letter:text-[#1D4ED8] dark:first-letter:text-[#60A5FA]'
                : ''
            }
          >
            {paragraph}
          </p>
        ))}

        {/* Additional Interesting Details */}
        {discovery.additionalDetails.length > 0 && (
          <section className="pt-6 mt-8 border-t border-[#E4DED2] dark:border-[#273140] space-y-5">
            <h2 className="font-editorial text-2xl font-semibold text-[#171614] dark:text-[#F3F4F6]">
              Closer Look
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {discovery.additionalDetails.map((detail, idx) => (
                <div
                  key={idx}
                  className="p-5 rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24]"
                >
                  <h3 className="font-editorial text-base font-semibold text-[#171614] dark:text-[#F3F4F6]">
                    {detail.heading}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#57534E] dark:text-[#9CA3AF]">
                    {detail.detail}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Did You Know Editorial Section (clean hairline framing, zero thick left bar) */}
        {discovery.didYouKnow && (
          <aside
            aria-labelledby="did-you-know-heading"
            className="my-8 p-6 rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#F1EDE4] dark:bg-[#1C2430]"
          >
            <h2
              id="did-you-know-heading"
              className="text-sm font-semibold tracking-tight text-[#1D4ED8] dark:text-[#60A5FA]"
            >
              Did You Know
            </h2>
            <p className="mt-2.5 font-editorial text-lg leading-relaxed text-[#171614] dark:text-[#F3F4F6]">
              {discovery.didYouKnow}
            </p>
          </aside>
        )}

        {/* Action Bar: Mark Completed & Take Article Quiz */}
        <section className="pt-6 border-t border-[#E4DED2] dark:border-[#273140]">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              type="button"
              onClick={handleCompleteClick}
              className={`min-h-[48px] px-5 py-3 rounded-lg text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                isCompleted
                  ? 'border border-emerald-700/30 dark:border-emerald-400/30 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
                  : 'bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] text-white'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>{isCompleted ? 'Completed' : 'Mark as Completed (+10 XP)'}</span>
            </button>

            {discovery.quizQuestions.length > 0 && (
              <button
                type="button"
                onClick={() => onStartArticleQuiz(discovery)}
                className="min-h-[48px] px-5 py-3 rounded-lg border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] text-[#171614] dark:text-[#F3F4F6] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <HelpCircle className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
                <span>Test Your Knowledge ({discovery.quizQuestions.length} Qs)</span>
              </button>
            )}
          </div>

          {completionBanner && (
            <p
              role="status"
              className="mt-3 text-sm font-medium text-emerald-800 dark:text-emerald-300"
            >
              {completionBanner}
            </p>
          )}
        </section>

        {/* Topics / Tags as Clean Unboxed Metadata */}
        <div className="pt-4 text-xs text-[#57534E] dark:text-[#9CA3AF]">
          <span className="font-medium text-[#171614] dark:text-[#F3F4F6]">Topics: </span>
          {discovery.tags.join(' · ')}
        </div>

        {/* Credible Source References */}
        <section
          aria-labelledby="sources-heading"
          className="pt-6 border-t border-[#E4DED2] dark:border-[#273140]"
        >
          <h2
            id="sources-heading"
            className="font-editorial text-lg font-semibold text-[#171614] dark:text-[#F3F4F6]"
          >
            References & Further Reading
          </h2>
          <ul className="mt-3 space-y-2.5 text-sm">
            {discovery.sourceReferences.map((ref, idx) => (
              <li key={idx} className="flex items-start justify-between gap-3">
                <div>
                  <a
                    href={ref.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline inline-flex items-center gap-1.5"
                  >
                    <span>{ref.title}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </a>
                  <p className="text-xs text-[#57534E] dark:text-[#9CA3AF] mt-0.5">
                    {ref.publisher}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Related Discoveries */}
      {relatedDiscoveries.length > 0 && (
        <section
          aria-labelledby="related-heading"
          className="max-w-4xl mx-auto mt-14 pt-10 border-t border-[#E4DED2] dark:border-[#273140]"
        >
          <h2
            id="related-heading"
            className="font-editorial text-2xl font-semibold text-[#171614] dark:text-[#F3F4F6] mb-5"
          >
            Related Discoveries
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {relatedDiscoveries.map((rel) => {
              const relCat = getCategoryById(rel.categoryId);
              return (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => onOpenArticle(rel.id)}
                  className="group text-left rounded-xl overflow-hidden border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] transition-colors cursor-pointer flex flex-col"
                >
                  <DiscoveryArtwork discovery={rel} aspectClass="aspect-[16/10]" />
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">
                        {relCat.shortName} · {rel.readingTimeMinutes} min
                      </p>
                      <h3 className="mt-1.5 font-editorial text-base font-semibold leading-snug text-[#171614] dark:text-[#F3F4F6] group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] transition-colors">
                        {rel.title}
                      </h3>
                    </div>
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
                      <span>Read next</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </article>
  );
};
