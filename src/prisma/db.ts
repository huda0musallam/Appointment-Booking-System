import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from './contract.d.js';
import contractJson from './contract.json' with { type: 'json' };

export const contract = contractFromJson<Contract>(contractJson);

function createClient() {
  return postgres({
    contract,
    url: process.env['DATABASE_URL']!,
  });
}

type DbClient = ReturnType<typeof createClient>;

// `next dev` reloads modules on every edit. Keeping the client on globalThis
// reuses one connection pool instead of opening a new one per reload, which
// would exhaust the Neon connection limit.
const globalForDb = globalThis as typeof globalThis & { __appointmentDb?: DbClient };

export const db: DbClient = globalForDb.__appointmentDb ?? createClient();

if (process.env['NODE_ENV'] !== 'production') {
  globalForDb.__appointmentDb = db;
}

/** The ORM surface shared by `db` and a transaction context (`tx`). */
export type Orm = DbClient['orm'];
