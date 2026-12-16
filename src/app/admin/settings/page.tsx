'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  DetailRow,
  ErrorText,
  StatusPill,
  SuccessText,
} from '@/components/admin/admin-ui';
import {
  getAdminSettings,
  updateAdminGeneralSettings,
  updateAdminSettings,
} from '@/lib/api/admin';
import { describeApiError } from '@/lib/api/errors';
import type { AdminSettings, DriverDocumentType } from '@/lib/api/types';
import { formatDateTime, formatKobo } from '@/lib/format';
import { ConfigSettingsPanel } from '@/components/admin/config-settings-panel';
import { Skeleton } from '@/components/ui/skeleton';

function bpsToPercent(bps: number) {
  return (bps / 100).toString();
}

function percentToBps(percent: string): number | null {
  const value = Number(percent);
  if (!Number.isFinite(value) || value < 0 || value > 100) return null;
  return Math.round(value * 100);
}

function koboToNaira(kobo: number) {
  return (kobo / 100).toString();
}

function nairaToKobo(naira: string): number | null {
  const value = Number(naira.replace(/,/g, '').trim());
  if (!Number.isFinite(value) || value < 0) return null;
  return Math.round(value * 100);
}

const PROVIDER_CONFIG_KEYS = [
  'ROUTE_PROVIDER',
  'GEOAPIFY_API_KEY',
  'GEOAPIFY_BASE_URL',
  'GEOAPIFY_REQUEST_TIMEOUT_MS',
  'ORS_API_KEY',
  'ORS_BASE_URL',
  'ORS_REQUEST_TIMEOUT_MS',
  'GOOGLE_MAPS_API_KEY',
  'MAX_DETOUR_SECONDS',
] as const;

const DRIVER_DOCUMENT_LABELS: Record<DriverDocumentType, string> = {
  drivers_license: "Driver's licence",
  nin: 'NIN',
  proof_of_address: 'Proof of address',
  guarantor: 'Guarantor letter',
  vehicle_registration: 'Vehicle registration',
  insurance: 'Insurance certificate',
  roadworthiness: 'Roadworthiness certificate',
  vehicle_photo: 'Vehicle photo',
};

