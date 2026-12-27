import React from 'react';
import { Bookmark as BookmarkIcon, CheckCircle2, Search, X } from 'lucide-react';
import { CATEGORIES, getCategoryById } from '../../../shared/data/categories';
import { DiscoveryArtwork } from '../../../shared/components/DiscoveryArtwork';
import { PreprintBadge } from '../../dailyFeed';
import {
  CategoryId,
  Difficulty,
  Discovery,
  PersistedUserState,
} from '../../../shared/types/domain';
import {
  DEFAULT_EXPLORE_FILTERS,
  ExploreFilters,
  filterAndSortDiscoveries,
  ReadingTimeFilter,
  SEARCH_SUGGESTIONS,
  SortOption,
} from '../logic';

interface ExploreScreenProps {
  discoveries: Discovery[];
  userState: PersistedUserState;
  filters: ExploreFilters;
  onChangeFilters: (next: ExploreFilters) => void;
  onOpenArticle: (discoveryId: string) => void;
  onToggleBookmark: (discoveryId: string) => void;
}

export const ExploreScreen: React.FC<ExploreScreenProps> = ({
  discoveries,
  userState,
  filters,
  onChangeFilters,
  onOpenArticle,
  onToggleBookmark,
}) => {
  const results = filterAndSortDiscoveries(discoveries, filters);
  const hasActiveFilter =
    filters.query.trim() !== '' ||
    filters.categoryId !== 'all' ||
    filters.difficulty !== 'all' ||
    filters.readingTime !== 'all';

  const updateFilter = <K extends keyof ExploreFilters>(key: K, value: ExploreFilters[K]) => {
    onChangeFilters({ ...filters, [key]: value });
  };

  return (
    <div className="space-y-8 pb-8">
      <header className="border-b border-[#E4DED2] dark:border-[#273140] pb-6">
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#171614] dark:text-[#F3F4F6]">
          Explore Discoveries
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#57534E] dark:text-[#9CA3AF] max-w-2xl">
          Browse {discoveries.length} offline science articles across eight disciplines, search by
          concept or tag, and filter by reading time or depth.
        </p>

        {/* Search Field */}
        <div className="mt-6 max-w-2xl">
          <label htmlFor="explore-search" className="sr-only">
            Search science discoveries
          </label>
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#57534E] dark:text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="explore-search"
              type="search"
              value={filters.query}
              onChange={(e) => updateFilter('query', e.target.value)}
              placeholder="Search titles, concepts, tags, or categories..."
              className="w-full min-h-[46px] pl-10 pr-10 py-2.5 rounded-lg border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] text-sm text-[#171614] dark:text-[#F3F4F6] placeholder:text-[#57534E]/70 dark:placeholder:text-[#9CA3AF]/70 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] dark:focus:ring-[#3B82F6]"
            />
            {filters.query && (
              <button
                type="button"
                onClick={() => updateFilter('query', '')}
                aria-label="Clear search query"
                className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-[#57534E] hover:text-[#171614] dark:text-[#9CA3AF] dark:hover:text-[#F3F4F6] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Search Suggestions */}
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
            <span className="text-[#57534E] dark:text-[#9CA3AF]">Suggestions:</span>
            {SEARCH_SUGGESTIONS.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => updateFilter('query', term)}
                className="text-[#1D4ED8] dark:text-[#60A5FA] hover:underline font-medium py-1 whitespace-nowrap cursor-pointer"
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Category Filter Buttons (Interactive Tabs) */}
      <section aria-label="Filter by category" className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => updateFilter('categoryId', 'all')}
            aria-pressed={filters.categoryId === 'all'}
            className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filters.categoryId === 'all'
                ? 'bg-[#171614] text-[#F8F6F1] dark:bg-[#F3F4F6] dark:text-[#0D1117]'
                : 'border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] text-[#57534E] dark:text-[#9CA3AF] hover:text-[#171614] dark:hover:text-[#F3F4F6]'
            }`}
          >
            All Categories
          </button>
          {CATEGORIES.map((cat) => {
            const active = filters.categoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => updateFilter('categoryId', cat.id as CategoryId)}
                aria-pressed={active}
                className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#1D4ED8] text-white dark:bg-[#3B82F6]'
                    : 'border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] text-[#57534E] dark:text-[#9CA3AF] hover:text-[#171614] dark:hover:text-[#F3F4F6]'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>

        {/* Difficulty, Reading Time, and Sort Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#E4DED2] dark:border-[#273140]">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-[#57534E] dark:text-[#9CA3AF]">
              <span>Difficulty</span>
              <select
                value={filters.difficulty}
                onChange={(e) => updateFilter('difficulty', e.target.value as Difficulty | 'all')}
                className="min-h-[40px] px-2.5 py-1.5 rounded-lg border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] text-xs font-medium text-[#171614] dark:text-[#F3F4F6]"
              >
                <option value="all">All levels</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </label>

            <label className="flex items-center gap-2 text-xs text-[#57534E] dark:text-[#9CA3AF]">
              <span>Reading time</span>
              <select
                value={filters.readingTime}
                onChange={(e) => updateFilter('readingTime', e.target.value as ReadingTimeFilter)}
                className="min-h-[40px] px-2.5 py-1.5 rounded-lg border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] text-xs font-medium text-[#171614] dark:text-[#F3F4F6]"
              >
                <option value="all">Any length</option>
                <option value="quick">Quick (≤ 3 min)</option>
                <option value="deep">In-depth (4+ min)</option>
              </select>
            </label>

            <label className="flex items-center gap-2 text-xs text-[#57534E] dark:text-[#9CA3AF]">
              <span>Sort</span>
              <select
                value={filters.sortBy}
                onChange={(e) => updateFilter('sortBy', e.target.value as SortOption)}
                className="min-h-[40px] px-2.5 py-1.5 rounded-lg border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] text-xs font-medium text-[#171614] dark:text-[#F3F4F6]"
              >
                <option value="popular">Popular</option>
                <option value="recent">Recently Added</option>
                <option value="shortest">Shortest Read</option>
                <option value="title">Alphabetical (A–Z)</option>
              </select>
            </label>
          </div>

          <div className="flex items-center gap-3 text-xs text-[#57534E] dark:text-[#9CA3AF]">
            <span className="font-mono tabular-nums">
              {results.length} {results.length === 1 ? 'discovery' : 'discoveries'}
            </span>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={() => onChangeFilters({ ...DEFAULT_EXPLORE_FILTERS })}
                className="text-[#1D4ED8] dark:text-[#60A5FA] hover:underline font-medium min-h-[36px] px-1 cursor-pointer"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Results Grid or Empty State */}
      {results.length === 0 ? (
        <section
          role="status"
          className="py-16 px-6 text-center rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24]"
        >
          <h2 className="font-editorial text-2xl font-semibold text-[#171614] dark:text-[#F3F4F6]">
            No matching discoveries found
          </h2>
          <p className="mt-2 text-sm text-[#57534E] dark:text-[#9CA3AF] max-w-md mx-auto">
            Try broadening your search terms, removing a difficulty filter, or exploring another
            scientific category.
          </p>
          <button
            type="button"
            onClick={() => onChangeFilters({ ...DEFAULT_EXPLORE_FILTERS })}
            className="mt-6 min-h-[44px] px-5 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] text-white text-sm font-medium transition-colors cursor-pointer"
          >
            Reset all filters
          </button>
        </section>
      ) : (
        <section
          aria-label="Discovery results"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {results.map((item) => {
            const cat = getCategoryById(item.categoryId);
            const saved = Boolean(userState.bookmarks[item.id]);
            const completed = Boolean(userState.readingProgress[item.id]?.completed);

            return (
              <article
                key={item.id}
                className="group flex flex-col rounded-xl overflow-hidden border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24]"
              >
                <button
                  type="button"
                  onClick={() => onOpenArticle(item.id)}
                  className="block w-full text-left cursor-pointer"
                  aria-label={`Open article: ${item.title}`}
                >
                  <DiscoveryArtwork discovery={item} aspectClass="aspect-[16/10]" />
                </button>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E] dark:text-[#9CA3AF]">
                      <span className="font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
                        {cat.shortName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{item.readingTimeMinutes} min read</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.difficulty}</span>
                    </div>

                    {item.sourceType === 'preprint' && (
                      <div className="mt-2">
                        <PreprintBadge variant="card" />
                      </div>
                    )}

                    <h2 className="mt-2 font-editorial text-xl font-semibold leading-snug text-[#171614] dark:text-[#F3F4F6]">
                      <button
                        type="button"
                        onClick={() => onOpenArticle(item.id)}
                        className="text-left hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
                      >
                        {item.title}
                      </button>
                    </h2>

                    <p className="mt-2.5 text-sm leading-relaxed text-[#57534E] dark:text-[#9CA3AF] line-clamp-3">
                      {item.hook}
                    </p>
                  </div>

                  <div className="mt-5 pt-3.5 border-t border-[#E4DED2] dark:border-[#273140] flex items-center justify-between">
                    <span className="text-xs text-[#57534E] dark:text-[#9CA3AF] inline-flex items-center gap-1.5">
                      {completed ? (
                        <>
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400"
                            aria-hidden="true"
                          />
                          <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                            Completed
                          </span>
                        </>
                      ) : (
                        <span>{item.tags.slice(0, 2).join(' · ')}</span>
                      )}
                    </span>

                    <button
                      type="button"
                      onClick={() => onToggleBookmark(item.id)}
                      aria-label={saved ? `Remove '${item.title}' from saved` : `Save '${item.title}'`}
                      aria-pressed={saved}
                      className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-[#57534E] dark:text-[#9CA3AF] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] cursor-pointer"
                    >
                      <BookmarkIcon
                        className={`w-4 h-4 ${saved ? 'fill-[#1D4ED8] text-[#1D4ED8] dark:fill-[#60A5FA] dark:text-[#60A5FA]' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
};
