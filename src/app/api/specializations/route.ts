import { connection } from 'next/server';
import { ok, route } from '@/lib/api';
import { listSpecializations } from '@/lib/server/catalog';

// GET /api/specializations — public list of specializations.
export const GET = route(async () => {
  // Read from the database on every request instead of prerendering at build time.
  await connection();
  return ok({ specializations: await listSpecializations() });
});
