#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/0d4b0c647e27f377896ba50a21ab3ac81d36c6dfa7d47ef296a12aded97fe96f/contract';
import endContract from '../../snapshots/0d4b0c647e27f377896ba50a21ab3ac81d36c6dfa7d47ef296a12aded97fe96f/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/75633024c7a25fbc4ab0a47906ed928e9912982b9a6826e0adc0d04ca8a8ff4e/contract';
import startContract from '../../snapshots/75633024c7a25fbc4ab0a47906ed928e9912982b9a6826e0adc0d04ca8a8ff4e/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropConstraint({
        schema: 'public',
        table: 'Appointment',
        constraint: 'Appointment_doctorId_startAt_key',
      }),
      this.dropNotNull({ schema: 'public', table: 'Doctor', column: 'bio' }),
      this.setDefault({
        schema: 'public',
        table: 'User',
        column: col('role', 'text', {
          default: lit('PATIENT'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'Appointment',
        constraint: 'appointment_duration_20_minutes_419a6d44',
        expression: sql`"endAt" = "startAt" + interval '20 minutes'`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'Availability',
        constraint: 'availability_day_of_week_range_6489bd54',
        expression: sql`"dayOfWeek" BETWEEN 0 AND 6`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'Availability',
        constraint: 'availability_slot_duration_positive_cfbfffab',
        expression: sql`"slotDurationMinutes" > 0`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'Availability',
        constraint: 'availability_time_order_dde88cb9',
        expression: sql`"startTime" < "endTime"`,
      }),
      this.createIndex({
        schema: 'public',
        table: 'Appointment',
        index: 'appointment_doctor_slot_active_5fc481ee',
        columns: ['doctorId', 'startAt'],
        extras: { where: sql`status <> 'CANCELLED'`, unique: true },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
