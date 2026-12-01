'use client';

import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { AuthServiceError, getCurrentUser, getDashboardPath } from '@/services/auth';
import * as authService from '@/services/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type AuthMode = 'login' | 'register' | 'forgot-password' | 'reset-password';

const content: Record<AuthMode, { title: string; description: string; submit: string }> = {
  login: {
    title: 'Welcome back',
    description: 'Sign in to continue to your Cura account.',
    submit: 'Sign in',
  },
  register: {
    title: 'Create your account',
    description: 'Set up a patient account to get started with Cura.',
    submit: 'Create account',
  },
  'forgot-password': {
    title: 'Forgot your password?',
    description: 'Enter the email address associated with your account.',
    submit: 'Request reset link',
  },
  'reset-password': {
    title: 'Set a new password',
    description: 'Choose a new password for your account.',
    submit: 'Reset password',
  },
};

type AuthFormProps = {
  mode: AuthMode;
  token?: string;
};

export function AuthForm({ mode, token }: AuthFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [validationMessage, setValidationMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    if (mode !== 'login' && mode !== 'register') return;
    let active = true;
    void getCurrentUser()
      .then((user) => {
        if (active && user) router.replace(getDashboardPath(user.role));
      })
      .catch((error: unknown) => {
        if (active) {
          setErrorMessage(
            error instanceof Error ? error.message : 'We could not restore your account session.',
          );
        }
      });
    return () => {
      active = false;
    };
  }, [mode, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage('');
    setValidationMessage('');
    setSuccessMessage('');

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get('email') ?? '').trim();
    const password = String(formData.get('password') ?? '');
    const name = String(formData.get('name') ?? '').trim();
    const confirmPassword = String(formData.get('confirmPassword') ?? '');

    if ((mode === 'login' || mode === 'register' || mode === 'forgot-password') && !email) {
      setValidationMessage('Enter your email address.');
      return;
    }

    if (
      (mode === 'login' || mode === 'register' || mode === 'reset-password') &&
      password.length < 8
    ) {
      setValidationMessage('Your password must be at least 8 characters.');
      return;
    }

    if (mode === 'register' && !name) {
      setValidationMessage('Enter your name.');
      return;
    }

    if ((mode === 'register' || mode === 'reset-password') && password !== confirmPassword) {
      setValidationMessage('The passwords do not match.');
      return;
    }

    if (mode === 'reset-password' && !token) {
      setValidationMessage('The reset token is missing. Request a new reset link.');
      return;
    }

    setIsSubmitting(true);

    try {
      let signedInUser: Awaited<ReturnType<typeof authService.login>> | null = null;
      if (mode === 'login') {
        signedInUser = await authService.login({ email, password });
      } else if (mode === 'register') {
        signedInUser = await authService.register({ name, email, password });
      } else if (mode === 'forgot-password') {
        await authService.requestPasswordReset({ email });
      } else if (token) {
        await authService.resetPassword({ token, password });
      }
      if ((mode === 'login' || mode === 'register') && signedInUser) {
        router.replace(getDashboardPath(signedInUser.role));
        router.refresh();
      } else if (mode === 'reset-password') {
        router.replace('/login');
      } else if (mode === 'forgot-password') {
        setSuccessMessage('If this email is registered, a password reset message is on its way.');
      }
    } catch (error) {
      setErrorMessage(
        error instanceof AuthServiceError
          ? error.message
          : 'Something went wrong. Please try again later.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const fields = (
    <>
      {mode === 'register' && (
        <div className="space-y-2">
          <Label htmlFor="name">Full name</Label>
          <Input id="name" name="name" autoComplete="name" required maxLength={120} />
        </div>
      )}
      {(mode === 'login' || mode === 'register' || mode === 'forgot-password') && (
        <div className="space-y-2">
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
          />
        </div>
      )}
      {(mode === 'login' || mode === 'register' || mode === 'reset-password') && (
        <div className="space-y-2">
          <Label htmlFor="password">{mode === 'login' ? 'Password' : 'New password'}</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            required
            minLength={8}
          />
        </div>
      )}
      {(mode === 'register' || mode === 'reset-password') && (
        <div className="space-y-2">
          <Label htmlFor="confirmPassword">Confirm password</Label>
          <Input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
          />
        </div>
      )}
    </>
  );

  return (
    <main className="flex min-h-[65vh] items-center justify-center bg-muted/40 px-gutter py-12 sm:px-6">
      <Card className="w-full max-w-md">
        <CardContent padding="comfortable">
          <Link href="/" className="text-lg font-bold tracking-tight text-primary">
            cura<span className="text-brand-teal">.</span>
          </Link>
          <CardTitle className="mt-6 text-2xl">{content[mode].title}</CardTitle>
          <CardDescription className="mt-2 leading-6">{content[mode].description}</CardDescription>

          <div className="mt-5 flex gap-2 rounded-md border border-border bg-background p-3 text-xs leading-5 text-muted-foreground">
            <AlertCircle className="mt-0.5 shrink-0 text-brand-teal" size={16} aria-hidden="true" />
            Sign in or create a patient account to manage your appointments.
          </div>

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            {fields}
            {mode === 'login' && (
              <div className="text-right">
                <Link
                  href="/forgot-password"
                  className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
            )}
            {validationMessage && (
              <p className="text-sm text-destructive" role="alert">
                {validationMessage}
              </p>
            )}
            {errorMessage && (
              <p className="flex gap-2 text-sm leading-5 text-destructive" role="alert">
                <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
                {errorMessage}
              </p>
            )}
            {successMessage && (
              <p className="text-sm text-brand-teal" role="status">
                {successMessage}
              </p>
            )}
            <Button className="w-full" type="submit" loading={isSubmitting}>
              {content[mode].submit}
            </Button>
          </form>

          <div className="mt-6 space-y-3 text-center text-sm text-muted-foreground">
            {mode === 'login' && (
              <p>
                New to Cura?{' '}
                <Link className="font-semibold text-primary hover:underline" href="/register">
                  Create an account
                </Link>
              </p>
            )}
            {mode === 'register' && (
              <p>
                Already have an account?{' '}
                <Link className="font-semibold text-primary hover:underline" href="/login">
                  Sign in
                </Link>
              </p>
            )}
            {mode === 'forgot-password' && (
              <p className="flex justify-center">
                <Link
                  className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                  href="/login"
                >
                  <ArrowLeft size={15} aria-hidden="true" />
                  Back to sign in
                </Link>
              </p>
            )}
            {mode === 'reset-password' && (
              <>
                <p className="flex items-center justify-center gap-2 text-xs">
                  <CheckCircle2 size={15} aria-hidden="true" />
                  Reset links require a valid server-issued token.
                </p>
                <p>
                  <Link className="font-semibold text-primary hover:underline" href="/login">
                    Back to sign in
                  </Link>
                </p>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
