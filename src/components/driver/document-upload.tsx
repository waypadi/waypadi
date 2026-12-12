'use client';

import { useRef, useState } from 'react';
import { Field, SelectInput, TextInput } from '@/components/ui/field';
import {
  attachDocument,
  attachVehicleDocument,
  createDocumentUploadUrl,
  createVehicleDocumentUploadUrl,
  uploadToStorage,
  type DocumentMimeType,
} from '@/lib/api/drivers';
import type { DriverDocumentType } from '@/lib/api/types';

export type DocumentTypeOption = {
  value: DriverDocumentType;
  label: string;
  /** Vehicle documents are only valid on a vehicle. */
  vehicleOnly?: boolean;
};

const MAX_BYTES = 10 * 1024 * 1024;
const MIME_BY_EXTENSION: Record<string, DocumentMimeType> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
};

function mimeFor(file: File): DocumentMimeType | null {
  if (
    file.type === 'application/pdf' ||
    file.type === 'image/jpeg' ||
    file.type === 'image/png'
  ) {
    return file.type;
  }
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  return MIME_BY_EXTENSION[extension] ?? null;
}

type Props = {
  /** Omit for a driver-level document. */
  vehicleId?: string;
  options: DocumentTypeOption[];
  defaultType?: DriverDocumentType;
  onUploaded: () => void | Promise<void>;
};

export function DocumentUpload({
  vehicleId,
  options,
  defaultType,
  onUploaded,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [type, setType] = useState<DriverDocumentType>(
    defaultType ??
      options.find((option) => !option.vehicleOnly)?.value ??
      options[0].value,
  );
  const [expiresAt, setExpiresAt] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) {
      setError('Choose a file to upload.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('Documents must be 10 MB or smaller.');
      return;
    }
    const mimeType = mimeFor(file);
    if (!mimeType) {
      setError('Only PDF, JPEG, or PNG documents are accepted.');
      return;
    }

    setBusy(true);
    setError(null);
    setDone(false);
    try {
      const uploadInput = { type, mimeType, sizeBytes: file.size };
      const upload = vehicleId
        ? await createVehicleDocumentUploadUrl(vehicleId, uploadInput)
        : await createDocumentUploadUrl(uploadInput);
      await uploadToStorage(upload, file);

      const attachInput = {
        type,
        mimeType,
        sizeBytes: file.size,
        fileKey: upload.fileKey,
        ...(expiresAt ? { expiresAt } : {}),
      };
      if (vehicleId) {
        await attachVehicleDocument(vehicleId, attachInput);
      } else {
        await attachDocument(attachInput);
      }

      if (fileRef.current) fileRef.current.value = '';
      setExpiresAt('');
      setDone(true);
      await onUploaded();
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : 'Could not upload that document',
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
        {vehicleId ? 'Upload vehicle document' : 'Upload driver document'}
      </p>

      <div className="grid gap-3 min-[720px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Field label="Document type">
          <SelectInput
            value={type}
            onChange={(event) =>
              setType(event.target.value as DriverDocumentType)
            }
          >
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </SelectInput>
        </Field>

        <Field label="File" hint="PDF, JPEG, or PNG · max 10 MB">
          <TextInput
            ref={fileRef}
            type="file"
            accept="application/pdf,image/jpeg,image/png"
            required
          />
        </Field>

        <Field label="Expires on" hint="Optional — YYYY-MM-DD">
          <TextInput
            type="date"
            value={expiresAt}
            onChange={(event) => setExpiresAt(event.target.value)}
          />
        </Field>

        <div className="flex items-end">
          <button
            className="inline-flex min-h-10 w-full items-center justify-center rounded-[10px] bg-amber px-4 text-[11px] font-bold text-[#322112] transition-colors hover:bg-[#ffc447] disabled:cursor-not-allowed disabled:opacity-60"
            type="submit"
            disabled={busy}
          >
            {busy ? 'Uploading…' : 'Upload document'}
          </button>
        </div>
      </div>

      {error ? (
        <p className="m-0 mt-3 text-[11px] font-semibold text-[#a53b2e]" role="alert">
          {error}
        </p>
      ) : null}

      {done ? (
        <p className="m-0 mt-3 text-[11px] font-semibold text-[#256b4b]" role="status">
          Uploaded. It is now awaiting review.
        </p>
      ) : null}
    </form>
  );
}
