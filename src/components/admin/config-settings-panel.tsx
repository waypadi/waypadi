'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ErrorText, SuccessText } from '@/components/admin/admin-ui';
import {
  getAdminConfigSettings,
  updateAdminConfigSettings,
} from '@/lib/api/admin';
import { describeApiError } from '@/lib/api/errors';
import type { AdminConfigSetting, AdminConfigSettings } from '@/lib/api/types';
import { formatDateTime } from '@/lib/format';

type TextDrafts = Record<string, string>;
type BoolDrafts = Record<string, boolean>;

type ConfigSettingsPanelProps = {
  /** Restrict the panel to these keys, in their original groups. */
  keys?: readonly string[];
  /** Expand every visible group on first load. */
  expandAll?: boolean;
  /** Empty-state copy when the filter returns nothing. */
  emptyMessage?: string;
};

function textValue(setting: AdminConfigSetting): string {
  if (setting.type === 'string_list') {
    return Array.isArray(setting.value) ? setting.value.join(', ') : '';
  }
  if (setting.type === 'boolean' || setting.type === 'secret') return '';
  return setting.value === null || setting.value === undefined
    ? ''
    : String(setting.value);
}

function initialText(settings: AdminConfigSetting[]): TextDrafts {
  return Object.fromEntries(
    settings
      .filter((setting) => setting.type !== 'boolean' && !setting.secret)
      .map((setting) => [setting.key, textValue(setting)]),
  );
}

function initialBools(settings: AdminConfigSetting[]): BoolDrafts {
  return Object.fromEntries(
    settings
      .filter((setting) => setting.type === 'boolean')
      .map((setting) => [setting.key, Boolean(setting.value)]),
  );
}

function isDirty(
  setting: AdminConfigSetting,
  text: TextDrafts,
  bools: BoolDrafts,
  secrets: TextDrafts,
): boolean {
  if (setting.readOnly) return false;
  if (setting.secret) return (secrets[setting.key] ?? '').trim() !== '';
  if (setting.type === 'boolean') {
    return (bools[setting.key] ?? false) !== Boolean(setting.value);
  }
  return (text[setting.key] ?? '').trim() !== textValue(setting).trim();
}

function draftValue(
  setting: AdminConfigSetting,
  text: TextDrafts,
  bools: BoolDrafts,
  secrets: TextDrafts,
): unknown {
  if (setting.secret) return (secrets[setting.key] ?? '').trim();
  if (setting.type === 'boolean') return Boolean(bools[setting.key]);
  const value = text[setting.key] ?? '';
  if (value.trim() === '') return null;
  return value;
}

function sourceLabel(source: AdminConfigSetting['source']): string {
  if (source === 'database') return 'Console override';
  if (source === 'environment') return 'Environment';
  return 'Default';
}

function sourceTone(source: AdminConfigSetting['source']): string {
  if (source === 'database')
    return 'border-[#e8c98d] bg-[#fff4dd] text-[#8a5a15]';
  if (source === 'environment')
    return 'border-[#cfe3d7] bg-[#eef7f1] text-[#1f5b3e]';
  return 'border-[#ece3d7] bg-[#fbf7f0] text-[#857767]';
}

function readOnlyValue(setting: AdminConfigSetting): string {
  if (setting.secret)
    return setting.configured ? 'Configured (masked)' : 'Not configured';
  if (setting.value === null || setting.value === undefined) return '—';
  if (Array.isArray(setting.value)) return setting.value.join(', ');
  if (typeof setting.value === 'boolean') return setting.value ? 'On' : 'Off';
  return String(setting.value);
}

