'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { logout, getCurrentUser, getDashboardPath, type AuthUser } from '@/services/auth';
import { ThemeToggle } from '@/components/theme/theme-toggle';

export function SiteHeader() {
  const router = useRouter();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isSessionChecked, setIsSessionChecked] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    let active = true;
    function restoreSession() {
      void getCurrentUser()
        .then((currentUser) => {
          if (active) {
            setUser(currentUser);
            setAuthError('');
          }
        })
        .catch((error: unknown) => {
          if (active) {
            setAuthError(
              error instanceof Error ? error.message : 'We could not restore your account session.',
            );
          }
        })
        .finally(() => {
          if (active) setIsSessionChecked(true);
        });
    }
    restoreSession();
    window.addEventListener('cura:auth-changed', restoreSession);
    return () => {
      active = false;
      window.removeEventListener('cura:auth-changed', restoreSession);
    };
  }, []);

  async function handleLogout() {
    setIsLoggingOut(true);
    setAuthError('');
    try {
      await logout();
      setUser(null);
      setIsMenuOpen(false);
      router.replace('/');
      router.refresh();
    } catch (error) {
      setAuthError(
        error instanceof Error ? error.message : 'We could not sign you out. Please try again.',
      );
    } finally {
      setIsLoggingOut(false);
    }
  }

  const dashboardLink = user ? getDashboardPath(user.role) : '/login';
  const accountLabel = user
    ? user.role === 'PATIENT'
      ? 'My appointments'
      : `${user.role === 'DOCTOR' ? 'Doctor' : 'Admin'} dashboard`
    : 'Sign in';

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-gutter sm:px-6 lg:px-8">
        <Link
          href="/"
          className="text-xl font-bold tracking-tight text-primary"
          aria-label="Cura home"
        >
          cura<span className="text-brand-teal">.</span>
        </Link>
        <nav aria-label="Main navigation" className="hidden items-center gap-3 sm:flex sm:gap-6">
          <Link href="/" className="hidden text-sm font-medium text-foreground sm:inline">
            Home
          </Link>
          <Link
            href="/#specialties"
            className="hidden text-sm font-medium text-muted-foreground transition-colors hover:text-foreground sm:inline"
          >
            Specialties
          </Link>
          <Link
            href="/#doctors"
            className="hidden text-sm font-medium text-muted-foreground transition-colors hover:text-foreground md:inline"
          >
            Doctors
          </Link>
          {isSessionChecked ? (
            <>
              <Link
                href={dashboardLink}
                className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {user?.name ?? accountLabel}
              </Link>
              {user && (
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  disabled={isLoggingOut}
                  className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground disabled:opacity-60"
                >
                  {isLoggingOut ? 'Signing out…' : 'Log out'}
                </button>
              )}
            </>
          ) : (
            <span role="status" className="text-sm text-muted-foreground">
              Checking account…
            </span>
          )}
        </nav>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="inline-flex size-11 items-center justify-center rounded-md border border-border bg-card text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:hidden"
            aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setIsMenuOpen((open) => !open)}
          >
            {isMenuOpen ? (
              <X size={20} aria-hidden="true" />
            ) : (
              <Menu size={20} aria-hidden="true" />
            )}
          </button>
          <ThemeToggle />
        </div>
      </div>
      {isMenuOpen && (
        <nav
          id="mobile-navigation"
          aria-label="Mobile navigation"
          className="border-t border-border bg-background px-gutter py-3 shadow-card sm:hidden"
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-1">
            {[
              { label: 'Home', href: '/' },
              { label: 'Find Doctors', href: '/#doctors' },
              { label: 'Specialties', href: '/#specialties' },
              { label: 'About Us', href: '/#why-cura' },
              { label: accountLabel, href: dashboardLink },
            ].map((item) => (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setIsMenuOpen(false)}
                className="flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {item.label}
              </Link>
            ))}
            {user && (
              <button
                type="button"
                onClick={() => void handleLogout()}
                disabled={isLoggingOut}
                className="flex min-h-11 items-center rounded-md px-3 text-left text-sm font-medium text-foreground hover:bg-accent disabled:opacity-60"
              >
                {isLoggingOut ? 'Signing out…' : 'Log out'}
              </button>
            )}
          </div>
        </nav>
      )}
      {authError && (
        <p
          role="alert"
          className="border-t border-destructive/30 px-4 py-2 text-center text-xs text-destructive"
        >
          {authError}
        </p>
      )}
    </header>
  );
}
