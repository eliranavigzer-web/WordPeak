/**
 * RegisterPage — create a new account.
 *
 * Collects email, password, display name, and optional age.
 * Uses the `register` function from our auth service which passes
 * display_name as user metadata so the DB trigger can populate profiles.
 */

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, User, CalendarDays } from 'lucide-react';

import { register as registerUser, signInWithGoogle } from '@/services/supabase/auth';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';

// ─── Validation schema ────────────────────────────────────────────

const registerSchema = z.object({
  displayName: z.string().min(2, 'minLengthName'),
  email: z.string().min(1, 'required').email('invalidEmail'),
  password: z.string().min(6, 'minLength'),
  age: z
    .string()
    .optional()
    .transform((val) => (val ? Number(val) : undefined))
    .pipe(
      z
        .number()
        .int()
        .min(5, 'ageMin')
        .max(120, 'ageMax')
        .optional()
    ),
});

/** Form field types (before zod transforms — age is still a string). */
type RegisterFormInput = z.input<typeof registerSchema>;

/** Validated output types (after zod transforms — age becomes number). */
type RegisterFormOutput = z.output<typeof registerSchema>;

// ─── Component ────────────────────────────────────────────────────

export default function RegisterPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormInput, unknown, RegisterFormOutput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { displayName: '', email: '', password: '', age: undefined },
  });

  async function onSubmit(data: RegisterFormOutput) {
    setServerError('');

    const result = await registerUser({
      email: data.email,
      password: data.password,
      displayName: data.displayName,
      age: data.age,
    });

    if (!result.success) {
      setServerError(result.error ?? t('common.error'));
      return;
    }

    // After successful signup Supabase fires SIGNED_IN → Providers picks it up.
    // New user has onboarding_done=false → Router redirects to placement test.
    navigate('/', { replace: true });
  }

  return (
    <div
      className="min-h-dvh flex items-center justify-center p-4"
      style={{ background: 'var(--gradient-hero)' }}
    >
      <Card className="w-full max-w-md" padding="lg">
        {/* ── Header ─────────────────────────────── */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold font-display text-text-base mb-2">
            {t('auth.register')}
          </h1>
          <p className="text-text-secondary">{t('app.tagline')}</p>
        </div>

        {/* ── Form ───────────────────────────────── */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <Input
            label={t('auth.displayName')}
            type="text"
            autoComplete="name"
            placeholder={t('auth.displayName')}
            iconStart={<User />}
            error={errors.displayName ? t(`validation.${errors.displayName.message}`, { defaultValue: errors.displayName.message }) : undefined}
            {...register('displayName')}
          />

          <Input
            label={t('auth.email')}
            type="email"
            autoComplete="email"
            dir="ltr"
            placeholder="you@example.com"
            iconStart={<Mail />}
            error={errors.email ? t(`validation.${errors.email.message}`, { defaultValue: errors.email.message }) : undefined}
            {...register('email')}
          />

          <Input
            label={t('auth.password')}
            type="password"
            autoComplete="new-password"
            dir="ltr"
            placeholder="••••••••"
            iconStart={<Lock />}
            error={errors.password ? t(`validation.${errors.password.message}`, { defaultValue: errors.password.message }) : undefined}
            {...register('password')}
          />

          <Input
            label={t('auth.ageOptional')}
            type="number"
            inputMode="numeric"
            min={5}
            max={120}
            dir="ltr"
            placeholder="13"
            iconStart={<CalendarDays />}
            error={errors.age ? t(`validation.${errors.age.message}`, { defaultValue: errors.age.message }) : undefined}
            {...register('age')}
          />

          {/* Server error */}
          {serverError && (
            <div className="text-sm text-error text-center bg-error/10 rounded-md px-3 py-2">
              {serverError}
            </div>
          )}

          <Button type="submit" fullWidth loading={isSubmitting} size="lg">
            {t('auth.register')}
          </Button>
        </form>

        {/* ── Google OAuth ──────────────────────── */}
        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-border" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-surface px-3 text-text-secondary">
              {t('auth.orContinueWith')}
            </span>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          fullWidth
          size="lg"
          onClick={async () => {
            setServerError('');
            const result = await signInWithGoogle();
            if (!result.success) {
              setServerError(result.error ?? t('common.error'));
            }
          }}
        >
          <svg width="18" height="18" viewBox="0 0 18 18" className="me-2">
            <path d="M16.51 8H8.98v3h4.3c-.18 1-.74 1.48-1.6 2.04v2.01h2.6a7.8 7.8 0 0 0 2.38-5.88c0-.57-.05-.66-.15-1.18z" fill="#4285F4"/>
            <path d="M8.98 17c2.16 0 3.97-.72 5.3-1.94l-2.6-2a4.8 4.8 0 0 1-7.18-2.54H1.83v2.07A8 8 0 0 0 8.98 17z" fill="#34A853"/>
            <path d="M4.5 10.52a4.8 4.8 0 0 1 0-3.04V5.41H1.83a8 8 0 0 0 0 7.18l2.67-2.07z" fill="#FBBC05"/>
            <path d="M8.98 3.58c1.22 0 2.31.42 3.17 1.24l2.37-2.37A8 8 0 0 0 1.83 5.4L4.5 7.49a4.77 4.77 0 0 1 4.48-3.9z" fill="#EA4335"/>
          </svg>
          {t('auth.loginWithGoogle')}
        </Button>

        {/* ── Footer link ────────────────────────── */}
        <p className="text-center text-sm text-text-secondary mt-6">
          {t('auth.hasAccount')}{' '}
          <Link to="/login" className="font-medium text-primary hover:underline">
            {t('auth.loginHere')}
          </Link>
        </p>
      </Card>
    </div>
  );
}
