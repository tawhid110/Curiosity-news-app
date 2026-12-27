import React, { useState } from 'react';
import {
  Bookmark as BookmarkIcon,
  CheckCircle2,
  FolderPlus,
  Search,
  Trash2,
} from 'lucide-react';
import { getCategoryById } from '../../../shared/data/categories';
import { Discovery, PersistedUserState } from '../../../shared/types/domain';

type LibraryTab = 'saved' | 'history' | 'completed' | 'collections';

interface LibraryScreenProps {
  discoveries: Discovery[];
  userState: PersistedUserState;
  onOpenArticle: (discoveryId: string) => void;
  onToggleBookmark: (discoveryId: string) => void;
  onCreateCollection: (name: string, description: string) => void;
  onDeleteCollection: (collectionId: string) => void;
  onGoToExplore: () => void;
}

export const LibraryScreen: React.FC<LibraryScreenProps> = ({
  discoveries,
  userState,
  onOpenArticle,
  onToggleBookmark,
  onCreateCollection,
  onDeleteCollection,
  onGoToExplore,
}) => {
  const [activeTab, setActiveTab] = useState<LibraryTab>('saved');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | null>(null);
  const [newColName, setNewColName] = useState('');
  const [newColDesc, setNewColDesc] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const byId = new Map(discoveries.map((d) => [d.id, d]));
  const normalized = searchQuery.trim().toLowerCase();

  const matchesSearch = (d: Discovery) => {
    if (!normalized) return true;
    const cat = getCategoryById(d.categoryId).name;
    return `${d.title} ${d.hook} ${d.tags.join(' ')} ${cat}`.toLowerCase().includes(normalized);
  };

  const savedItems = Object.values(userState.bookmarks)
    .sort((a, b) => b.savedAt.localeCompare(a.savedAt))
    .map((bm) => ({ bookmark: bm, discovery: byId.get(bm.discoveryId) }))
    .filter((item): item is { bookmark: typeof item.bookmark; discovery: Discovery } =>
      Boolean(item.discovery && matchesSearch(item.discovery)),
    );

  const historyItems = Object.values(userState.readingProgress)
    .sort((a, b) => b.lastReadAt.localeCompare(a.lastReadAt))
    .map((prog) => ({ progress: prog, discovery: byId.get(prog.discoveryId) }))
    .filter((item): item is { progress: typeof item.progress; discovery: Discovery } =>
      Boolean(item.discovery && matchesSearch(item.discovery)),
    );

  const completedItems = historyItems.filter((item) => item.progress.completed);

  const handleCreateCollection = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newColName.trim();
    if (!trimmed) {
      setFormError('Please enter a collection name.');
      return;
    }
    setFormError(null);
    onCreateCollection(trimmed, newColDesc.trim() || 'Personal reading folder.');
    setNewColName('');
    setNewColDesc('');
  };

  const collectionFilteredSaved = selectedCollectionId
    ? savedItems.filter((item) => item.bookmark.collectionIds.includes(selectedCollectionId))
    : savedItems;

  return (
    <div className="space-y-8 pb-8">
      <header className="border-b border-[#E4DED2] dark:border-[#273140] pb-6">
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#171614] dark:text-[#F3F4F6]">
          Your Library
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#57534E] dark:text-[#9CA3AF]">
          Saved discoveries, reading history, completed milestones, and custom study collections—stored
          locally on your device.
        </p>

        <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Sub-navigation Tabs */}
          <div
            role="tablist"
            aria-label="Library sections"
            className="inline-flex flex-wrap gap-1.5 p-1 rounded-lg bg-[#F1EDE4] dark:bg-[#1C2430]"
          >
            {(
              [
                { id: 'saved', label: `Saved (${Object.keys(userState.bookmarks).length})` },
                { id: 'history', label: `History (${Object.keys(userState.readingProgress).length})` },
                { id: 'completed', label: `Completed (${userState.statistics.completedArticleIds.length})` },
                { id: 'collections', label: `Collections (${userState.collections.length})` },
              ] as { id: LibraryTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[40px] px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#FFFFFF] dark:bg-[#151B24] text-[#171614] dark:text-[#F3F4F6] shadow-xs'
                    : 'text-[#57534E] dark:text-[#9CA3AF] hover:text-[#171614] dark:hover:text-[#F3F4F6]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search Within Library */}
          <div className="relative w-full sm:w-64">
            <Search
              className="w-4 h-4 text-[#57534E] dark:text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="library-search" className="sr-only">
              Search saved library
            </label>
            <input
              id="library-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search your library..."
              className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-lg border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] text-xs text-[#171614] dark:text-[#F3F4F6]"
            />
          </div>
        </div>
      </header>

      {/* SAVED TAB */}
      {activeTab === 'saved' && (
        <section aria-label="Saved discoveries">
          {savedItems.length === 0 ? (
            <div className="py-14 px-6 text-center rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24]">
              <h2 className="font-editorial text-xl font-semibold text-[#171614] dark:text-[#F3F4F6]">
                {searchQuery ? 'No saved discoveries match that search' : 'No bookmarks saved yet'}
              </h2>
              <p className="mt-2 text-sm text-[#57534E] dark:text-[#9CA3AF] max-w-md mx-auto">
                Bookmark any discovery to keep it ready for offline reading or organize it into a
                collection.
              </p>
              <button
                type="button"
                onClick={onGoToExplore}
                className="mt-5 min-h-[44px] px-5 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] text-white text-sm font-medium cursor-pointer"
              >
                Browse Discoveries
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#E4DED2] dark:divide-[#273140] rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24]">
              {savedItems.map(({ discovery }) => {
                const cat = getCategoryById(discovery.categoryId);
                const prog = userState.readingProgress[discovery.id];
                return (
                  <li key={discovery.id} className="p-5 flex items-start justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => onOpenArticle(discovery.id)}
                      className="text-left flex-1 min-w-0 group cursor-pointer"
                    >
                      <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">
                        <span className="font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
                          {cat.name}
                        </span>
                        {' · '}
                        <span className="tabular-nums">{discovery.readingTimeMinutes} min read</span>
                        {prog?.completed && ' · Completed'}
                      </p>
                      <h2 className="mt-1 font-editorial text-lg font-semibold text-[#171614] dark:text-[#F3F4F6] group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] transition-colors">
                        {discovery.title}
                      </h2>
                      <p className="mt-1 text-sm text-[#57534E] dark:text-[#9CA3AF] line-clamp-2">
                        {discovery.hook}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleBookmark(discovery.id)}
                      aria-label={`Remove '${discovery.title}' bookmark`}
                      className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-[#57534E] hover:text-rose-700 dark:text-[#9CA3AF] dark:hover:text-rose-400 cursor-pointer shrink-0"
                    >
                      <BookmarkIcon className="w-4 h-4 fill-current" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {/* HISTORY & COMPLETED TABS */}
      {(activeTab === 'history' || activeTab === 'completed') && (
        <section aria-label={activeTab === 'history' ? 'Reading history' : 'Completed discoveries'}>
          {(activeTab === 'history' ? historyItems : completedItems).length === 0 ? (
            <div className="py-14 px-6 text-center rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24]">
              <h2 className="font-editorial text-xl font-semibold text-[#171614] dark:text-[#F3F4F6]">
                {activeTab === 'history'
                  ? 'Your reading history is empty'
                  : 'No completed discoveries yet'}
              </h2>
              <p className="mt-2 text-sm text-[#57534E] dark:text-[#9CA3AF]">
                Open an article and mark it completed to earn +10 XP and build your permanent study
                archive.
              </p>
              <button
                type="button"
                onClick={onGoToExplore}
                className="mt-5 min-h-[44px] px-5 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] text-white text-sm font-medium cursor-pointer"
              >
                Start Reading
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#E4DED2] dark:divide-[#273140] rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24]">
              {(activeTab === 'history' ? historyItems : completedItems).map(
                ({ discovery, progress }) => {
                  const cat = getCategoryById(discovery.categoryId);
                  return (
                    <li key={discovery.id} className="p-5">
                      <button
                        type="button"
                        onClick={() => onOpenArticle(discovery.id)}
                        className="w-full text-left flex flex-col sm:flex-row sm:items-center justify-between gap-4 group cursor-pointer"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">
                            {cat.name} · {discovery.readingTimeMinutes} min read
                          </p>
                          <h2 className="mt-1 font-editorial text-lg font-semibold text-[#171614] dark:text-[#F3F4F6] group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] transition-colors">
                            {discovery.title}
                          </h2>
                        </div>

                        <div className="flex items-center gap-4 shrink-0">
                          {progress.completed ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                              Completed
                            </span>
                          ) : (
                            <div className="w-28">
                              <div className="flex justify-between text-[11px] font-mono tabular-nums text-[#57534E] dark:text-[#9CA3AF] mb-1">
                                <span>Progress</span>
                                <span>{progress.scrollPercent}%</span>
                              </div>
                              <div className="h-1.5 w-full rounded-full bg-[#E4DED2] dark:bg-[#273140] overflow-hidden">
                                <div
                                  className="h-full bg-[#1D4ED8] dark:bg-[#3B82F6]"
                                  style={{ width: `${Math.max(10, progress.scrollPercent)}%` }}
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      </button>
                    </li>
                  );
                },
              )}
            </ul>
          )}
        </section>
      )}

      {/* COLLECTIONS TAB */}
      {activeTab === 'collections' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-6">
            <form
              onSubmit={handleCreateCollection}
              className="p-5 rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] space-y-3"
            >
              <h2 className="font-editorial text-lg font-semibold text-[#171614] dark:text-[#F3F4F6] flex items-center gap-2">
                <FolderPlus className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
                <span>Create Collection</span>
              </h2>
              <div>
                <label htmlFor="collection-name" className="block text-xs text-[#57534E] dark:text-[#9CA3AF] mb-1">
                  Collection name
                </label>
                <input
                  id="collection-name"
                  type="text"
                  value={newColName}
                  onChange={(e) => setNewColName(e.target.value)}
                  placeholder="e.g. Deep Space Notes"
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[#E4DED2] dark:border-[#273140] bg-[#F8F6F1] dark:bg-[#0D1117] text-sm text-[#171614] dark:text-[#F3F4F6]"
                />
              </div>
              <div>
                <label htmlFor="collection-desc" className="block text-xs text-[#57534E] dark:text-[#9CA3AF] mb-1">
                  Short description (optional)
                </label>
                <input
                  id="collection-desc"
                  type="text"
                  value={newColDesc}
                  onChange={(e) => setNewColDesc(e.target.value)}
                  placeholder="Articles to revisit later"
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[#E4DED2] dark:border-[#273140] bg-[#F8F6F1] dark:bg-[#0D1117] text-sm text-[#171614] dark:text-[#F3F4F6]"
                />
              </div>
              {formError && <p className="text-xs text-rose-700 dark:text-rose-400">{formError}</p>}
              <button
                type="submit"
                className="w-full min-h-[44px] rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] text-white text-sm font-medium cursor-pointer"
              >
                Add Collection
              </button>
            </form>

            <div className="space-y-2.5">
              {userState.collections.map((col) => {
                const count = Object.values(userState.bookmarks).filter((b) =>
                  b.collectionIds.includes(col.id),
                ).length;
                const selected = selectedCollectionId === col.id;
                return (
                  <div
                    key={col.id}
                    className={`p-4 rounded-xl border transition-colors flex items-center justify-between gap-3 ${
                      selected
                        ? 'border-[#1D4ED8] dark:border-[#3B82F6] bg-[#FFFFFF] dark:bg-[#151B24]'
                        : 'border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedCollectionId(selected ? null : col.id)}
                      className="text-left flex-1 cursor-pointer"
                    >
                      <p className="font-medium text-sm text-[#171614] dark:text-[#F3F4F6]">
                        {col.name}{' '}
                        <span className="font-mono tabular-nums text-xs text-[#57534E] dark:text-[#9CA3AF]">
                          ({count})
                        </span>
                      </p>
                      <p className="text-xs text-[#57534E] dark:text-[#9CA3AF] mt-0.5">
                        {col.description}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedCollectionId === col.id) setSelectedCollectionId(null);
                        onDeleteCollection(col.id);
                      }}
                      aria-label={`Delete collection '${col.name}'`}
                      className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-[#57534E] hover:text-rose-700 dark:text-[#9CA3AF] dark:hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7">
            <h2 className="font-editorial text-xl font-semibold text-[#171614] dark:text-[#F3F4F6] mb-3">
              {selectedCollectionId
                ? `Discoveries in "${userState.collections.find((c) => c.id === selectedCollectionId)?.name ?? ''}"`
                : 'All Saved Discoveries'}
            </h2>
            {collectionFilteredSaved.length === 0 ? (
              <div className="p-8 rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] text-sm text-[#57534E] dark:text-[#9CA3AF]">
                No bookmarked articles in this collection yet. Open any saved article and tap the
                folder icon to assign it here.
              </div>
            ) : (
              <ul className="divide-y divide-[#E4DED2] dark:divide-[#273140] rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24]">
                {collectionFilteredSaved.map(({ discovery }) => (
                  <li key={discovery.id} className="p-4">
                    <button
                      type="button"
                      onClick={() => onOpenArticle(discovery.id)}
                      className="text-left w-full group cursor-pointer"
                    >
                      <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">
                        {getCategoryById(discovery.categoryId).name} · {discovery.readingTimeMinutes}{' '}
                        min
                      </p>
                      <p className="mt-1 font-editorial text-base font-semibold text-[#171614] dark:text-[#F3F4F6] group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA]">
                        {discovery.title}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
