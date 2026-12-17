# Prisma 8 in this project (Oul)

> App version `0.1.0` · Updated December 17, 2026

This project uses **Prisma 8** with the contract workflow (`prisma` `8.0.0-rc.15`, `@prisma/orm-postgres` `8.0.0-rc.11`).

## Project-specific setup

- Contract: [`prisma/contract.prisma`](prisma/contract.prisma) — models `User`, `Message`, `ProfileVisit`, `BlockedFingerprint`, `WordFilter`, `Report`, plus `Account`, `Session`, `VerificationToken`.
- Generated artifacts: `prisma/contract.json` and `prisma/contract.d.ts` (commit both).
- Client entrypoint: [`prisma/db.ts`](prisma/db.ts) — `import { db } from "@/prisma/db"`.
- CLI config: [`prisma.config.ts`](prisma.config.ts) — contract path, `DATABASE_URL`, and `skills.agents` targets.
- Migrations: `migrations/` (baseline + phase 6/7 analytics/media snapshots). Never hand-edit the database.

## Query style used in this repo

```typescript
import { db } from "@/prisma/db";

// Find by unique field
const user = await db.orm.public.User.where({ username }).first();

// Create
await db.orm.public.Message.create({
  recipientId: user.id,
  content,
  senderFingerprint: fingerprint,
});

// Update
await db.orm.public.Message.where({ id }).update({ status: "approved" });

// Filtered list with ordering/limit
const replies = await db.orm.public.Message.where({
  recipientId: user.id,
  isReplyPublic: true,
})
  .orderBy((m) => m.createdAt.desc())
  .limit(30)
  .all();
```

Notes:
- Field names are `camelCase` in code and mapped to `snake_case` columns with `@map`.
- Every model has an explicit `@@map("plural_snake_case")` table name.
- `@prisma/client` is still installed for compatibility, but new code must use `db.orm.public.*` from `@/prisma/db`.
- `updatedAt` on `Message` uses `temporal.updatedAt()`; `prisma/db.ts` imports `temporal-polyfill/full/global`.

## Commands in this repo

```bash
pnpm contract:emit        # regenerate contract.json / contract.d.ts
pnpm exec prisma db init  # create tables on a fresh database
pnpm exec prisma db update --no-interactive  # sync an existing database (used by integration tests)
pnpm exec prisma migration status
```

---

# Prisma ORM reference

Prisma ORM lets you query your database in simple, easy-to-read TypeScript. Define what your data looks like, and Prisma ORM gives you a fully typed client — with autocomplete for every table, column, and relation.

This project is set up for PostgreSQL. Prisma ORM also supports other databases.

## Requirements

- **PostgreSQL 15 or newer.** Older servers are not supported. Run `SELECT version()` against your server to verify.
- The CLI never connects to your database without explicit consent. Pass `--probe-db` to `pnpm prisma orm init` if you want `init` to verify the server version itself.

## Your data contract

Your data contract is the heart of your application. It lives at [`prisma/contract.prisma`](prisma/contract.prisma) and describes your models:

```prisma
model User {
  id       Int     @id @default(autoincrement())
  email    String  @unique
  username String?
  name     String?
}
```

Every model you define in your contract can be queried from your app. Your editor will autocomplete the query methods and show you what type each model field is:

```typescript
import { db } from "./prisma/db";

const user = await db.orm.public.User.where({
  email: "alice@example.com",
}).first();

// Your editor will show the type of user as
// { id: number; email: string; username: string | null; name: string | null; createdAt: Date; posts: Post[] } | null
```

Your contract has two companion files in the same directory:

- **`contract.json`** — this tells your application what models exist, just like `package-lock.json` tells your package manager what dependencies your project has
- **`contract.d.ts`** — this powers autocomplete and type checking in your editor

Commit both files to git. When you change your contract, run `pnpm prisma contract emit` to update them.

If you use a framework like Next.js or Vite, the Prisma ORM plugin will do this for you automatically.

## Configuration

[`prisma.config.ts`](prisma.config.ts) tells the CLI where your contract lives and how to connect to your database. It loads environment variables from `.env` automatically:

```typescript
import "dotenv/config";
import { definePrismaConfig } from "@prisma/cli-engine";
import { defineConfig as ormConfig } from "@prisma/orm-postgres/config";

export default definePrismaConfig({
  orm: ormConfig({
    contract: "./prisma/contract.prisma",
    db: {
      connection: process.env.DATABASE_URL!,
    },
  }),
});
```

Notice the `DATABASE_URL` above? It's defined in your [`.env`](./.env) file:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/mydb"
```

You can customize how your environment variables are loaded by changing or removing the `import 'dotenv/config'` line.

## Quick reference

### Commands

```bash
pnpm prisma contract emit       # Update contract.json and contract.d.ts
pnpm prisma db init             # Create tables in the database
pnpm prisma migration status    # Show migration status
```

### Files

| File                                               | Purpose                                              |
| -------------------------------------------------- | ---------------------------------------------------- |
| [`prisma/contract.prisma`](prisma/contract.prisma) | Your data contract — define your models here         |
| [`prisma.config.ts`](prisma.config.ts)             | CLI configuration                                    |
| [`prisma/db.ts`](prisma/db.ts)                     | Database client — `import { db } from './prisma/db'` |
| `prisma/contract.json`                             | Compiled contract (generated)                        |
| `prisma/contract.d.ts`                             | Contract types (generated)                           |

### Workflow

1. Edit [`prisma/contract.prisma`](prisma/contract.prisma) to add or change models.
2. Run `pnpm prisma contract emit` to regenerate the contract.
3. Query your models — your IDE will autocomplete everything.

## Monorepo notes (pnpm workspaces)

If this project lives inside a pnpm workspace, a few things are worth knowing:

- **Catalogs.** When the workspace's `pnpm-workspace.yaml` defines a `catalogs` entry for `prisma` or `@prisma/orm-postgres`, pnpm uses the catalog version everywhere — `init` does too. If you wanted the published `latest` instead, update or remove the catalog entry, then re-run `pnpm install`.
- **`pnpm dlx`.** `pnpm dlx prisma@latest orm init …` works in any directory. Inside a workspace, pnpm still resolves dependencies through the workspace's catalog/overrides rather than the registry; expect the installed Prisma ORM packages to reflect the workspace's catalog rather than `latest`.
- **`pnpm` → `npm` fallback.** If `pnpm` ever fails to install Prisma ORM with a `workspace:*` or `catalog:` resolution error (a leak in a published artefact), `init` falls back to `npm install` and surfaces a warning. Once the offending package republishes a clean version you can switch back with `pnpm install`.
