import { randomUUID } from "node:crypto";

type Row = Record<string, any>;

export type ModelName =
  | "User"
  | "Message"
  | "ProfileVisit"
  | "BlockedFingerprint"
  | "WordFilter"
  | "Report"
  | "Account";

type Condition = { __condition: (row: Row) => boolean };
type OrderSpec = { __order: { field: string; dir: "asc" | "desc" } };

const MODEL_DEFAULTS: Record<ModelName, () => Row> = {
  User: () => ({
    id: randomUUID(),
    username: null,
    email: null,
    passwordHash: null,
    avatarUrl: null,
    bio: null,
    privacySettings: null,
    createdAt: new Date(),
  }),
  Message: () => ({
    id: randomUUID(),
    recipientId: null,
    senderId: null,
    content: "",
    senderFingerprint: "",
    status: "pending",
    senderDeleted: false,
    recipientDeleted: false,
    toxicityScore: null,
    replyContent: null,
    isReplyPublic: false,
    replyMediaUrl: null,
    replyMediaType: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  }),
  ProfileVisit: () => ({
    id: randomUUID(),
    recipientId: null,
    visitorFingerprint: "",
    visitedDay: "",
    visitedHour: 0,
    createdAt: new Date(),
  }),
  BlockedFingerprint: () => ({
    id: randomUUID(),
    userId: null,
    fingerprint: "",
    createdAt: new Date(),
  }),
  WordFilter: () => ({
    id: randomUUID(),
    userId: null,
    word: "",
    createdAt: new Date(),
  }),
  Report: () => ({
    id: randomUUID(),
    messageId: null,
    reason: "",
    status: "pending",
    reviewedAt: null,
    createdAt: new Date(),
  }),
  Account: () => ({
    id: randomUUID(),
    userId: null,
    type: "oauth",
    provider: "google",
    providerAccountId: "",
    createdAt: new Date(),
  }),
};

function column(field: string) {
  const test = (fn: (value: any) => boolean): Condition => ({
    __condition: (row) => fn(row[field]),
  });
  return {
    in: (values: unknown[]) => test((v) => values.includes(v)),
    notIn: (values: unknown[]) => test((v) => !values.includes(v)),
    eq: (value: unknown) => test((v) => v === value),
    equals: (value: unknown) => test((v) => v === value),
    not: (value: unknown) => test((v) => v !== value),
    gt: (value: any) => test((v) => v > value),
    gte: (value: any) => test((v) => v >= value),
    lt: (value: any) => test((v) => v < value),
    lte: (value: any) => test((v) => v <= value),
    isNull: () => test((v) => v === null || v === undefined),
    isNotNull: () => test((v) => v !== null && v !== undefined),
    desc: () => ({ __order: { field, dir: "desc" } }) as OrderSpec,
    asc: () => ({ __order: { field, dir: "asc" } }) as OrderSpec,
  };
}

function rowProxy(): Row {
  return new Proxy(
    {},
    {
      get(_target, prop: string) {
        return column(prop);
      },
    },
  );
}

