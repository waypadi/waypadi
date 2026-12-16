'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth/auth-provider';
import { DocumentUpload } from '@/components/driver/document-upload';
import { EmptyState } from '@/components/ui/empty-state';
import { Field, TextInput } from '@/components/ui/field';
import { PageHeader } from '@/components/ui/page-header';
import { Pill } from '@/components/ui/pill';
import { PageShell, cardClass } from '@/components/ui/surface';
import {
  addVehicle,
  applyAsDriver,
  deleteDocument,
  getDriverEligibility,
  getDriverProfile,
  getDriverVerificationHistory,
  updateDriverProfile,
  type DriverApplicationInput,
  type VehicleInput,
} from '@/lib/api/drivers';
import { getAdminSettings } from '@/lib/api/admin';
import type {
  DriverDocument,
  DriverDocumentType,
  DriverEligibility,
  DriverProfile,
  Vehicle,
  VerificationEvent,
} from '@/lib/api/types';
import { formatDate, formatDateTime } from '@/lib/format';

type Tone = 'amber' | 'green' | 'muted' | 'red';

const driverStatusTone: Record<string, Tone> = {
  not_started: 'muted',
  pending: 'amber',
  approved: 'green',
  rejected: 'red',
  suspended: 'red',
};

const documentStatusTone: Record<string, Tone> = {
  pending: 'amber',
  approved: 'green',
  rejected: 'red',
  expired: 'muted',
};

const documentTypeLabels: Record<DriverDocumentType, string> = {
  drivers_license: "Driver's licence",
  nin: 'NIN',
  proof_of_address: 'Proof of address',
  guarantor: 'Guarantor',
  vehicle_registration: 'Vehicle registration',
  insurance: 'Insurance',
  roadworthiness: 'Roadworthiness',
  vehicle_photo: 'Vehicle photo',
};

const driverDocumentOptions = (
  ['drivers_license', 'nin', 'proof_of_address', 'guarantor'] as const
).map((value) => ({ value, label: documentTypeLabels[value] }));

const vehicleDocumentOptions = (
  ['vehicle_registration', 'insurance', 'roadworthiness', 'vehicle_photo'] as const
).map((value) => ({ value, label: documentTypeLabels[value] }));

const eligibilityReasonLabels: Record<string, string> = {
  DRIVER_PROFILE_NOT_FOUND: 'Start your driver application.',
  DRIVER_NOT_APPROVED: 'Your application is still under review or was rejected.',
  ACCOUNT_INACTIVE: 'Your account is not active.',
  DRIVER_LICENSE_EXPIRED: 'Your licence has expired — update it.',
  DRIVER_DOCUMENTS_INCOMPLETE:
    'Required documents are missing or have not been approved.',
  VEHICLE_NOT_ELIGIBLE: 'That vehicle is not approved.',
  NO_APPROVED_VEHICLE: 'Add a vehicle and get it approved.',
};

const actionLabels: Record<string, string> = {
  driver_applied: 'Application submitted',
  driver_updated: 'Details updated',
  document_submitted: 'Document uploaded',
  document_deleted: 'Document removed',
  document_approved: 'Document approved',
  document_rejected: 'Document rejected',
  vehicle_added: 'Vehicle added',
  vehicle_updated: 'Vehicle updated',
  vehicle_approved: 'Vehicle approved',
  vehicle_rejected: 'Vehicle rejected',
  vehicle_suspended: 'Vehicle suspended',
  driver_approved: 'Driver approved',
  driver_rejected: 'Driver rejected',
  driver_suspended: 'Driver suspended',
};

function labelForAction(action: string) {
  return (
    actionLabels[action] ??
    action.replaceAll('_', ' ').replace(/^\w/, (char) => char.toUpperCase())
  );
}

function FieldRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="m-0 text-[9px] font-bold uppercase tracking-[1px] text-[#b3a593]">
        {label}
      </dt>
      <dd className="m-0 font-semibold text-[#594a3a]">{value}</dd>
    </div>
  );
}

