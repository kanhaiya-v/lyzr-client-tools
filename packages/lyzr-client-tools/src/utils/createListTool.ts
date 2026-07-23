import type { StandardSchemaV1 } from '@standard-schema/spec';

import type { JsonSchemaObject } from './standard-schema';
import type { LyzrClientTool } from './ToolRegistry';

/** Value type of a filterable field. */
export type ListFieldType = 'string' | 'number' | 'boolean' | 'date' | 'enum';

/** How a field's value is matched against the row. */
export type ListMatchMode = 'eq' | 'contains' | 'range' | 'in';

/**
 * A single filterable field, exposed to the agent as a query parameter.
 * `path` is a dot path into each row and supports `[]` to fan out arrays, so
 * a match succeeds if *any* element qualifies — e.g. `"bid.supplier.name"` or
 * `"items[].category"`.
 */
export type ListField = {
  /** Parameter name the agent sees (and the key it filters by). */
  key: string;
  /** Dot path into the row; `[]` fans out arrays for "some element matches". */
  path: string;
  type: ListFieldType;
  /** Defaults per type: string→contains, number/date→range, enum/boolean→eq. */
  match?: ListMatchMode;
  /** Allowed values for `type: "enum"` (also usable with `match: "in"`). */
  enum?: readonly string[];
  description?: string;
};

export type ListToolConfig<T> = {
  name: string;
  description: string;
  /** Where rows come from — a store snapshot, an API call, anything. */
  source: () => T[] | Promise<T[]>;
  /** The fields the agent may filter on. */
  fields: ListField[];
  /** Paths the agent may sort by (adds `sort_by` / `sort_order` params). */
  sortable?: readonly string[];
  /** Shape each returned row — keep it compact to save the agent's context. */
  project?: (row: T) => unknown;
  /** Default page size when the agent omits `limit` (default 10). */
  defaultLimit?: number;
  /** Hard cap on `limit`. */
  maxLimit?: number;
  /** Called with the returned page — e.g. to render a table in the UI. */
  onResults?: (rows: T[]) => void;
};

function defaultMatch(type: ListFieldType): ListMatchMode {
  if (type === 'string') return 'contains';
  if (type === 'number' || type === 'date') return 'range';
  return 'eq';
}

/** Resolve a dot path to its leaf value(s); `[]` fans out arrays. */
function resolvePath(root: unknown, path: string): unknown[] {
  return path.split('.').reduce<unknown[]>(
    (current, part) => {
      const isArray = part.endsWith('[]');
      const key = isArray ? part.slice(0, -2) : part;
      return current.flatMap((node) => {
        if (node == null) return [];
        const value = (node as Record<string, unknown>)[key];
        return isArray && Array.isArray(value) ? value : [value];
      });
    },
    [root],
  );
}

const lower = (value: unknown): string => String(value ?? '').toLowerCase();

function toComparable(value: unknown, type: ListFieldType): number {
  return type === 'date' ? Date.parse(String(value)) : Number(value);
}

/** Does a row satisfy one field's filter? Absent params pass (no-op). */
function matchesField(
  row: unknown,
  field: ListField,
  params: Record<string, unknown>,
): boolean {
  const mode = field.match ?? defaultMatch(field.type);

  if (mode === 'range') {
    const from = params[`${field.key}_from`];
    const to = params[`${field.key}_to`];
    if (from == null && to == null) return true;
    const lo = from != null ? toComparable(from, field.type) : -Infinity;
    const hi = to != null ? toComparable(to, field.type) : Infinity;
    return resolvePath(row, field.path)
      .map((v) => toComparable(v, field.type))
      .some((n) => !Number.isNaN(n) && n >= lo && n <= hi);
  }

  const value = params[field.key];
  if (value == null || value === '' || (Array.isArray(value) && value.length === 0)) {
    return true;
  }
  const leaves = resolvePath(row, field.path);
  if (mode === 'in') {
    const wanted = (value as unknown[]).map(String);
    return leaves.some((v) => wanted.includes(String(v)));
  }
  if (mode === 'contains') {
    return leaves.some((v) => lower(v).includes(lower(value)));
  }
  return leaves.some((v) => String(v) === String(value)); // eq / enum / boolean
}

