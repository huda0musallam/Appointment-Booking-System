#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/533ca0a4cde9eeac5764ecdc4c273ecaaaf2fc2f6da41ec92936454f53fa7ac8/contract';
import endContract from '../../snapshots/533ca0a4cde9eeac5764ecdc4c273ecaaaf2fc2f6da41ec92936454f53fa7ac8/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/75633024c7a25fbc4ab0a47906ed928e9912982b9a6826e0adc0d04ca8a8ff4e/contract';
import startContract from '../../snapshots/75633024c7a25fbc4ab0a47906ed928e9912982b9a6826e0adc0d04ca8a8ff4e/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.setDefault({
        schema: 'public',
        table: 'Availability',
        column: col('slotDurationMinutes', 'int4', {
          default: lit(15),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
