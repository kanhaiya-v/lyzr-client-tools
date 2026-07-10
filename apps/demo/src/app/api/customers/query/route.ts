import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

// The agent may only query these columns — this list IS the schema the agent
// is told about (mirrored in the OpenAPI `column` enum).
const COLUMNS = [
  "id",
  "full_name",
  "email",
  "company",
  "role",
  "team_size",
  "use_case",
  "created_at",
] as const;

const SELECT_COLUMNS = COLUMNS.join(", ");

type Operator =
  | "eq"
  | "neq"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "ilike"
  | "in";

const OPERATORS: Operator[] = [
  "eq",
  "neq",
  "gt",
  "gte",
  "lt",
  "lte",
  "ilike",
  "in",
];

type Filter = { column: string; operator: Operator; value: unknown };

type QueryBody = {
  filters?: Filter[];
  limit?: number;
  order?: { column?: string; direction?: "asc" | "desc" };
};

function isColumn(c: unknown): c is (typeof COLUMNS)[number] {
  return typeof c === "string" && (COLUMNS as readonly string[]).includes(c);
}

/**
 * Flexible, structured query over the `customers` table. The agent composes a
 * list of `{ column, operator, value }` filters (combined with AND), plus
 * optional limit/order. Columns and operators are validated against a
 * whitelist and values are parameterized by supabase-js — so the agent can
 * "query the DB" freely without any SQL-injection risk.
 */
export async function POST(request: Request) {
  let supabase;
  try {
    supabase = getSupabaseAdmin();
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Not configured" },
      { status: 500 }
    );
  }

  let body: QueryBody;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const filters = Array.isArray(body.filters) ? body.filters : [];
  const limit = Math.min(Math.max(Number(body.limit) || 50, 1), 200);

  let query = supabase.from("customers").select(SELECT_COLUMNS);

  for (const filter of filters) {
    if (!isColumn(filter?.column)) {
      return Response.json(
        {
          error: `Unknown column "${filter?.column}". Allowed columns: ${COLUMNS.join(", ")}.`,
        },
        { status: 400 }
      );
    }
    if (!OPERATORS.includes(filter?.operator)) {
      return Response.json(
        {
          error: `Unknown operator "${filter?.operator}". Allowed operators: ${OPERATORS.join(", ")}.`,
        },
        { status: 400 }
      );
    }

    const { column, operator, value } = filter;
    switch (operator) {
      case "eq":
        query = query.eq(column, value);
        break;
      case "neq":
        query = query.neq(column, value);
        break;
      case "gt":
        query = query.gt(column, value);
        break;
      case "gte":
        query = query.gte(column, value);
        break;
      case "lt":
        query = query.lt(column, value);
        break;
      case "lte":
        query = query.lte(column, value);
        break;
      case "ilike":
        // Treat the value as a substring (case-insensitive contains).
        query = query.ilike(column, `%${String(value)}%`);
        break;
      case "in":
        query = query.in(column, Array.isArray(value) ? value : [value]);
        break;
    }
  }

  // Optional ordering (validated column).
  const orderColumn = body.order?.column;
  if (orderColumn) {
    if (!isColumn(orderColumn)) {
      return Response.json(
        { error: `Cannot order by unknown column "${orderColumn}".` },
        { status: 400 }
      );
    }
    query = query.order(orderColumn, {
      ascending: body.order?.direction !== "desc",
    });
  } else {
    query = query.order("created_at", { ascending: false });
  }

  const { data, error } = await query.limit(limit);
  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json(data ?? []);
}