export function ConfigSettingsPanel({
  keys,
  expandAll = false,
  emptyMessage,
}: ConfigSettingsPanelProps = {}) {
  const [data, setData] = useState<AdminConfigSettings | null>(null);
  const [text, setText] = useState<TextDrafts>({});
  const [bools, setBools] = useState<BoolDrafts>({});
  const [secrets, setSecrets] = useState<TextDrafts>({});
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [restartKeys, setRestartKeys] = useState<string[]>([]);

  const applyView = useCallback(
    (view: AdminConfigSettings, resetOpen = false) => {
      setData(view);
      setText(initialText(view.settings));
      setBools(initialBools(view.settings));
      setSecrets({});
      if (resetOpen) {
        setOpenGroups(
          Object.fromEntries(
            view.groups.map((group, index) => [
              group.id,
              expandAll || index < 2,
            ]),
          ),
        );
      }
    },
    [expandAll],
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      applyView(await getAdminConfigSettings(), true);
      setError(null);
    } catch (cause) {
      setError(
        describeApiError(cause, 'Could not load configuration settings.'),
      );
    } finally {
      setLoading(false);
    }
  }, [applyView]);

  useEffect(() => {
    void load();
  }, [load]);

  const dirtySettings = useMemo(
    () =>
      data?.settings.filter((setting) =>
        isDirty(setting, text, bools, secrets),
      ) ?? [],
    [data, text, bools, secrets],
  );

  async function save() {
    if (!data || dirtySettings.length === 0) return;
    const values: Record<string, unknown> = {};
    for (const setting of dirtySettings) {
      values[setting.key] = draftValue(setting, text, bools, secrets);
    }

    setSaving(true);
    setError(null);
    setNotice(null);
    setRestartKeys([]);
    try {
      const result = await updateAdminConfigSettings({ values });
      applyView(result.view);
      setNotice(
        `Saved ${result.changedKeys.length} configuration ${
          result.changedKeys.length === 1 ? 'value' : 'values'
        }.`,
      );
      setRestartKeys(result.restartRequiredKeys);
    } catch (cause) {
      setError(
        describeApiError(cause, 'Could not save configuration settings.'),
      );
    } finally {
      setSaving(false);
    }
  }

  async function resetSetting(key: string) {
    setSaving(true);
    setError(null);
    setNotice(null);
    setRestartKeys([]);
    try {
      const result = await updateAdminConfigSettings({ reset: [key] });
      applyView(result.view);
      setNotice(`${key} now uses the environment value.`);
    } catch (cause) {
      setError(describeApiError(cause, `Could not reset ${key}.`));
    } finally {
      setSaving(false);
    }
  }

  const groups = useMemo(() => {
    if (!data) return [];
    const needle = query.trim().toLowerCase();
    const allowed = keys ? new Set(keys) : null;
    return data.groups
      .map((group) => ({
        ...group,
        settings: data.settings.filter(
          (setting) =>
            setting.group === group.id &&
            (!allowed || allowed.has(setting.key)) &&
            (!needle ||
              setting.key.toLowerCase().includes(needle) ||
              setting.label.toLowerCase().includes(needle) ||
              setting.description.toLowerCase().includes(needle)),
        ),
      }))
      .filter((group) => group.settings.length > 0);
  }, [data, keys, query]);

  return (
    <div>
      <div className="mb-4 rounded-2xl border border-[#efe5d7] bg-[#fffaf2] px-4 py-3">
        <p className="m-0 text-[11px] leading-[1.7] text-[#7a6a58]">
          These values override the server environment in the database. Secret
          values are write-only — the API never returns them to this page.
          Settings marked <strong>restart required</strong> are stored now but
          need an API restart before every component picks them up.
        </p>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input
          className="min-h-10 min-w-[220px] flex-1 rounded-[11px] border border-[#e8ddcd] bg-white px-3 text-[12px] text-[#3b2a1c] outline-none focus:border-[#e6a12b]"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search keys, labels or descriptions"
          aria-label="Search configuration settings"
        />
        <button
          className="inline-flex min-h-10 items-center justify-center rounded-[11px] border border-[#e8ddcd] bg-white px-4 text-[11px] font-bold text-[#594a3a] transition-colors hover:bg-[#f8f3eb] disabled:opacity-60"
          type="button"
          onClick={() => void load()}
          disabled={loading || saving}
        >
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
        <button
          className="inline-flex min-h-10 items-center justify-center rounded-[11px] bg-amber px-5 text-[12px] font-bold text-[#322112] shadow-[0_6px_16px_rgba(219,144,18,0.16)] transition-colors hover:bg-[#ffc447] disabled:opacity-60"
          type="button"
          onClick={() => void save()}
          disabled={saving || dirtySettings.length === 0}
        >
          {saving
            ? 'Saving…'
            : dirtySettings.length > 0
              ? `Save ${dirtySettings.length} change${
                  dirtySettings.length === 1 ? '' : 's'
                }`
              : 'Save changes'}
        </button>
      </div>

      <ErrorText>{error}</ErrorText>
      <SuccessText>{notice}</SuccessText>
      {restartKeys.length > 0 ? (
        <p className="mb-3 rounded-xl border border-[#f0d7a6] bg-[#fff7e6] px-3 py-2 text-[11px] font-semibold text-[#8a5a15]">
          Restart the API to apply: {restartKeys.join(', ')}.
        </p>
      ) : null}

      {data ? (
        <p className="mb-3 text-[10px] text-[#9a8b79]">
          Last console change:{' '}
          {data.updatedAt ? formatDateTime(data.updatedAt) : 'never'}
          {data.updatedById ? ` · ${data.updatedById}` : ''}
        </p>
      ) : null}

      {loading && !data ? (
        <p className="text-[12px] text-[#857767]">Loading configuration…</p>
      ) : null}

      <div className="grid gap-3">
        {groups.map((group) => {
          const open = Boolean(openGroups[group.id]) || Boolean(query.trim());
          return (
            <section
              key={group.id}
              className="overflow-hidden rounded-2xl border border-[#efe5d7] bg-paper shadow-[0_10px_30px_rgba(72,48,20,0.05)]"
            >
              <button
                className="flex w-full items-center justify-between gap-3 border-b border-[#f4ecdf] px-4 py-3 text-left"
                type="button"
                aria-expanded={open}
                onClick={() =>
                  setOpenGroups((current) => ({
                    ...current,
                    [group.id]: !open,
                  }))
                }
              >
                <span>
                  <span className="block text-[12px] font-bold text-[#3b2a1c]">
                    {group.label}
                  </span>
                  <span className="mt-0.5 block text-[10px] text-[#958777]">
                    {group.description}
                  </span>
                </span>
                <span className="flex flex-none items-center gap-2">
                  <span className="rounded-full border border-[#ece3d7] bg-[#fbf7f0] px-2 py-0.5 text-[9px] font-bold text-[#857767]">
                    {group.settings.length}
                  </span>
                  <span className="text-[12px] text-[#958777]">
                    {open ? '−' : '+'}
                  </span>
                </span>
              </button>

              {open ? (
                <div>
                  {group.settings.map((setting) => {
                    const dirty = isDirty(setting, text, bools, secrets);
                    return (
                      <div
                        key={setting.key}
                        className={`grid gap-3 border-b border-[#f4ecdf] px-4 py-3 last:border-b-0 lg:grid-cols-[minmax(0,1fr)_minmax(220px,320px)] ${
                          dirty ? 'bg-[#fffdf6]' : ''
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[12px] font-bold text-[#3b2a1c]">
                              {setting.label}
                            </span>
                            <code className="rounded bg-[#f4ecdf] px-1.5 py-0.5 text-[9px] font-semibold text-[#7a6a58]">
                              {setting.key}
                            </code>
                            <span
                              className={`rounded-full border px-1.5 py-0.5 text-[9px] font-bold ${sourceTone(
                                setting.source,
                              )}`}
                            >
                              {sourceLabel(setting.source)}
                            </span>
                            {setting.restartRequired ? (
                              <span className="rounded-full border border-[#efd3c9] bg-[#fff1ec] px-1.5 py-0.5 text-[9px] font-bold text-[#a53b2e]">
                                restart required
                              </span>
                            ) : null}
                            {setting.readOnly ? (
                              <span className="rounded-full border border-[#ece3d7] bg-[#fbf7f0] px-1.5 py-0.5 text-[9px] font-bold text-[#857767]">
                                read-only
                              </span>
                            ) : null}
                            {dirty ? (
                              <span className="text-[9px] font-bold text-[#a9631a]">
                                unsaved
                              </span>
                            ) : null}
                          </div>
                          <p className="mb-0 mt-1 text-[10px] leading-[1.6] text-[#958777]">
                            {setting.description}
                          </p>
                          {setting.source === 'database' &&
                          !setting.readOnly ? (
                            <button
                              className="mt-1 text-[10px] font-bold text-[#a9631a] underline decoration-dotted underline-offset-2 disabled:opacity-50"
                              type="button"
                              disabled={saving}
                              onClick={() => void resetSetting(setting.key)}
                            >
                              Use environment value
                            </button>
                          ) : null}
                        </div>

                        <div className="min-w-0">
                          {setting.readOnly ? (
                            <div className="rounded-xl border border-[#ece3d7] bg-[#fbf7f0] px-3 py-2.5 text-[12px] font-semibold text-[#594a3a]">
                              {readOnlyValue(setting)}
                            </div>
                          ) : setting.secret ? (
                            <div>
                              <div className="mb-1 text-[10px] text-[#958777]">
                                {setting.configured
                                  ? 'Configured — enter a replacement to rotate it.'
                                  : 'Not configured.'}
                              </div>
                              <input
                                className="w-full rounded-xl border border-[#ece3d7] bg-[#fffefa] px-3 py-2.5 text-[12px] text-[#3b2a1c] outline-none focus:border-[#e6a12b]"
                                type="password"
                                autoComplete="new-password"
                                value={secrets[setting.key] ?? ''}
                                onChange={(event) =>
                                  setSecrets((current) => ({
                                    ...current,
                                    [setting.key]: event.target.value,
                                  }))
                                }
                                placeholder={
                                  setting.configured
                                    ? 'Enter replacement value'
                                    : 'Enter value'
                                }
                                aria-label={`${setting.label} replacement`}
                              />
                            </div>
                          ) : setting.type === 'boolean' ? (
                            <label className="flex items-center gap-2 rounded-xl border border-[#ece3d7] bg-[#fffefa] px-3 py-2.5">
                              <input
                                className="h-4 w-4 accent-[#e6a12b]"
                                type="checkbox"
                                checked={Boolean(bools[setting.key])}
                                onChange={(event) =>
                                  setBools((current) => ({
                                    ...current,
                                    [setting.key]: event.target.checked,
                                  }))
                                }
                              />
                              <span className="text-[12px] font-semibold text-[#3b2a1c]">
                                {bools[setting.key] ? 'On' : 'Off'}
                              </span>
                            </label>
                          ) : setting.type === 'enum' ? (
                            <select
                              className="w-full rounded-xl border border-[#ece3d7] bg-[#fffefa] px-3 py-2.5 text-[12px] font-semibold text-[#3b2a1c] outline-none focus:border-[#e6a12b]"
                              value={text[setting.key] ?? ''}
                              onChange={(event) =>
                                setText((current) => ({
                                  ...current,
                                  [setting.key]: event.target.value,
                                }))
                              }
                              aria-label={setting.label}
                            >
                              {(setting.choices ?? []).map((choice) => (
                                <option key={choice} value={choice}>
                                  {choice}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              className="w-full rounded-xl border border-[#ece3d7] bg-[#fffefa] px-3 py-2.5 text-[12px] text-[#3b2a1c] outline-none focus:border-[#e6a12b]"
                              type={
                                setting.type === 'integer' ||
                                setting.type === 'decimal'
                                  ? 'number'
                                  : 'text'
                              }
                              inputMode={
                                setting.type === 'integer'
                                  ? 'numeric'
                                  : setting.type === 'decimal'
                                    ? 'decimal'
                                    : undefined
                              }
                              min={setting.min}
                              max={setting.max}
                              value={text[setting.key] ?? ''}
                              onChange={(event) =>
                                setText((current) => ({
                                  ...current,
                                  [setting.key]: event.target.value,
                                }))
                              }
                              placeholder={
                                setting.type === 'string_list'
                                  ? 'value-one, value-two'
                                  : undefined
                              }
                              aria-label={setting.label}
                            />
                          )}
                          {setting.type === 'string_list' ? (
                            <p className="mb-0 mt-1 text-[9px] text-[#9a8b79]">
                              Separate values with commas.
                            </p>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </section>
          );
        })}
      </div>

      {!loading && data && groups.length === 0 ? (
        <p className="rounded-2xl border border-[#efe5d7] bg-paper px-4 py-6 text-center text-[12px] text-[#857767]">
          {emptyMessage ?? `No configuration keys match “${query}”.`}
        </p>
      ) : null}
    </div>
  );
}
