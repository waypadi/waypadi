import { z } from 'zod';

const PHONE_ALLOWED = /^\+?[\d\s().-]+$/;
const PHONE_LOCAL = /^0\d{10}$/;
const PHONE_NIGERIA = /^234\d{10}$/;
const PHONE_E164 = /^\+[1-9]\d{7,14}$/;

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be at most 128 characters')
  .regex(/[A-Za-z]/, 'Password must include a letter')
  .regex(/\d/, 'Password must include a number');

export const otpCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, 'Enter the 6-digit verification code');

export function compactPhone(value: string): string {
  return value.trim().replace(/[\s().-]/g, '');
}

export function isValidPhone(value: string): boolean {
  const phone = compactPhone(value);
  if (!PHONE_ALLOWED.test(phone)) return false;
  return PHONE_LOCAL.test(phone) || PHONE_NIGERIA.test(phone) || PHONE_E164.test(phone);
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function isEmailIdentifier(value: string): boolean {
  return value.includes('@');
}

export const phoneSchema = z
  .string()
  .trim()
  .min(8, 'Enter a phone number')
  .max(20, 'Phone number is too long')
  .refine(isValidPhone, 'Use 0801 234 5678 or +234 801 234 5678');

export const emailSchema = z
  .string()
  .trim()
  .max(320, 'Email address is too long')
  .pipe(z.email('Enter a valid email address'));

export const identifierSchema = z
  .string()
  .trim()
  .min(1, 'Enter your email or phone number')
  .max(320, 'Enter a valid email or phone number')
  .superRefine((value, ctx) => {
    if (isEmailIdentifier(value)) {
      const result = emailSchema.safeParse(value);
      if (!result.success) {
        ctx.addIssue({
          code: 'custom',
          message: result.error.issues[0]?.message || 'Enter a valid email address',
        });
      }
      return;
    }

    if (!isValidPhone(value)) {
      ctx.addIssue({
        code: 'custom',
        message: 'Enter a valid email or phone number (e.g. 0801 234 5678)',
      });
    }
  });

export function identifierToCredentials(identifier: string):
  | { email: string }
  | { phone: string } {
  const value = identifier.trim();
  if (isEmailIdentifier(value)) return { email: normalizeEmail(value) };
  return { phone: compactPhone(value) };
}

export const loginSchema = z.object({
  identifier: identifierSchema,
  password: z.string().min(1, 'Enter your password').max(128),
});

export const registerSchema = z
  .object({
    firstName: z.string().trim().min(1, 'Enter your first name').max(80, 'First name is too long'),
    lastName: z.string().trim().min(1, 'Enter your last name').max(80, 'Last name is too long'),
    phone: phoneSchema,
    email: z
      .string()
      .trim()
      .max(320)
      .optional()
      .transform((value) => (value ? normalizeEmail(value) : undefined))
      .refine((value) => value === undefined || emailSchema.safeParse(value).success, {
        message: 'Enter a valid email address',
      }),
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const requestCodeSchema = z.object({
  identifier: identifierSchema,
});

export const resetPasswordSchema = z
  .object({
    code: otpCodeSchema,
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'New password must be different from the current password',
    path: ['newPassword'],
  });

export const profileSchema = z.object({
  firstName: z.string().trim().min(1, 'Enter your first name').max(80, 'First name is too long'),
  lastName: z.string().trim().min(1, 'Enter your last name').max(80, 'Last name is too long'),
  email: z
    .string()
    .trim()
    .max(320)
    .optional()
    .transform((value) => (value ? normalizeEmail(value) : undefined))
    .refine((value) => value === undefined || emailSchema.safeParse(value).success, {
      message: 'Enter a valid email address',
    }),
});

const optionalDate = z.string().nullable().optional();

export const userSchema = z.object({
  id: z.string(),
  phone: z.string(),
  phoneVerifiedAt: optionalDate,
  email: z.string().nullable().optional(),
  emailVerifiedAt: optionalDate,
  status: z.enum(['active', 'suspended', 'deactivated', 'deleted']),
  roles: z.array(z.enum(['passenger', 'driver', 'support', 'admin'])),
  profile: z
    .object({
      firstName: z.string().nullable(),
      lastName: z.string().nullable(),
      avatarKey: z.string().nullable().optional(),
      ratingAvg: z.number(),
      ratingCount: z.number(),
    })
    .nullable(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type RequestCodeInput = z.infer<typeof requestCodeSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type User = z.infer<typeof userSchema>;

export function userDisplayName(user: User | null | undefined): string {
  if (!user) return '';
  const name = [user.profile?.firstName, user.profile?.lastName]
    .filter((part): part is string => Boolean(part && part.trim()))
    .join(' ');
  return name || user.phone;
}

export function userInitials(user: User | null | undefined): string {
  if (!user) return '?';
  const initials = [user.profile?.firstName, user.profile?.lastName]
    .filter((part): part is string => Boolean(part && part.trim()))
    .map((part) => part!.trim()[0]?.toUpperCase() ?? '')
    .join('');
  return initials || user.phone.slice(-2);
}

export function isDriver(user: User | null | undefined): boolean {
  return Boolean(user?.roles.includes('driver'));
}

export function isPassenger(user: User | null | undefined): boolean {
  if (!user) return true;
  return user.roles.includes('passenger') || user.roles.length === 0;
}

export function isSupport(user: User | null | undefined): boolean {
  return Boolean(user?.roles.includes('support'));
}

export function isAdmin(user: User | null | undefined): boolean {
  return Boolean(user?.roles.includes('admin'));
}

export function primaryRole(user: User | null | undefined): 'passenger' | 'driver' | 'support' | 'admin' {
  if (!user || user.roles.length === 0) return 'passenger';
  if (user.roles.includes('admin')) return 'admin';
  if (user.roles.includes('support')) return 'support';
  if (user.roles.includes('driver')) return 'driver';
  return 'passenger';
}