function matches(row: Row, where: Record<string, unknown> | ((proxy: Row) => Condition)): boolean {
  if (typeof where === "function") {
    const result = where(rowProxy());
    if (result && typeof result === "object" && "__condition" in result) {
      return result.__condition(row);
    }
    throw new Error("FakeDb: where(predicate) must return a field condition");
  }
  return Object.entries(where).every(([key, value]) => row[key] === value);
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

export type CallRecord = {
  model: ModelName;
  method: string;
  args: unknown[];
};

type QueryFilter =
  | { kind: "object"; where: Record<string, unknown> }
  | { kind: "predicate"; where: (proxy: Row) => Condition };

class QueryBuilder {
  private filters: QueryFilter[] = [];
  private orders: { field: string; dir: "asc" | "desc" }[] = [];
  private limitCount: number | null = null;

  constructor(
    private readonly fake: FakeDb,
    private readonly model: ModelName,
  ) {}

  where(where: Record<string, unknown> | ((proxy: Row) => Condition)): this {
    this.filters.push(
      typeof where === "function"
        ? { kind: "predicate", where }
        : { kind: "object", where },
    );
    return this;
  }

  limit(count: number): this {
    this.limitCount = count;
    return this;
  }

  orderBy(fn: (proxy: Row) => OrderSpec): this {
    const spec = fn(rowProxy());
    if (!spec || !("__order" in spec)) {
      throw new Error("FakeDb: orderBy must return .asc() or .desc()");
    }
    this.orders.push(spec.__order);
    return this;
  }

  private matched(): Row[] {
    let rows = this.fake._rows(this.model);
    for (const filter of this.filters) {
      rows = rows.filter((row) => matches(row, filter.where));
    }
    for (const order of [...this.orders].reverse()) {
      rows = [...rows].sort((a, b) => {
        const av = a[order.field];
        const bv = b[order.field];
        const cmp = av > bv ? 1 : av < bv ? -1 : 0;
        return order.dir === "desc" ? -cmp : cmp;
      });
    }
    return this.limitCount === null ? rows : rows.slice(0, this.limitCount);
  }

  async first(): Promise<Row | null> {
    this.fake._record(this.model, "first", this.filters);
    this.fake._maybeFail(this.model, "first");
    const row = this.matched()[0];
    return row ? clone(row) : null;
  }

  async all(): Promise<Row[]> {
    this.fake._record(this.model, "all", this.filters);
    this.fake._maybeFail(this.model, "all");
    return clone(this.matched());
  }

  async count(): Promise<number> {
    this.fake._record(this.model, "count", this.filters);
    this.fake._maybeFail(this.model, "count");
    return this.matched().length;
  }

  async update(patch: Row): Promise<number> {
    this.fake._record(this.model, "update", [this.filters, patch]);
    this.fake._maybeFail(this.model, "update");
    const rows = this.matched();
    for (const row of rows) {
      Object.assign(row, clone(patch));
      if (this.model === "Message" && "updatedAt" in row) {
        row.updatedAt = new Date();
      }
    }
    return rows.length;
  }

  async delete(): Promise<number> {
    this.fake._record(this.model, "delete", this.filters);
    this.fake._maybeFail(this.model, "delete");
    const rows = this.matched();
    const store = this.fake._rows(this.model);
    for (const row of rows) {
      const index = store.indexOf(row);
      if (index >= 0) store.splice(index, 1);
    }
    return rows.length;
  }
}

function modelApi(fake: FakeDb, model: ModelName) {
  return {
    where: (where: Record<string, unknown> | ((proxy: Row) => Condition)) =>
      new QueryBuilder(fake, model).where(where),
    orderBy: (fn: (proxy: Row) => OrderSpec) => new QueryBuilder(fake, model).orderBy(fn),
    async create(data: Row): Promise<Row> {
      fake._record(model, "create", [data]);
      fake._maybeFail(model, "create");
      const row: Row = {
        ...MODEL_DEFAULTS[model](),
        ...clone(data),
      };
      if (row.id === undefined || row.id === null) row.id = randomUUID();
      fake._rows(model).push(row);
      return clone(row);
    },
    __model: model,
  };
}

export class FakeDb {
  private stores: Record<ModelName, Row[]> = {
    User: [],
    Message: [],
    ProfileVisit: [],
    BlockedFingerprint: [],
    WordFilter: [],
    Report: [],
    Account: [],
  };

  private failures = new Map<string, Error[]>();

  calls: CallRecord[] = [];

  readonly db: { orm: { public: Record<ModelName, ReturnType<typeof modelApi>> } };

  constructor() {
    this.db = {
      orm: {
        public: {
          User: modelApi(this, "User"),
          Message: modelApi(this, "Message"),
          ProfileVisit: modelApi(this, "ProfileVisit"),
          BlockedFingerprint: modelApi(this, "BlockedFingerprint"),
          WordFilter: modelApi(this, "WordFilter"),
          Report: modelApi(this, "Report"),
          Account: modelApi(this, "Account"),
        },
      },
    };
  }

  _rows(model: ModelName): Row[] {
    return this.stores[model];
  }

  _record(model: ModelName, method: string, args: unknown[]) {
    this.calls.push({ model, method, args });
  }

  _maybeFail(model: ModelName, method: string) {
    const key = `${model}.${method}`;
    const queue = this.failures.get(key);
    if (queue && queue.length > 0) {
      const error = queue.shift()!;
      throw error;
    }
  }

  /** Queue an error to be thrown by the next call to model.method. */
  failNext(model: ModelName, method: string, error: Error = new Error(`Injected ${model}.${method} failure`)) {
    const key = `${model}.${method}`;
    const queue = this.failures.get(key) ?? [];
    queue.push(error);
    this.failures.set(key, queue);
  }

  /** Seed rows for a model, applying defaults for missing fields. */
  seed(model: ModelName, rows: Row[]): Row[] {
    return rows.map((data) => {
      const row = { ...MODEL_DEFAULTS[model](), ...clone(data) };
      this.stores[model].push(row);
      return clone(row);
    });
  }

  rows(model: ModelName): Row[] {
    return this.stores[model];
  }

  reset() {
    for (const key of Object.keys(this.stores) as ModelName[]) {
      this.stores[key] = [];
    }
    this.failures.clear();
    this.calls = [];
  }
}

export const fakeDb = new FakeDb();

export type FakeDbClient = typeof fakeDb.db;