function DocumentList({
  documents,
  onDelete,
  busyId,
  requiredTypes,
}: {
  documents: DriverDocument[];
  onDelete: (documentId: string) => void;
  busyId: string | null;
  requiredTypes?: DriverDocumentType[];
}) {
  if (documents.length === 0) {
    return (
      <p className="mb-0 mt-3 text-[11px] text-[#918373]">
        No documents uploaded yet.
      </p>
    );
  }

  return (
    <ul className="m-0 mt-3 grid list-none gap-2 p-0">
      {documents.map((document) => (
        <li
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#f0e7da] bg-[#fffdf8] px-3 py-2.5"
          key={document.id}
        >
          <div className="min-w-0">
            <p className="m-0 text-[11px] font-bold text-[#3b2a1c]">
              {documentTypeLabels[document.type]}
            </p>
            <p className="m-0 mt-0.5 text-[10px] text-[#918373]">
              Uploaded {formatDate(document.createdAt)}
              {document.expiresAt ? ` · expires ${formatDate(document.expiresAt)}` : ''}
            </p>
            {requiredTypes?.includes(document.type) && document.status !== 'approved' ? (
              <span className="inline-flex items-center rounded-full bg-[#fff3d6] px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.8px] text-[#a66a24]">
                Required
              </span>
            ) : null}
            {document.rejectionReason ? (
              <p className="m-0 mt-1 text-[10px] font-semibold text-[#a53b2e]">
                {document.rejectionReason}
              </p>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <Pill tone={documentStatusTone[document.status] ?? 'muted'}>
              {document.status}
            </Pill>
            {document.status === 'pending' ? (
              <button
                className="inline-flex min-h-8 items-center justify-center rounded-[9px] border border-[#efd3c9] bg-transparent px-2.5 text-[10px] font-bold text-[#a53b2e] transition-colors hover:bg-[#fff4ef] disabled:opacity-60"
                type="button"
                onClick={() => onDelete(document.id)}
                disabled={busyId === document.id}
              >
                {busyId === document.id ? 'Removing…' : 'Remove'}
              </button>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}

function ApplicationForm({
  mode,
  initial,
  onSubmit,
}: {
  mode: 'apply' | 'edit';
  initial?: DriverProfile;
  onSubmit: (input: DriverApplicationInput) => Promise<void>;
}) {
  const [licenseNumber, setLicenseNumber] = useState(
    initial?.licenseNumber ?? '',
  );
  const [licenseExpiry, setLicenseExpiry] = useState(
    initial?.licenseExpiry ? initial.licenseExpiry.slice(0, 10) : '',
  );
  const [yearsExperience, setYearsExperience] = useState(
    initial?.yearsExperience === null || initial?.yearsExperience === undefined
      ? ''
      : String(initial.yearsExperience),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsedYears = yearsExperience === '' ? undefined : Number(yearsExperience);
    if (
      parsedYears !== undefined &&
      (!Number.isInteger(parsedYears) || parsedYears < 0 || parsedYears > 80)
    ) {
      setError('Years of experience must be a whole number between 0 and 80.');
      return;
    }

    setBusy(true);
    setError(null);
    setDone(false);
    try {
      await onSubmit({
        licenseNumber: licenseNumber.trim(),
        licenseExpiry,
        ...(parsedYears === undefined ? {} : { yearsExperience: parsedYears }),
      });
      setDone(true);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Could not save your driver details',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="mt-4" onSubmit={handleSubmit}>
      <div className="grid gap-3 min-[720px]:grid-cols-3">
        <Field label="Licence number" hint="3–64 characters">
          <TextInput
            value={licenseNumber}
            onChange={(event) => setLicenseNumber(event.target.value)}
            minLength={3}
            maxLength={64}
            placeholder="LAG-DRV-123456"
            required
          />
        </Field>
        <Field label="Licence expiry">
          <TextInput
            type="date"
            value={licenseExpiry}
            onChange={(event) => setLicenseExpiry(event.target.value)}
            required
          />
        </Field>
        <Field label="Years of experience" hint="Optional">
          <TextInput
            type="number"
            min={0}
            max={80}
            value={yearsExperience}
            onChange={(event) => setYearsExperience(event.target.value)}
            placeholder="5"
          />
        </Field>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          className="inline-flex min-h-10 items-center justify-center rounded-[11px] bg-amber px-4 text-[11px] font-bold text-[#322112] transition-colors hover:bg-[#ffc447] disabled:cursor-not-allowed disabled:opacity-60"
          type="submit"
          disabled={busy}
        >
          {busy
            ? 'Saving…'
            : mode === 'apply'
              ? 'Submit application'
              : 'Save driver details'}
        </button>
        {done ? (
          <span className="text-[11px] font-semibold text-[#256b4b]" role="status">
            Saved.
          </span>
        ) : null}
      </div>

      {error ? (
        <p className="mb-0 mt-3 text-[11px] font-semibold text-[#a53b2e]" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}

function VehicleForm({ onSubmit }: { onSubmit: (input: VehicleInput) => Promise<void> }) {
  const currentYear = new Date().getFullYear();
  const [form, setForm] = useState({
    make: '',
    model: '',
    year: String(currentYear),
    color: '',
    plateNumber: '',
    seatCapacity: '4',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  function update(key: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const year = Number(form.year);
    const seatCapacity = Number(form.seatCapacity);
    if (!Number.isInteger(year) || year < 1980 || year > currentYear + 1) {
      setError(`Year must be between 1980 and ${currentYear + 1}.`);
      return;
    }
    if (!Number.isInteger(seatCapacity) || seatCapacity < 1 || seatCapacity > 20) {
      setError('Seat capacity must be between 1 and 20.');
      return;
    }

    setBusy(true);
    setError(null);
    setDone(false);
    try {
      await onSubmit({
        make: form.make.trim(),
        model: form.model.trim(),
        year,
        color: form.color.trim(),
        plateNumber: form.plateNumber.trim().toUpperCase(),
        seatCapacity,
      });
      setForm({
        make: '',
        model: '',
        year: String(currentYear),
        color: '',
        plateNumber: '',
        seatCapacity: '4',
      });
      setDone(true);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Could not add that vehicle',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="mt-4 rounded-xl border border-[#f0e7da] bg-[#fffdf8] p-4"
      onSubmit={handleSubmit}
    >
      <p className="m-0 mb-3 text-[11px] font-bold text-[#3b2a1c]">
        Add a vehicle
      </p>
      <div className="grid gap-3 min-[720px]:grid-cols-3">
        <Field label="Make">
          <TextInput
            value={form.make}
            onChange={(event) => update('make', event.target.value)}
            maxLength={60}
            placeholder="Toyota"
            required
          />
        </Field>
        <Field label="Model">
          <TextInput
            value={form.model}
            onChange={(event) => update('model', event.target.value)}
            maxLength={60}
            placeholder="Corolla"
            required
          />
        </Field>
        <Field label="Year">
          <TextInput
            type="number"
            min={1980}
            max={currentYear + 1}
            value={form.year}
            onChange={(event) => update('year', event.target.value)}
            required
          />
        </Field>
        <Field label="Colour">
          <TextInput
            value={form.color}
            onChange={(event) => update('color', event.target.value)}
            maxLength={40}
            placeholder="Silver"
            required
          />
        </Field>
        <Field label="Plate number">
          <TextInput
            value={form.plateNumber}
            onChange={(event) => update('plateNumber', event.target.value)}
            maxLength={20}
            placeholder="LSD 123 AB"
            required
          />
        </Field>
        <Field label="Seat capacity" hint="1–20 seats">
          <TextInput
            type="number"
            min={1}
            max={20}
            value={form.seatCapacity}
            onChange={(event) => update('seatCapacity', event.target.value)}
            required
          />
        </Field>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          className="inline-flex min-h-10 items-center justify-center rounded-[11px] bg-amber px-4 text-[11px] font-bold text-[#322112] transition-colors hover:bg-[#ffc447] disabled:cursor-not-allowed disabled:opacity-60"
          type="submit"
          disabled={busy}
        >
          {busy ? 'Adding…' : 'Add vehicle'}
        </button>
        {done ? (
          <span className="text-[11px] font-semibold text-[#256b4b]" role="status">
            Vehicle added. Upload its documents below.
          </span>
        ) : null}
      </div>

      {error ? (
        <p className="mb-0 mt-3 text-[11px] font-semibold text-[#a53b2e]" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}

function VehicleCard({
  vehicle,
  onUploaded,
  onDeleteDocument,
  busyId,
  requiredVehicleDocTypes,
}: {
  vehicle: Vehicle;
  onUploaded: () => void | Promise<void>;
  onDeleteDocument: (documentId: string) => void;
  busyId: string | null;
  requiredVehicleDocTypes: DriverDocumentType[];
}) {
  return (
    <li className={`${cardClass} p-5`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="m-0 font-display text-[16px] font-bold tracking-[-0.4px] text-[#33251a]">
            {vehicle.make} {vehicle.model}{' '}
            <span className="text-[#b8a78f]">· {vehicle.year}</span>
          </h3>
          <p className="mb-0 mt-1 text-[10px] font-semibold uppercase tracking-[0.8px] text-[#b3a593]">
            {vehicle.plateNumber} · {vehicle.color} · {vehicle.seatCapacity} seats
          </p>
        </div>
        <Pill tone={driverStatusTone[vehicle.status] ?? 'muted'}>
          {vehicle.status}
        </Pill>
      </div>

      {vehicle.rejectionReason ? (
        <p className="mb-0 mt-3 rounded-lg bg-[#fff4ef] px-3 py-2 text-[10px] font-semibold text-[#a53b2e]">
          {vehicle.rejectionReason}
        </p>
      ) : null}
      {vehicle.suspensionReason ? (
        <p className="mb-0 mt-3 rounded-lg bg-[#fff4ef] px-3 py-2 text-[10px] font-semibold text-[#a53b2e]">
          {vehicle.suspensionReason}
        </p>
      ) : null}

      <DocumentList
        documents={vehicle.documents ?? []}
        onDelete={onDeleteDocument}
        busyId={busyId}
        requiredTypes={requiredVehicleDocTypes}
      />

      <DocumentUpload
        vehicleId={vehicle.id}
        options={vehicleDocumentOptions}
        onUploaded={onUploaded}
      />
    </li>
  );
}

export function DriverHub() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [profile, setProfile] = useState<DriverProfile | null>(null);
  const [eligibility, setEligibility] = useState<DriverEligibility | null>(null);
  const [history, setHistory] = useState<VerificationEvent[]>([]);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [requiredDriverDocTypes, setRequiredDriverDocTypes] = useState<DriverDocumentType[]>([]);
  const [requiredVehicleDocTypes, setRequiredVehicleDocTypes] = useState<DriverDocumentType[]>([]);

  useEffect(() => {
    if (!loading && !user) router.replace('/login?next=/driver');
  }, [loading, user, router]);

  const load = useCallback(async () => {
    if (!user) return;
    setFetching(true);
    setError(null);
    try {
      const [nextProfile, nextEligibility] = await Promise.all([
        getDriverProfile(),
        getDriverEligibility(),
      ]);
      setProfile(nextProfile);
      setEligibility(nextEligibility);

      if (nextProfile) {
        setHistory(await getDriverVerificationHistory());
      } else {
        setHistory([]);
      }
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'Could not load your driver profile',
      );
    } finally {
      setFetching(false);
    }

    try {
      const adminSettings = await getAdminSettings();
      setRequiredDriverDocTypes(adminSettings.general.requiredDriverDocumentTypes ?? []);
      setRequiredVehicleDocTypes(adminSettings.general.requiredVehicleDocumentTypes ?? []);
    } catch {
      // admin settings not available for this user — fall back to no required docs
      setRequiredDriverDocTypes([]);
      setRequiredVehicleDocTypes([]);
    }
  }, [user]);

  useEffect(() => {
    if (user) void load();
  }, [user, load]);

  async function handleApply(input: DriverApplicationInput) {
    await applyAsDriver(input);
    setEditing(false);
    await load();
  }

  async function handleUpdate(input: DriverApplicationInput) {
    await updateDriverProfile(input);
    setEditing(false);
    await load();
  }

  async function handleAddVehicle(input: VehicleInput) {
    await addVehicle(input);
    await load();
  }

  async function handleDeleteDocument(documentId: string) {
    setBusyId(documentId);
    setError(null);
    try {
      await deleteDocument(documentId);
      await load();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : 'Could not remove that document',
      );
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return (
      <PageShell>
        <div className={`${cardClass} p-6 text-[12px] text-[#918373]`}>
          Checking your driver profile…
        </div>
      </PageShell>
    );
  }

  if (!user) {
    return (
      <PageShell>
        <PageHeader
          eyebrow="Driver"
          title="Drive with WayPadi"
          description="Sign in to apply as a driver, manage your vehicles, and upload verification documents."
        />
        <EmptyState
          title="Sign in to continue"
          description="Your driver application is tied to your WayPadi account."
          action={{ href: '/login?next=/driver', label: 'Log in' }}
        />
      </PageShell>
    );
  }

  const canEditProfile =
    !profile || ['not_started', 'pending', 'rejected'].includes(profile.status);
  const canUpload = profile?.status !== 'suspended';

  return (
    <PageShell>
      <PageHeader
        eyebrow="Driver"
        title={profile ? 'Driver hub' : 'Drive with WayPadi'}
        description={
          profile
            ? 'Track your verification, keep documents current, and manage the vehicles you drive.'
            : 'Apply once, upload your documents, and add a vehicle to start accepting bookings.'
        }
        actions={
          profile ? (
            <div className="flex gap-2">
              <Link
                className="inline-flex min-h-10 items-center justify-center rounded-[11px] border border-[#e8e0d5] bg-transparent px-4 text-[11px] font-bold text-[#6f604f] transition-colors hover:border-[#d9c9b3] hover:text-[#4a3726]"
                href="/bookings"
              >
                Driver bookings
              </Link>
              <Link
                className="inline-flex min-h-10 items-center justify-center rounded-[11px] border border-[#e8e0d5] bg-transparent px-4 text-[11px] font-bold text-[#6f604f] transition-colors hover:border-[#d9c9b3] hover:text-[#4a3726]"
                href="/driver/earnings"
              >
                Earnings
              </Link>
            </div>
          ) : null
        }
      />

      {error ? (
        <p className="mb-4 rounded-xl border border-[#efd3c9] bg-[#fff4ef] px-4 py-3 text-[12px] font-semibold text-[#a53b2e]" role="alert">
          {error}
        </p>
      ) : null}

      {fetching ? (
        <div className={`${cardClass} p-6 text-[12px] text-[#918373]`}>
          Loading your driver profile…
        </div>
      ) : !profile ? (
        <div className="grid gap-4 min-[900px]:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className={`${cardClass} p-6`}>
            <h2 className="m-0 font-display text-[18px] font-bold tracking-[-0.6px] text-[#33251a]">
              Driver application
            </h2>
            <p className="mb-0 mt-1 text-[11px] leading-[1.7] text-[#918373]">
              Use the licence details exactly as they appear on your driver&apos;s
              licence. Your licence must not be expired.
            </p>
            <ApplicationForm mode="apply" onSubmit={handleApply} />
          </div>

          <div className={`${cardClass} p-6`}>
            <h2 className="m-0 font-display text-[16px] font-bold tracking-[-0.4px] text-[#33251a]">
              What you&apos;ll need
            </h2>
            <ul className="m-0 mt-3 grid list-none gap-2 p-0 text-[11px] leading-[1.6] text-[#786b5d]">
              {[
                "A valid driver's licence",
                'NIN, proof of address, and a guarantor document',
                'A vehicle with registration, insurance, roadworthiness, and a photo',
                'Admin review of every document and vehicle',
              ].map((item) => (
                <li className="flex gap-2" key={item}>
                  <span className="text-[#c88a2d]" aria-hidden="true">
                    •
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <p className="mb-0 mt-4 rounded-xl bg-[#fff7e9] px-3 py-2 text-[10px] leading-[1.6] text-[#8a5a1c]">
              Documents upload privately. They are only visible to you and the
              WayPadi verification team.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid gap-4">
          <div className={`${cardClass} p-6`}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Pill tone={driverStatusTone[profile.status] ?? 'muted'}>
                    {profile.status.replaceAll('_', ' ')}
                  </Pill>
                  <Pill tone={eligibility?.canAcceptBookings ? 'green' : 'muted'}>
                    {eligibility?.canAcceptBookings
                      ? 'Accepting bookings'
                      : 'Not accepting bookings'}
                  </Pill>
                </div>
                <h2 className="m-0 mt-3 font-display text-[18px] font-bold tracking-[-0.6px] text-[#33251a]">
                  Application details
                </h2>
                <p className="mb-0 mt-1 text-[11px] text-[#918373]">
                  Submitted {formatDateTime(profile.submittedAt)}
                  {profile.approvedAt
                    ? ` · approved ${formatDate(profile.approvedAt)}`
                    : ''}
                </p>
              </div>

              {canEditProfile ? (
                <button
                  className="inline-flex min-h-9 items-center justify-center rounded-[10px] border border-[#e8e0d5] bg-transparent px-3 text-[10px] font-bold text-[#6f604f] transition-colors hover:border-[#d9c9b3] hover:text-[#4a3726]"
                  type="button"
                  onClick={() => setEditing((current) => !current)}
                >
                  {editing ? 'Close editor' : 'Edit details'}
                </button>
              ) : null}
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-x-5 gap-y-2 text-[11px] max-[560px]:grid-cols-1">
              <FieldRow label="Licence number" value={profile.licenseNumber} />
              <FieldRow label="Licence expiry" value={formatDate(profile.licenseExpiry)} />
              <FieldRow
                label="Experience"
                value={
                  profile.yearsExperience === null
                    ? '—'
                    : `${profile.yearsExperience} years`
                }
              />
              <FieldRow
                label="Vehicles"
                value={String(profile.vehicles.length)}
              />
            </dl>

            {profile.rejectionReason ? (
              <p className="mb-0 mt-4 rounded-xl border border-[#efd3c9] bg-[#fff4ef] px-3 py-2 text-[11px] font-semibold text-[#a53b2e]">
                Rejected: {profile.rejectionReason}
              </p>
            ) : null}
            {profile.suspensionReason ? (
              <p className="mb-0 mt-4 rounded-xl border border-[#efd3c9] bg-[#fff4ef] px-3 py-2 text-[11px] font-semibold text-[#a53b2e]">
                Suspended: {profile.suspensionReason}
              </p>
            ) : null}

            {eligibility && eligibility.reasons.length > 0 ? (
              <div className="mt-4 rounded-xl border border-[#efdcbf] bg-[#fff7e9] px-3 py-2.5">
                <p className="m-0 text-[10px] font-bold uppercase tracking-[0.8px] text-[#a9631a]">
                  What still needs attention
                </p>
                <ul className="m-0 mt-1.5 grid list-none gap-1 p-0 text-[11px] leading-[1.6] text-[#8a5a1c]">
                  {eligibility.reasons.map((reason) => (
                    <li key={reason}>
                      {eligibilityReasonLabels[reason] ?? reason.replaceAll('_', ' ')}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {(() => {
              const allDocs: DriverDocument[] = [
                ...profile.documents,
                ...profile.vehicles.flatMap((v) => v.documents ?? []),
              ];
              const approvedTypes = new Set(allDocs.filter((d) => d.status === 'approved').map((d) => d.type));
              const missingRequired = [
                ...requiredDriverDocTypes.filter((t) => !approvedTypes.has(t)),
                ...requiredVehicleDocTypes.filter((t) => !approvedTypes.has(t)),
              ];
              return missingRequired.length > 0 ? (
                <div className="mt-3 rounded-xl border border-[#efdcbf] bg-[#fff7e9] px-3 py-2.5">
                  <p className="m-0 text-[10px] font-bold uppercase tracking-[0.8px] text-[#a9631a]">
                    Missing required documents
                  </p>
                  <p className="m-0 mt-1 text-[11px] leading-[1.6] text-[#8a5a1c]">
                    {missingRequired.map((t) => documentTypeLabels[t]).join(', ')}
                  </p>
                </div>
              ) : null;
            })()}

            {editing && canEditProfile ? (
              <div className="mt-4 rounded-xl border border-[#f0e7da] bg-[#fffdf8] p-4">
                <ApplicationForm
                  mode="edit"
                  initial={profile}
                  onSubmit={handleUpdate}
                />
              </div>
            ) : null}
          </div>

          <div className={`${cardClass} p-6`}>
            <h2 className="m-0 font-display text-[17px] font-bold tracking-[-0.5px] text-[#33251a]">
              Driver documents
            </h2>
            <p className="mb-0 mt-1 text-[11px] leading-[1.7] text-[#918373]">
              Driver&apos;s licence, NIN, and proof of address must be approved
              before you can accept bookings. Guarantor documents are optional.
            </p>

            <DocumentList
              documents={profile.documents}
              onDelete={handleDeleteDocument}
              busyId={busyId}
              requiredTypes={requiredDriverDocTypes}
            />

            {canUpload ? (
              <DocumentUpload
                options={driverDocumentOptions}
                onUploaded={load}
              />
            ) : (
              <p className="mb-0 mt-4 text-[11px] font-semibold text-[#a53b2e]">
                Suspended drivers cannot upload new documents.
              </p>
            )}
          </div>

          <div>
            <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="m-0 font-display text-[17px] font-bold tracking-[-0.5px] text-[#33251a]">
                  Vehicles
                </h2>
                <p className="mb-0 mt-1 text-[11px] text-[#918373]">
                  {eligibility?.approvedVehicleCount ?? 0} approved of{' '}
                  {profile.vehicles.length} on file.
                </p>
              </div>
            </div>

            {profile.vehicles.length === 0 ? (
              <EmptyState
                title="No vehicles yet"
                description="Add the vehicle you plan to drive. Each vehicle needs registration, insurance, roadworthiness, and a photo before it can be approved."
              />
            ) : (
              <ul className="m-0 grid list-none gap-3 p-0">
                {profile.vehicles.map((vehicle) => (
                  <VehicleCard
                    key={vehicle.id}
                    vehicle={vehicle}
                    onUploaded={load}
                    onDeleteDocument={handleDeleteDocument}
                    busyId={busyId}
                    requiredVehicleDocTypes={requiredVehicleDocTypes}
                  />
                ))}
              </ul>
            )}

            {canUpload ? (
              <div className={`${cardClass} mt-3 p-5`}>
                <VehicleForm onSubmit={handleAddVehicle} />
              </div>
            ) : null}
          </div>

          <div className={`${cardClass} p-6`}>
            <h2 className="m-0 font-display text-[17px] font-bold tracking-[-0.5px] text-[#33251a]">
              Verification history
            </h2>
            {history.length === 0 ? (
              <p className="mb-0 mt-2 text-[11px] text-[#918373]">
                No verification events recorded yet.
              </p>
            ) : (
              <ol className="m-0 mt-4 grid list-none gap-0 p-0">
                {history.map((event, index) => (
                  <li
                    className="relative flex gap-3 pb-4 last:pb-0"
                    key={event.id}
                  >
                    <span className="relative mt-1 flex-none">
                      <span
                        className="block h-2 w-2 rounded-full bg-[#e18b21]"
                        aria-hidden="true"
                      />
                      {index < history.length - 1 ? (
                        <span
                          className="absolute left-1/2 top-3 h-[calc(100%+4px)] w-px -translate-x-1/2 bg-[#f0e2cd]"
                          aria-hidden="true"
                        />
                      ) : null}
                    </span>
                    <div className="min-w-0">
                      <p className="m-0 text-[11px] font-bold text-[#3b2a1c]">
                        {labelForAction(event.action)}
                      </p>
                      <p className="m-0 mt-0.5 text-[10px] text-[#918373]">
                        {formatDateTime(event.createdAt)}
                        {event.actor?.phone ? ` · by ${event.actor.phone}` : ''}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      )}
    </PageShell>
  );
}
