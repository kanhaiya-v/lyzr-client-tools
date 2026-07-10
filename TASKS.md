# Lyzr Client Tools — Task List

Status legend: ✅ Done · 🟡 In progress · ⬜ Pending / backlog

---

## 1. Project setup
- ✅ Scaffold Next.js 16 (App Router, Turbopack) + React 19 + TypeScript
- ✅ Tailwind CSS v4 + ESLint
- ✅ shadcn/ui initialized (Base UI / Nova preset)
- ✅ Zustand for state management
- ✅ TanStack Query (React Query) with provider + devtools
- ✅ Sora as the UI font

## 2. App shell & layout
- ✅ `PageLayout` shell — collapsible side navigation + page header
- ✅ Collapsible `AppSidebar` with route-based nav
- ✅ Resizable two-pane `ChatLayout` (chat left, route sidebar right; draggable handle)
- ✅ Route → sidebar registry (`/` → Frontend Tool Calls)
- ✅ Removed legacy chat route; Frontend Tool Calls is the home route
- ✅ Fixed full-height layout — chat list scrolls internally (no page scroll)

## 3. Theming
- ✅ Initial "Aurora Glass" dark theme (animations + glassmorphism)
- ✅ Re-themed to soft monochrome (black/white/gray) glass
- ✅ Step-transition animation in the onboarding form (directional slide)

## 4. Onboarding form
- ✅ Multi-step form (Profile → Company → Details) in a single Zustand store
- ✅ State organized by step (`values` nested per step) + `currentStep` (step name) + `completedSteps`
- ✅ Validation on submit; jumps to first errored step
- ✅ Field validation — email format + full name must have first & last name
- ✅ Loading state during submit ("Submitting…")

## 5. Client tool registry
- ✅ Generic Zustand client-tool registry (`register` / `unregister` / `execute` / schemas)
- ✅ `useRegisterClientTool` hook (mount/unmount-scoped registration)
- ✅ `update_onboarding_form` tool (field updates + step navigation, validated)
- ✅ `submit_onboarding` tool
- ✅ Tool descriptions surface enum values + array item shapes

## 6. Chat integration (Lyzr agent API)
- ✅ Chat store (transcript) + `messageHistory`
- ✅ `sendChatMessage` via React Query mutation
- ✅ Passes `client_tools` (registered tool schemas)
- ✅ `system_prompt_variables`: `app_state`, `subagent_states_scope`, `tool_call_description`
- ✅ Handles both response shapes (text + tool-call, incl. tool-call **with** content)
- ✅ Tool-result round-trip (execute tool → send result back → loop until text)
- ✅ Distinct UI for tool-call messages vs normal replies

## 7. Session management
- ✅ In-memory session store — new `session_id` per refresh, stable within a session
- ✅ "New session" CTA — resets chat + onboarding, new session id
- ✅ CTA enabled only during an ongoing session

## 8. Supabase persistence
- ✅ `POST /api/onboarding` route handler (service-role key, server-side)
- ✅ Saves submissions to the `customers` table
- ✅ Shared `getSupabaseAdmin()` client

## 9. Customers API (Lyzr custom tool)
- ✅ `GET /api/customers` — list with simple filters (`search`, `company`, `role`, …, `limit`)
- ✅ `POST /api/customers/query` — structured query (`filters[]` of {column, operator, value}, `limit`, `order`)
- ✅ Column/operator whitelisting + value sanitization (no SQL injection)
- ✅ OpenAPI 3.0 schema served at `/customers.openapi.json` (both operations)
- ✅ Verified live through the ngrok tunnel
- ⬜ Register the tool in Lyzr Studio (attach to agent)
- ⬜ Optional: single-customer lookup (`GET /api/customers/{id}`)

## 10. Workspace workflows
- ✅ Global workspace store — `activeWorkflow` + `status` only (no data)
- ✅ Supported workflows typed: `customer_onboarding`, `customer_information`
- ✅ `set_active_workflow` tool (workflow + status only)
- ✅ Welcome screen by default (prompts user to chat)
- ✅ Sidebar routes by active workflow (welcome / onboarding form / table)
- ✅ Generic `DataTable` component (dynamic columns from data)
- ✅ Dedicated `customer_information` store + `set_customer_information` tool (sets data)
- ✅ `app_state` shares global workflow + active workflow's store
- ✅ `subagent_states_scope`: `customer_onboarding_agent` → onboarding, `customer_information_retreival_agent` → customer_information

## 11. Sample agents (specs)
- ✅ Manager / orchestrator agent spec (routing)
- ✅ User onboarding agent spec
- ✅ "Customer Directory" sample agent spec (tests the customers API tool)

---

## Pending / next
- ⬜ Register the customers OpenAPI tool in Lyzr Studio and attach to the agent
- ⬜ Deploy the app for a stable public URL (currently exposed via ngrok tunnel)
- ⬜ Confirm exact subagent ids in Lyzr match the scope keys
- ⬜ Remove dev-only `window` debug hooks (`clientTools`, `session`, `chat`, `workspace`) before production
- ⬜ Decide whether to keep both `listCustomers` (GET) and `queryCustomers` (POST) tools