const DRIVER_ONLY_DOC_TYPES: DriverDocumentType[] = [
  'drivers_license', 'nin', 'proof_of_address', 'guarantor',
];
const VEHICLE_DOC_TYPES: DriverDocumentType[] = [
  'vehicle_registration', 'insurance', 'roadworthiness', 'vehicle_photo',
];

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [percent, setPercent] = useState('');
  const [thresholdNaira, setThresholdNaira] = useState('');
  const [cashEnabled, setCashEnabled] = useState(false);
  const [requirePhone, setRequirePhone] = useState(false);
  const [requireEmail, setRequireEmail] = useState(false);
  const [tab, setTab] = useState<
    'commission' | 'general' | 'driver' | 'route' | 'config'
  >('commission');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingGeneral, setSavingGeneral] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [requiredDriverDocs, setRequiredDriverDocs] = useState<DriverDocumentType[]>([]);
  const [requiredVehicleDocs, setRequiredVehicleDocs] = useState<DriverDocumentType[]>([]);
  const [savingDriver, setSavingDriver] = useState(false);
  const [driverTabLoading, setDriverTabLoading] = useState(false);

  const apply = useCallback((next: AdminSettings) => {
    setSettings(next);
    setPercent(bpsToPercent(next.commission.platformCommissionBps));
    setThresholdNaira(koboToNaira(next.commission.cashCommissionThresholdKobo));
    setCashEnabled(next.commission.cashPaymentsEnabled);
    setRequirePhone(next.general.requirePhoneVerification);
    setRequireEmail(next.general.requireEmailVerification);
    setRequiredDriverDocs(next.general.requiredDriverDocumentTypes ?? []);
    setRequiredVehicleDocs(next.general.requiredVehicleDocumentTypes ?? []);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      apply(await getAdminSettings());
      setError(null);
    } catch (cause) {
      setError(describeApiError(cause, 'Could not load platform settings.'));
    } finally {
      setLoading(false);
    }
  }, [apply]);

  useEffect(() => {
    void load();
  }, [load]);

  async function save() {
    const bps = percentToBps(percent);
    if (bps === null) {
      setError('Enter a commission rate between 0 and 100 percent.');
      return;
    }
    const thresholdKobo = nairaToKobo(thresholdNaira);
    if (thresholdKobo === null) {
      setError('Enter a non-negative cash commission threshold.');
      return;
    }

    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await updateAdminSettings({
        platformCommissionBps: bps,
        cashCommissionThresholdKobo: thresholdKobo,
        cashPaymentsEnabled: cashEnabled,
      });
      apply(await getAdminSettings());
      setNotice(
        'Commission settings saved. Driver cash-block flags were reconciled.',
      );
    } catch (cause) {
      setError(describeApiError(cause, 'Could not save commission settings.'));
    } finally {
      setSaving(false);
    }
  }

  const commission = settings?.commission;
  const dirty =
    Boolean(commission) &&
    (percentToBps(percent) !== commission!.platformCommissionBps ||
      nairaToKobo(thresholdNaira) !== commission!.cashCommissionThresholdKobo ||
      cashEnabled !== commission!.cashPaymentsEnabled);

  const general = settings?.general;
  const generalDirty =
    Boolean(general) &&
    (requirePhone !== general!.requirePhoneVerification ||
      requireEmail !== general!.requireEmailVerification);

  const savedDriverDocs = settings?.general.requiredDriverDocumentTypes ?? [];
  const savedVehicleDocs = settings?.general.requiredVehicleDocumentTypes ?? [];
  const driverDirty =
    Boolean(settings) &&
    (
      requiredDriverDocs.length !== savedDriverDocs.length ||
      requiredDriverDocs.some((d) => !savedDriverDocs.includes(d)) ||
      requiredVehicleDocs.length !== savedVehicleDocs.length ||
      requiredVehicleDocs.some((d) => !savedVehicleDocs.includes(d))
    );

  async function saveGeneral() {
    setSavingGeneral(true);
    setError(null);
    setNotice(null);
    try {
      await updateAdminGeneralSettings({
        requirePhoneVerification: requirePhone,
        requireEmailVerification: requireEmail,
      });
      apply(await getAdminSettings());
      setNotice(
        'General settings saved. Registration and sign-in now follow these switches.',
      );
    } catch (cause) {
      setError(describeApiError(cause, 'Could not save general settings.'));
    } finally {
      setSavingGeneral(false);
    }
  }

  async function saveDriverVerification() {
    setSavingDriver(true);
    setError(null);
    setNotice(null);
    try {
      await updateAdminGeneralSettings({
        requiredDriverDocumentTypes: requiredDriverDocs,
        requiredVehicleDocumentTypes: requiredVehicleDocs,
      });
      apply(await getAdminSettings());
      setNotice('Driver verification requirements saved.');
    } catch (cause) {
      setError(describeApiError(cause, 'Could not save driver verification settings.'));
    } finally {
      setSavingDriver(false);
    }
  }

  async function loadDriverTab() {
    setDriverTabLoading(true);
    try {
      apply(await getAdminSettings());
      setError(null);
    } catch (cause) {
      setError(describeApiError(cause, 'Could not refresh driver verification settings.'));
    } finally {
      setDriverTabLoading(false);
    }
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1 text-[10px] font-bold uppercase tracking-[1.6px] text-[#a66a24]">
            Admin settings
          </p>
          <h1 className="mb-1 font-display text-3xl font-extrabold tracking-[-1.4px]">
            Platform settings
          </h1>
          <p className="m-0 text-[12px] text-[#857767]">
            {tab === 'commission'
              ? 'Changes apply to new fares immediately and are recorded in the audit log.'
              : tab === 'general'
                ? 'Control whether new accounts must verify a phone number or email address.'
                : tab === 'driver'
                  ? 'Configure which documents drivers must upload before they can be approved.'
                  : tab === 'route'
                    ? 'Select which mapping provider powers route calculations and set its API credentials.'
                    : 'Environment-backed configuration. Secrets stay masked and every change is audited.'}
          </p>
        </div>
        {tab !== 'config' && tab !== 'route' && tab !== 'driver' ? (
          <button
            className="inline-flex min-h-10 items-center justify-center rounded-[11px] border border-[#e8ddcd] bg-white px-4 text-[11px] font-bold text-[#594a3a] transition-colors hover:bg-[#f8f3eb] disabled:opacity-60"
            type="button"
            onClick={() => void load()}
            disabled={loading || saving || savingGeneral}
          >
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
        ) : null}
      </div>

      <div
        className="mb-5 flex flex-wrap gap-1 rounded-2xl border border-[#efe5d7] bg-paper p-1 shadow-[0_8px_24px_rgba(72,48,20,0.05)]"
        role="tablist"
        aria-label="Settings sections"
      >
        {(
          [
            ['commission', 'Commission & cash'],
            ['general', 'General'],
            ['driver', 'Driver verification'],
            ['route', 'Route provider'],
            ['config', 'Config settings'],
          ] as const
        ).map(([id, label]) => {
          const active = tab === id;
          return (
            <button
              key={id}
              className={`rounded-xl px-4 py-2.5 text-[12px] font-bold transition-[background-color,color] duration-200 ${active
                ? 'bg-[#fbf1df] text-orange'
                : 'text-[#594a3a] hover:bg-[#f8f3eb] hover:text-orange'
                }`}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          );
        })}
      </div>

      {tab === 'config' ? (
        <ConfigSettingsPanel />
      ) : tab === 'route' ? (
        <ConfigSettingsPanel
          keys={PROVIDER_CONFIG_KEYS}
          expandAll
          emptyMessage="No route provider keys were returned by the server."
        />
      ) : tab === 'driver' ? (
        <>
          <ErrorText>{error}</ErrorText>
          <SuccessText>{notice}</SuccessText>

          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="m-0 text-[11px] leading-[1.6] text-[#7a6a58]">
              Unchecked documents are still uploadable but not required for driver
              approval. Drivers with missing required documents will be blocked from
              publishing trips.
            </p>
            <button
              className="inline-flex min-h-10 items-center justify-center rounded-[11px] border border-[#e8ddcd] bg-white px-4 text-[11px] font-bold text-[#594a3a] transition-colors hover:bg-[#f8f3eb] disabled:opacity-60"
              type="button"
              onClick={() => void loadDriverTab()}
              disabled={driverTabLoading || savingDriver}
            >
              {driverTabLoading ? 'Refreshing…' : 'Refresh'}
            </button>
          </div>

          {loading && !settings ? (
            <div className="space-y-2 mb-4">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-4 w-64" />
            </div>
          ) : null}

          {settings ? (
            <form
              className="rounded-2xl border border-[#efe5d7] bg-paper p-4 shadow-[0_12px_30px_rgba(72,48,20,0.06)]"
              onSubmit={(event) => {
                event.preventDefault();
                void saveDriverVerification();
              }}
            >
              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <p className="mb-3 mt-0 text-[11px] font-bold uppercase tracking-[1px] text-[#a66a24]">
                    Driver documents
                  </p>
                  {DRIVER_ONLY_DOC_TYPES.map((docType) => (
                    <label
                      key={docType}
                      className="mb-2 flex items-start gap-3 rounded-xl border border-[#ece3d7] bg-[#fffdf8] px-3 py-2.5"
                    >
                      <input
                        className="mt-0.5 h-4 w-4 accent-[#e6a12b]"
                        type="checkbox"
                        checked={requiredDriverDocs.includes(docType)}
                        onChange={(event) => {
                          if (event.target.checked) {
                            setRequiredDriverDocs((prev) => [...prev, docType]);
                          } else {
                            setRequiredDriverDocs((prev) => prev.filter((d) => d !== docType));
                          }
                        }}
                      />
                      <span className="block text-[12px] font-semibold text-[#3b2a1c]">
                        {DRIVER_DOCUMENT_LABELS[docType]}
                      </span>
                    </label>
                  ))}
                </div>

                <div>
                  <p className="mb-3 mt-0 text-[11px] font-bold uppercase tracking-[1px] text-[#a66a24]">
                    Vehicle documents
                  </p>
                  {VEHICLE_DOC_TYPES.map((docType) => (
                    <label
                      key={docType}
                      className="mb-2 flex items-start gap-3 rounded-xl border border-[#ece3d7] bg-[#fffdf8] px-3 py-2.5"
                    >
                      <input
                        className="mt-0.5 h-4 w-4 accent-[#e6a12b]"
                        type="checkbox"
                        checked={requiredVehicleDocs.includes(docType)}
                        onChange={(event) => {
                          if (event.target.checked) {
                            setRequiredVehicleDocs((prev) => [...prev, docType]);
                          } else {
                            setRequiredVehicleDocs((prev) => prev.filter((d) => d !== docType));
                          }
                        }}
                      />
                      <span className="block text-[12px] font-semibold text-[#3b2a1c]">
                        {DRIVER_DOCUMENT_LABELS[docType]}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                <button
                  className="inline-flex min-h-10 items-center justify-center rounded-[11px] bg-amber px-5 text-[12px] font-bold text-[#322112] shadow-[0_6px_16px_rgba(219,144,18,0.16)] transition-colors hover:bg-[#ffc447] disabled:opacity-60"
                  type="submit"
                  disabled={savingDriver || !driverDirty}
                >
                  {savingDriver ? 'Saving…' : 'Save settings'}
                </button>
                <button
                  className="inline-flex min-h-10 items-center justify-center rounded-[11px] border border-[#e8ddcd] px-4 text-[11px] font-semibold text-[#594a3a] disabled:opacity-50"
                  type="button"
                  disabled={savingDriver || !driverDirty}
                  onClick={() => {
                    setRequiredDriverDocs(settings.general.requiredDriverDocumentTypes ?? []);
                    setRequiredVehicleDocs(settings.general.requiredVehicleDocumentTypes ?? []);
                  }}
                >
                  Discard changes
                </button>
                {driverDirty ? (
                  <span className="text-[10px] font-semibold text-[#a9631a]">
                    Unsaved changes
                  </span>
                ) : null}
              </div>
            </form>
          ) : null}
        </>
      ) : tab === 'general' ? (
        <>
          <ErrorText>{error}</ErrorText>
          <SuccessText>{notice}</SuccessText>

          {loading && !settings ? (
            <div className="space-y-2 mb-4">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-4 w-64" />
            </div>
          ) : null}

          {general ? (
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
              <form
                className="rounded-2xl border border-[#efe5d7] bg-paper p-4 shadow-[0_12px_30px_rgba(72,48,20,0.06)]"
                onSubmit={(event) => {
                  event.preventDefault();
                  void saveGeneral();
                }}
              >
                <p className="mb-4 mt-0 text-[11px] leading-[1.6] text-[#7a6a58]">
                  Both switches are off by default. While off, people can
                  register and sign in without entering a phone or email code,
                  and registration takes them straight to their profile
                  dashboard. Turn a switch on once SMS or email delivery is
                  configured.
                </p>

                <label className="mb-3 flex items-start gap-3 rounded-xl border border-[#ece3d7] bg-[#fffdf8] px-3 py-3">
                  <input
                    className="mt-0.5 h-4 w-4 accent-[#e6a12b]"
                    type="checkbox"
                    checked={requirePhone}
                    onChange={(event) => setRequirePhone(event.target.checked)}
                  />
                  <span>
                    <span className="block text-[12px] font-bold text-[#3b2a1c]">
                      Require phone verification
                    </span>
                    <span className="block text-[10px] leading-[1.6] text-[#958777]">
                      New accounts must confirm a 6-digit code sent by SMS before
                      they can register or sign in. Requires Termii SMS to be
                      configured.
                    </span>
                  </span>
                </label>

                <label className="mb-4 flex items-start gap-3 rounded-xl border border-[#ece3d7] bg-[#fffdf8] px-3 py-3">
                  <input
                    className="mt-0.5 h-4 w-4 accent-[#e6a12b]"
                    type="checkbox"
                    checked={requireEmail}
                    onChange={(event) => setRequireEmail(event.target.checked)}
                  />
                  <span>
                    <span className="block text-[12px] font-bold text-[#3b2a1c]">
                      Require email verification
                    </span>
                    <span className="block text-[10px] leading-[1.6] text-[#958777]">
                      Registration requires an email address and a 6-digit code
                      sent by email. Sign-in is blocked until the email is
                      verified. Requires Resend email to be configured.
                    </span>
                  </span>
                </label>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    className="inline-flex min-h-10 items-center justify-center rounded-[11px] bg-amber px-5 text-[12px] font-bold text-[#322112] shadow-[0_6px_16px_rgba(219,144,18,0.16)] transition-colors hover:bg-[#ffc447] disabled:opacity-60"
                    type="submit"
                    disabled={savingGeneral || !generalDirty}
                  >
                    {savingGeneral ? 'Saving…' : 'Save settings'}
                  </button>
                  <button
                    className="inline-flex min-h-10 items-center justify-center rounded-[11px] border border-[#e8ddcd] px-4 text-[11px] font-semibold text-[#594a3a] disabled:opacity-50"
                    type="button"
                    disabled={savingGeneral || !generalDirty}
                    onClick={() => apply(settings!)}
                  >
                    Discard changes
                  </button>
                  {generalDirty ? (
                    <span className="text-[10px] font-semibold text-[#a9631a]">
                      Unsaved changes
                    </span>
                  ) : null}
                </div>
              </form>

              <div className="rounded-2xl border border-[#efe5d7] bg-paper shadow-[0_12px_30px_rgba(72,48,20,0.06)]">
                <div className="border-b border-[#f4ecdf] px-4 py-3">
                  <p className="m-0 text-[9px] font-bold uppercase tracking-[1.2px] text-[#958777]">
                    Current values
                  </p>
                </div>
                <DetailRow label="Phone verification">
                  <StatusPill
                    status={
                      general.requirePhoneVerification ? 'active' : 'deactivated'
                    }
                  >
                    {general.requirePhoneVerification ? 'required' : 'off'}
                  </StatusPill>
                </DetailRow>
                <DetailRow label="Email verification">
                  <StatusPill
                    status={
                      general.requireEmailVerification ? 'active' : 'deactivated'
                    }
                  >
                    {general.requireEmailVerification ? 'required' : 'off'}
                  </StatusPill>
                </DetailRow>
                <DetailRow label="Last change">
                  {formatDateTime(general.updatedAt)}
                </DetailRow>
                <DetailRow label="Changed by">
                  <span className="font-mono text-[10px]">
                    {general.updatedById ?? '—'}
                  </span>
                </DetailRow>
              </div>
            </div>
          ) : null}
        </>
      ) : (
        <>
          <ErrorText>{error}</ErrorText>
          <SuccessText>{notice}</SuccessText>

          {loading && !settings ? (
            <div className="space-y-2 mb-4">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-4 w-64" />
            </div>
          ) : null}

          {commission ? (
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
              <form
                className="rounded-2xl border border-[#efe5d7] bg-paper p-4 shadow-[0_12px_30px_rgba(72,48,20,0.06)]"
                onSubmit={(event) => {
                  event.preventDefault();
                  void save();
                }}
              >
                <div className="mb-4 grid gap-3 sm:grid-cols-2">
                  <label className="block min-w-0">
                    <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[1.2px] text-[#958777]">
                      Platform commission (%)
                    </span>
                    <div className="flex items-center rounded-xl border border-[#ece3d7] bg-[#fffefa] px-3 focus-within:border-[#e6a12b]">
                      <input
                        className="min-w-0 flex-1 border-0 bg-transparent py-2.5 text-[13px] font-semibold text-[#3b2a1c] outline-none"
                        inputMode="decimal"
                        value={percent}
                        onChange={(event) => setPercent(event.target.value)}
                        placeholder="8"
                      />
                      <span className="pl-1 text-[12px] font-bold text-[#958777]">
                        %
                      </span>
                    </div>
                    <span className="mt-1 block text-[10px] text-[#9a8b79]">
                      Basis points stored: {percentToBps(percent) ?? '—'}
                    </span>
                  </label>

                  <label className="block min-w-0">
                    <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[1.2px] text-[#958777]">
                      Cash commission threshold (₦)
                    </span>
                    <div className="flex items-center rounded-xl border border-[#ece3d7] bg-[#fffefa] px-3 focus-within:border-[#e6a12b]">
                      <span className="pr-1 text-[12px] font-bold text-[#958777]">
                        ₦
                      </span>
                      <input
                        className="min-w-0 flex-1 border-0 bg-transparent py-2.5 text-[13px] font-semibold text-[#3b2a1c] outline-none"
                        inputMode="decimal"
                        value={thresholdNaira}
                        onChange={(event) =>
                          setThresholdNaira(event.target.value)
                        }
                        placeholder="5000"
                      />
                    </div>
                    <span className="mt-1 block text-[10px] text-[#9a8b79]">
                      Kobo stored: {nairaToKobo(thresholdNaira) ?? '—'}
                    </span>
                  </label>
                </div>

                <label className="mb-4 flex items-start gap-3 rounded-xl border border-[#ece3d7] bg-[#fffdf8] px-3 py-3">
                  <input
                    className="mt-0.5 h-4 w-4 accent-[#e6a12b]"
                    type="checkbox"
                    checked={cashEnabled}
                    onChange={(event) => setCashEnabled(event.target.checked)}
                  />
                  <span>
                    <span className="block text-[12px] font-bold text-[#3b2a1c]">
                      Cash rides enabled
                    </span>
                    <span className="block text-[10px] leading-[1.6] text-[#958777]">
                      When on, drivers may collect the fare in cash. Commission
                      is then owed on the driver balance and blocked once
                      outstanding commission reaches the threshold.
                    </span>
                  </span>
                </label>

                <div className="mb-4 rounded-xl border border-[#f0e7da] bg-[#fffaf2] px-3 py-2.5 text-[11px] leading-[1.6] text-[#7a6a58]">
                  Cash commission owed becomes blocked at ₦
                  {formatKobo(commission.cashCommissionThresholdKobo).replace(
                    '₦',
                    '',
                  )}{' '}
                  or more. Saving a new threshold re-evaluates every driver
                  balance.
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    className="inline-flex min-h-10 items-center justify-center rounded-[11px] bg-amber px-5 text-[12px] font-bold text-[#322112] shadow-[0_6px_16px_rgba(219,144,18,0.16)] transition-colors hover:bg-[#ffc447] disabled:opacity-60"
                    type="submit"
                    disabled={saving || !dirty}
                  >
                    {saving ? 'Saving…' : 'Save settings'}
                  </button>
                  <button
                    className="inline-flex min-h-10 items-center justify-center rounded-[11px] border border-[#e8ddcd] px-4 text-[11px] font-semibold text-[#594a3a] disabled:opacity-50"
                    type="button"
                    disabled={saving || !dirty}
                    onClick={() => apply(settings!)}
                  >
                    Discard changes
                  </button>
                  {dirty ? (
                    <span className="text-[10px] font-semibold text-[#a9631a]">
                      Unsaved changes
                    </span>
                  ) : null}
                </div>
              </form>

              <div className="rounded-2xl border border-[#efe5d7] bg-paper shadow-[0_12px_30px_rgba(72,48,20,0.06)]">
                <div className="border-b border-[#f4ecdf] px-4 py-3">
                  <p className="m-0 text-[9px] font-bold uppercase tracking-[1.2px] text-[#958777]">
                    Current values
                  </p>
                </div>
                <DetailRow label="Commission">
                  {bpsToPercent(commission.platformCommissionBps)}%
                </DetailRow>
                <DetailRow label="Cash threshold">
                  {formatKobo(commission.cashCommissionThresholdKobo)}
                </DetailRow>
                <DetailRow label="Cash rides">
                  <StatusPill
                    status={
                      commission.cashPaymentsEnabled ? 'active' : 'deactivated'
                    }
                  >
                    {commission.cashPaymentsEnabled ? 'enabled' : 'disabled'}
                  </StatusPill>
                </DetailRow>
                <DetailRow label="Last change">
                  {formatDateTime(commission.updatedAt)}
                </DetailRow>
                <DetailRow label="Changed by">
                  <span className="font-mono text-[10px]">
                    {commission.updatedById ?? '—'}
                  </span>
                </DetailRow>
              </div>
            </div>
          ) : null}

          {settings ? (
            <div className="mt-6 rounded-2xl border border-[#efe5d7] bg-paper shadow-[0_12px_30px_rgba(72,48,20,0.06)]">
              <div className="border-b border-[#f4ecdf] px-4 py-3">
                <p className="m-0 text-[9px] font-bold uppercase tracking-[1.2px] text-[#958777]">
                  Payment capabilities
                </p>
                <p className="m-0 mt-1 text-[11px] text-[#857767]">
                  Set by server environment variables. Read-only from the
                  console.
                </p>
              </div>
              <div className="grid sm:grid-cols-2">
                <DetailRow label="Paystack mock mode">
                  <StatusPill
                    status={
                      settings.capabilities.paystackMockMode
                        ? 'pending'
                        : 'active'
                    }
                  >
                    {settings.capabilities.paystackMockMode ? 'mock' : 'live'}
                  </StatusPill>
                </DetailRow>
                <DetailRow label="Transfers">
                  <StatusPill
                    status={
                      settings.capabilities.paystackTransferEnabled
                        ? 'active'
                        : 'deactivated'
                    }
                  >
                    {settings.capabilities.paystackTransferEnabled
                      ? 'enabled'
                      : 'disabled'}
                  </StatusPill>
                </DetailRow>
                <DetailRow label="Split payments">
                  <StatusPill
                    status={
                      settings.capabilities.paystackSplitEnabled
                        ? 'active'
                        : 'deactivated'
                    }
                  >
                    {settings.capabilities.paystackSplitEnabled
                      ? 'enabled'
                      : 'disabled'}
                  </StatusPill>
                </DetailRow>
                <DetailRow label="Subaccount charge">
                  {settings.capabilities.paystackSubaccountPercentageCharge}%
                </DetailRow>
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
