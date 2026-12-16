'use client';

import { useEffect, useRef } from 'react';

type OtpInputProps = {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  autoFocus?: boolean;
  invalid?: boolean;
  label?: string;
};

const LENGTH = 6;

export function OtpInput({
  value,
  onChange,
  disabled = false,
  autoFocus = false,
  invalid = false,
  label = 'Verification code',
}: OtpInputProps) {
  const inputs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = value.replace(/\D/g, '').slice(0, LENGTH).split('');

  useEffect(() => {
    if (autoFocus) inputs.current[0]?.focus();
  }, [autoFocus]);

  function focusAt(index: number) {
    inputs.current[Math.max(0, Math.min(index, LENGTH - 1))]?.focus();
  }

  function writeFrom(start: number, incoming: string) {
    const next = value.replace(/\D/g, '').slice(0, LENGTH).padEnd(LENGTH, ' ');
    const characters = next.split('');
    const clean = incoming.replace(/\D/g, '');

    if (!clean) {
      characters[start] = ' ';
      const updated = characters.join('').replace(/\s+$/, '').replace(/ /g, '');
      onChange(updated);
      return;
    }

    for (let offset = 0; offset < clean.length && start + offset < LENGTH; offset += 1) {
      characters[start + offset] = clean[offset];
    }

    const updated = characters.join('').replace(/\s/g, '');
    onChange(updated);
    focusAt(start + clean.length);
  }

  function handleInput(index: number, raw: string) {
    if (raw.length > 1) {
      writeFrom(index, raw);
      return;
    }

    const digit = raw.replace(/\D/g, '');
    const characters = value.replace(/\D/g, '').slice(0, LENGTH).padEnd(LENGTH, ' ').split('');
    characters[index] = digit || ' ';
    onChange(characters.join('').replace(/\s/g, ''));
    if (digit) focusAt(index + 1);
  }

  function handleKeyDown(
    index: number,
    event: React.KeyboardEvent<HTMLInputElement>,
  ) {
    if (event.key === 'Backspace') {
      event.preventDefault();
      const characters = value.replace(/\D/g, '').slice(0, LENGTH).padEnd(LENGTH, ' ').split('');

      if (characters[index]?.trim()) {
        characters[index] = ' ';
        onChange(characters.join('').replace(/\s/g, ''));
        return;
      }

      if (index > 0) {
        characters[index - 1] = ' ';
        onChange(characters.join('').replace(/\s/g, ''));
        focusAt(index - 1);
      }
      return;
    }

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focusAt(index - 1);
    }

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      focusAt(index + 1);
    }
  }

  function handlePaste(event: React.ClipboardEvent<HTMLDivElement>) {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, LENGTH);
    if (!pasted) return;
    event.preventDefault();
    onChange(pasted);
    focusAt(pasted.length);
  }

  return (
    <div
      onPaste={handlePaste}
      role="group"
      aria-label={label}
      className="w-full min-w-0"
    >
      <div className="grid w-full grid-cols-6 gap-2 max-[380px]:gap-1.5">
        {Array.from({ length: LENGTH }).map((_, index) => (
          <input
            key={index}
            ref={(element) => {
              inputs.current[index] = element;
            }}
            value={digits[index] ?? ''}
            onChange={(event) => handleInput(index, event.target.value)}
            onKeyDown={(event) => handleKeyDown(index, event)}
            onFocus={(event) => event.currentTarget.select()}
            disabled={disabled}
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={1}
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            aria-label={`${label} digit ${index + 1}`}
            aria-invalid={invalid || undefined}
            className={`h-[52px] w-full min-w-0 rounded-xl border bg-[#fffefa] text-center font-display text-[19px] font-bold text-[#3b2a1c] outline-none transition-[border-color,box-shadow,transform] duration-150 disabled:opacity-60 max-[380px]:h-[46px] max-[380px]:text-[17px] ${digits[index] ? 'scale-105' : ''
              } ${invalid
                ? 'border-[#d97b6c] shadow-[0_0_0_3px_rgba(217,123,108,0.12)] animate-shake'
                : 'border-[#ece3d7] focus:border-[#e6a12b] focus:shadow-[0_0_0_3px_rgba(230,161,43,0.14)]'
              }`}
          />
        ))}
      </div>
    </div>
  );
}
