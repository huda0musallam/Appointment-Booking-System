import { Suspense } from 'react';
import { AuthForm } from '@/components/auth/auth-form';

type ResetPasswordPageProps = {
  searchParams: Promise<{ token?: string | string[] }>;
};

async function ResetPasswordContent({ searchParams }: ResetPasswordPageProps) {
  const { token } = await searchParams;

  return <AuthForm mode="reset-password" token={typeof token === 'string' ? token : undefined} />;
}

export default function ResetPasswordPage({ searchParams }: ResetPasswordPageProps) {
  return (
    <Suspense
      fallback={
        <main
          className="flex min-h-[65vh] items-center justify-center px-4 text-sm text-muted-foreground"
          aria-busy="true"
        >
          Preparing password reset…
        </main>
      }
    >
      <ResetPasswordContent searchParams={searchParams} />
    </Suspense>
  );
}
