import { getSupabaseAdmin } from "@/lib/supabase-admin";

type OnboardingPayload = {
  fullName?: string;
  email?: string;
  company?: string;
  role?: string;
  teamSize?: string;
  useCase?: string;
};

/** Persist a completed onboarding submission into the `customers` table. */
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

  let body: OnboardingPayload;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const row = {
    full_name: body.fullName ?? "",
    email: body.email ?? "",
    company: body.company ?? "",
    role: body.role ?? "",
    team_size: body.teamSize ?? "",
    use_case: body.useCase ?? "",
  };

  const { error } = await supabase.from("customers").insert(row);

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json({ ok: true });
}
