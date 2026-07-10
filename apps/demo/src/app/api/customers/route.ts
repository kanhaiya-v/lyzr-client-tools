import { getSupabaseAdmin } from "@/lib/supabase-admin";

// Always run at request time (reads live data, uses query params).
export const dynamic = "force-dynamic";

const SELECT_COLUMNS =
  "id, full_name, email, company, role, team_size, use_case, created_at";

/** Strip PostgREST filter-syntax characters so a search value can't break out. */
function sanitize(value: string): string {
  return value.replace(/[,()*%\\]/g, " ").trim();
}

/**
 * List onboarded customers, optionally filtered. The agent (or any caller)
 * applies filters via query params; they translate into a Supabase query so
 * only matching rows are returned.
 */
export async function GET(request: Request) {
  let supabase;
  try {
    supabase = getSupabaseAdmin();
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Not configured" },
      { status: 500 }
    );
  }

  const { searchParams } = new URL(request.url);
  const limit = Math.min(Math.max(Number(searchParams.get("limit")) || 50, 1), 200);

  let query = supabase
    .from("customers")
    .select(SELECT_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(limit);

  // Exact-ish column filters (partial, case-insensitive).
  for (const [param, column] of [
    ["company", "company"],
    ["role", "role"],
    ["email", "email"],
    ["full_name", "full_name"],
    ["team_size", "team_size"],
  ] as const) {
    const value = searchParams.get(param);
    if (value) query = query.ilike(column, `%${sanitize(value)}%`);
  }

  // Free-text search across name / email / company.
  const search = searchParams.get("search");
  if (search) {
    const term = sanitize(search);
    if (term) {
      query = query.or(
        `full_name.ilike.%${term}%,email.ilike.%${term}%,company.ilike.%${term}%`
      );
    }
  }

  const { data, error } = await query;
  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json(data ?? []);
}
