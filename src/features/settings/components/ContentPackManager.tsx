import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  FileUp,
  XCircle,
} from 'lucide-react';
import { BUILT_IN_DISCOVERIES } from '../../../shared/data/discoveries';
import { Discovery } from '../../../shared/types/domain';
import {
  analyzeContentPack,
  CONTENT_SCHEMA_FIELDS,
  ContentImportPreview,
  EXAMPLE_MULTI_PACK_JSON,
  SAMPLE_TEMPLATE_PACK_JSON,
} from '../contentCms';

interface ContentPackManagerProps {
  importedDiscoveries: Discovery[];
  totalDiscoveryCount: number;
  onCommitImport: (discoveries: Discovery[]) => { added: number; updated: number };
  onClearImported: () => void;
  onStatusNotice: (message: string) => void;
}

export const ContentPackManager: React.FC<ContentPackManagerProps> = ({
  importedDiscoveries,
  totalDiscoveryCount,
  onCommitImport,
  onClearImported,
  onStatusNotice,
}) => {
  const [preview, setPreview] = useState<ContentImportPreview | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [lastReport, setLastReport] = useState<string | null>(null);
  const [showSchema, setShowSchema] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const downloadJson = (content: string, filename: string) => {
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const inspectJsonPayload = (raw: unknown) => {
    const analysis = analyzeContentPack(raw, BUILT_IN_DISCOVERIES, importedDiscoveries);
    setPreview(analysis);
    setParseError(null);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParseError(null);
    setPreview(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      inspectJsonPayload(parsed);
    } catch (error) {
      console.error('[settings:ContentPackManager] JSON parse error:', error);
      setParseError('Could not parse JSON file. Verify UTF-8 encoding and valid JSON syntax.');
    } finally {
      e.target.value = '';
    }
  };

  const handlePreviewExamplePack = () => {
    try {
      inspectJsonPayload(JSON.parse(EXAMPLE_MULTI_PACK_JSON));
    } catch (error) {
      console.error('[settings:handlePreviewExamplePack] Example pack load failed:', error);
    }
  };

  const handleConfirmImport = () => {
    if (!preview || !preview.canCommit) return;
    const toCommit = [...preview.newDiscoveries, ...preview.updatedDiscoveries];
    const { added, updated } = onCommitImport(toCommit);
    const report = `Pack "${preview.packName}" imported: ${added} added, ${updated} updated. Bookmarks, XP, and reading history remained safely preserved.`;
    setLastReport(report);
    setPreview(null);
    onStatusNotice(report);
  };

  const manualPackCount = importedDiscoveries.filter((d) => d.origin !== 'daily-feed').length;
  const dailyFeedCount = importedDiscoveries.length - manualPackCount;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-editorial text-xl font-semibold text-[#171614] dark:text-[#F3F4F6]">
          Content Pack Manager
        </h2>
        <p className="mt-1 text-xs text-[#57534E] dark:text-[#9CA3AF]">
          Storing <span className="font-mono tabular-nums font-medium">{totalDiscoveryCount}</span>{' '}
          verified articles locally ({BUILT_IN_DISCOVERIES.length} built-in ·{' '}
          {dailyFeedCount} daily feed · {manualPackCount} manual packs).
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          onChange={(e) => void handleFileChange(e)}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="min-h-[44px] px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] text-white text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
        >
          <FileUp className="w-4 h-4" aria-hidden="true" />
          <span>Import JSON Pack</span>
        </button>

        <button
          type="button"
          onClick={handlePreviewExamplePack}
          className="min-h-[44px] px-4 py-2 rounded-lg border border-[#1D4ED8]/40 text-xs font-medium text-[#1D4ED8] dark:text-[#93C5FD] hover:bg-[#1D4ED8]/5 inline-flex items-center gap-2 cursor-pointer"
        >
          <BookOpen className="w-4 h-4" aria-hidden="true" />
          <span>Preview Example Pack</span>
        </button>

        <button
          type="button"
          onClick={() => downloadJson(SAMPLE_TEMPLATE_PACK_JSON, 'curiosity-pack-template.json')}
          className="min-h-[44px] px-3.5 py-2 rounded-lg border border-[#E4DED2] dark:border-[#273140] text-xs font-medium text-[#171614] dark:text-[#F3F4F6] hover:border-[#1D4ED8] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Template JSON</span>
        </button>

        <button
          type="button"
          onClick={() => downloadJson(EXAMPLE_MULTI_PACK_JSON, 'curiosity-example-pack.json')}
          className="min-h-[44px] px-3.5 py-2 rounded-lg border border-[#E4DED2] dark:border-[#273140] text-xs font-medium text-[#171614] dark:text-[#F3F4F6] hover:border-[#1D4ED8] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Example Pack</span>
        </button>

        {manualPackCount > 0 && (
          <button
            type="button"
            onClick={() => {
              onClearImported();
              setLastReport(null);
              onStatusNotice('Removed manual content packs. Built-in library and daily feed remain intact.');
            }}
            className="min-h-[44px] px-3.5 py-2 rounded-lg border border-rose-700/30 text-xs font-medium text-rose-700 dark:text-rose-400 cursor-pointer"
          >
            Remove Manual Packs ({manualPackCount})
          </button>
        )}
      </div>

      {parseError && (
        <div className="p-3.5 rounded-lg border border-rose-700/30 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-800 dark:text-rose-300 flex items-start gap-2">
          <XCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{parseError}</span>
        </div>
      )}

      {preview && (
        <div className="p-4 rounded-xl border border-[#1D4ED8]/35 bg-[#F8F6F1] dark:bg-[#0D1117] space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-[#171614] dark:text-[#F3F4F6]">
                Import Preview: {preview.packName}
              </p>
              <p className="text-xs font-mono tabular-nums text-[#57534E] dark:text-[#9CA3AF]">
                v{preview.version} · {preview.totalSubmitted} submitted · {preview.newDiscoveries.length} new ·{' '}
                {preview.updatedDiscoveries.length} updates
              </p>
            </div>
            <span
              className={`text-xs font-semibold ${
                preview.canCommit
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-700 dark:text-rose-400'
              }`}
            >
              {preview.canCommit ? 'Validation passed' : `${preview.errors.length} blocking issue(s)`}
            </span>
          </div>

          {(preview.newDiscoveries.length > 0 || preview.updatedDiscoveries.length > 0) && (
            <ul className="space-y-1.5 text-xs text-[#171614] dark:text-[#F3F4F6] border-t border-[#E4DED2] dark:border-[#273140] pt-2.5">
              {preview.newDiscoveries.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium">+ {d.title}</span>
                  <span className="font-mono text-[11px] text-[#57534E] dark:text-[#9CA3AF] shrink-0">
                    {d.id} · {d.quizQuestions.length}Q
                  </span>
                </li>
              ))}
              {preview.updatedDiscoveries.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium">↻ Update: {d.title}</span>
                  <span className="font-mono text-[11px] text-[#1D4ED8] dark:text-[#60A5FA] shrink-0">
                    {d.id}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {preview.errors.length > 0 && (
            <ul className="space-y-1 text-xs text-rose-700 dark:text-rose-400 border-t border-rose-700/20 pt-2.5">
              {preview.errors.map((err, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong className="font-mono">{err.field}:</strong> {err.message}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {preview.warnings.length > 0 && (
            <ul className="space-y-1 text-xs text-amber-800 dark:text-amber-300 border-t border-amber-600/20 pt-2.5">
              {preview.warnings.map((warn, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong className="font-mono">{warn.field}:</strong> {warn.message}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            {preview.canCommit && (
              <button
                type="button"
                onClick={handleConfirmImport}
                className="min-h-[42px] px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Confirm Import</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setPreview(null)}
              className="min-h-[42px] px-3.5 py-2 rounded-lg border border-[#E4DED2] dark:border-[#273140] text-xs font-medium text-[#171614] dark:text-[#F3F4F6] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {lastReport && !preview && (
        <div className="p-3 rounded-lg border border-emerald-700/30 bg-emerald-50/70 dark:bg-emerald-950/30 text-xs text-emerald-900 dark:text-emerald-200 flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
          <span>{lastReport}</span>
        </div>
      )}

      <div className="pt-2">
        <button
          type="button"
          onClick={() => setShowSchema((prev) => !prev)}
          aria-expanded={showSchema}
          className="min-h-[38px] inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
        >
          <span>{showSchema ? 'Hide' : 'View'} JSON Content Pack Schema</span>
          {showSchema ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {showSchema && (
          <div className="mt-2.5 rounded-lg border border-[#E4DED2] dark:border-[#273140] bg-[#F8F6F1] dark:bg-[#0D1117] p-3.5 space-y-2">
            {CONTENT_SCHEMA_FIELDS.map((item) => (
              <div key={item.field} className="text-xs flex flex-col sm:flex-row sm:items-baseline gap-0.5 sm:gap-2">
                <span className="font-mono font-semibold text-[#171614] dark:text-[#F3F4F6] shrink-0">
                  {item.field}
                  {item.required ? ' *' : ''}
                </span>
                <span className="text-[#57534E] dark:text-[#9CA3AF]">{item.spec}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