/** Build the OpenAI-format JSON Schema for the generated parameters. */
function buildParametersSchema(
  fields: ListField[],
  sortable: readonly string[] | undefined,
  maxLimit: number | undefined,
): JsonSchemaObject {
  const properties: Record<string, JsonSchemaObject> = {};

  for (const field of fields) {
    const mode = field.match ?? defaultMatch(field.type);
    const described = field.description ? { description: field.description } : {};

    if (mode === 'range') {
      const scalar = field.type === 'number' ? 'number' : 'string';
      properties[`${field.key}_from`] = {
        type: scalar,
        description: `${field.description ?? field.key} — from (inclusive).`,
      };
      properties[`${field.key}_to`] = {
        type: scalar,
        description: `${field.description ?? field.key} — to (inclusive).`,
      };
    } else if (mode === 'in') {
      properties[field.key] = {
        type: 'array',
        items: field.enum
          ? { type: 'string', enum: [...field.enum] }
          : { type: 'string' },
        ...described,
      };
    } else if (field.type === 'enum' && field.enum) {
      properties[field.key] = { type: 'string', enum: [...field.enum], ...described };
    } else if (field.type === 'boolean') {
      properties[field.key] = { type: 'boolean', ...described };
    } else if (field.type === 'number') {
      properties[field.key] = { type: 'number', ...described };
    } else {
      properties[field.key] = { type: 'string', ...described };
    }
  }

  if (sortable && sortable.length > 0) {
    properties.sort_by = { type: 'string', enum: [...sortable] };
    properties.sort_order = { type: 'string', enum: ['asc', 'desc'] };
  }
  properties.limit = {
    type: 'number',
    description: `Maximum number of results${maxLimit ? ` (max ${maxLimit})` : ''}.`,
  };
  properties.offset = { type: 'number', description: 'Number of results to skip.' };

  return { type: 'object', properties };
}

/**
 * Wrap a prebuilt JSON Schema as a minimal Standard Schema so the registry's
 * converter emits it directly (via its `.toJSONSchema()` path) — no schema
 * library required.
 */
function jsonSchemaParameters(
  schema: JsonSchemaObject,
): StandardSchemaV1<Record<string, unknown>, Record<string, unknown>> {
  return {
    '~standard': {
      version: 1,
      vendor: 'lyzr-client-tools',
      validate: (value) => ({ value: value as Record<string, unknown> }),
    },
    toJSONSchema: () => schema,
  } as StandardSchemaV1<Record<string, unknown>, Record<string, unknown>> & {
    toJSONSchema: () => JsonSchemaObject;
  };
}

/**
 * Build a ready-to-register client tool that lists a collection with agent-
 * supplied filters, sorting, and pagination — driven entirely by a field spec.
 *
 * Declare which fields are queryable (with nested/array `path`s); the tool's
 * parameters schema and its filter/sort/paginate/project handler are generated
 * for you. Filtering runs client-side over `source()`; for large datasets,
 * translate the params into a backend query inside `source` instead.
 *
 *   useRegisterLyzrClientTool(
 *     createListTool({
 *       name: "list_rfqs",
 *       description: "List RFQs with optional filters.",
 *       source: fetchRfqs,
 *       fields: [
 *         { key: "status",   path: "status",            type: "enum", enum: RFQ_STATUS },
 *         { key: "supplier", path: "bid.supplier.name", type: "string", match: "contains" },
 *         { key: "category", path: "items[].category",  type: "string", match: "contains" },
 *         { key: "created",  path: "created_at",        type: "date",   match: "range" },
 *       ],
 *       sortable: ["created_at", "title"],
 *       project: (r) => ({ id: r.id, title: r.title, status: r.status }),
 *     }),
 *   );
 */
export function createListTool<T = Record<string, unknown>>(
  config: ListToolConfig<T>,
): LyzrClientTool {
  const schema = buildParametersSchema(
    config.fields,
    config.sortable,
    config.maxLimit,
  );

  return {
    name: config.name,
    type: 'function',
    description: config.description,
    parameters: jsonSchemaParameters(schema),
    handler: async (params: Record<string, unknown>) => {
      const all = await config.source();
      let rows = all.filter((row) =>
        config.fields.every((field) => matchesField(row, field, params)),
      );

      const sortBy = typeof params.sort_by === 'string' ? params.sort_by : undefined;
      if (sortBy) {
        const direction = params.sort_order === 'asc' ? 1 : -1;
        rows = [...rows].sort((a, b) => {
          const av = resolvePath(a, sortBy)[0] as string | number;
          const bv = resolvePath(b, sortBy)[0] as string | number;
          if (av === bv) return 0;
          return (av > bv ? 1 : -1) * direction;
        });
      }

      const total = rows.length;
      const offset = Math.max(0, Number(params.offset ?? 0) || 0);
      const requested = Number(params.limit ?? config.defaultLimit ?? 10) || 10;
      const limit = config.maxLimit
        ? Math.min(requested, config.maxLimit)
        : requested;

      const page = rows.slice(offset, offset + limit);
      config.onResults?.(page);

      const project = config.project ?? ((row: T) => row);
      return JSON.stringify({
        total,
        offset,
        returned: page.length,
        results: page.map(project),
      });
    },
  };
}
