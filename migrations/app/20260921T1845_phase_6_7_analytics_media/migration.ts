#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/283555b5d379ffa40fa964511c68aca99c1156b107c51550d626517070089c9c/contract';
import endContract from '../../snapshots/283555b5d379ffa40fa964511c68aca99c1156b107c51550d626517070089c9c/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/8e27b3a194cb4a096c8b296020e8db3611469d262109b4bc14bd4fd9e52e7f07/contract';
import startContract from '../../snapshots/8e27b3a194cb4a096c8b296020e8db3611469d262109b4bc14bd4fd9e52e7f07/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'profile_visits',
        columns: [
          col('created_at', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('recipient_id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('visited_day', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('visited_hour', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('visitor_fingerprint', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addColumn({
        schema: 'public',
        table: 'messages',
        column: col('reply_media_type', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'messages',
        column: col('reply_media_url', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addUnique({
        schema: 'public',
        table: 'profile_visits',
        constraint: 'profile_visits_recipient_id_visitor_fingerprint_visited_day_key',
        columns: ['recipient_id', 'visitor_fingerprint', 'visited_day'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'profile_visits',
        index: 'profile_visit_day_hour_1e5c596b',
        columns: ['recipient_id', 'visited_day', 'visited_hour'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'profile_visits',
        index: 'profile_visits_recipient_id_idx_1e4ca6fd',
        columns: ['recipient_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'profile_visits',
        foreignKey: {
          name: 'profile_visits_recipient_id_fkey',
          columns: ['recipient_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
