import Link from "next/link";
import {
  ArrowRight,
  Boxes,
  Hand,
  PlugZap,
  PlayCircle,
  ScrollText,
  Wrench,
  Zap,
} from "lucide-react";

import { CodeBlock } from "@/components/docs/code-block";

const HERO_SNIPPET = `import { z } from "zod";
import { useRegisterLyzrClientTool } from "lyzr-client-tools";

useRegisterLyzrClientTool({
  name: "change_background",
  type: "function",
  description: "Change the page background color.",
  parameters: z.object({ color: z.string().describe("A CSS color") }),
  handler: ({ color }) => {
    document.body.style.background = color;
    return \`Background set to \${color}.\`;
  },
});`;

const FEATURES = [
  {
    icon: Boxes,
    title: "Tool Registry",
    desc: "A reactive registry that holds your client tools and produces the exact payloads Lyzr expects.",
    href: "/docs/tool-registry",
  },
  {
    icon: Wrench,
    title: "Typed registration",
    desc: "Register tools with a Standard Schema (Zod, Valibot, ArkType) — converted to JSON Schema for the agent.",
    href: "/docs/registering-tools",
  },
  {
    icon: ScrollText,
    title: "client_tools + descriptions",
    desc: "Generate the OpenAI-format client_tools and compact tool_call_description with one call each.",
    href: "/docs/tool-payloads",
  },
  {
    icon: Zap,
    title: "Execution",
    desc: "Turn a batch of tool calls into ordered Lyzr tool-result messages — parsed, run, and wrapped.",
    href: "/docs/executing-tool-calls",
  },
  {
    icon: Hand,
    title: "Human-in-the-loop",
    desc: "Pause a tool call on a Promise, render your own UI, and resume with the user's response.",
    href: "/docs/human-in-the-loop",
  },
  {
    icon: PlugZap,
    title: "Transport-agnostic",
    desc: "Bring your own fetch — chat API, stream API, or a proxy. The library owns tools, not the network.",
    href: "/docs/provider",
  },
];

const FLOW = [
  { step: "01", label: "Register", detail: "Declare tools with schema + handler" },
  { step: "02", label: "Expose", detail: "Send client_tools to the agent" },
  { step: "03", label: "Execute", detail: "Run the agent's tool calls locally" },
  { step: "04", label: "Respond", detail: "Send results back, loop to a reply" },
];

export default function Overview() {
  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-4xl px-6 py-14 md:px-10">
        {/* Hero */}
        <section className="animate-fade-up">
          <span className="glass-soft inline-flex items-center gap-2 rounded-full px-3 py-1 font-mono text-[11px] tracking-wide text-muted-foreground">
            <span className="size-1.5 rounded-full bg-foreground/70" />
            React toolkit for Lyzr agents
          </span>
          <h1 className="mt-5 font-heading text-4xl font-semibold leading-[1.05] tracking-tight md:text-6xl">
            Client tools,
            <br />
            <span className="text-muted-foreground">without the wiring.</span>
          </h1>
          <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-muted-foreground md:text-base">
            <span className="font-mono text-foreground">lyzr-client-tools</span>{" "}
            is a small, headless React library for building client-side tools
            that a Lyzr agent can call — a reactive registry, Standard-Schema
            typing, payload generation, execution, and human-in-the-loop, with
            the network left entirely to you.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href="/docs/getting-started"
              className="group inline-flex items-center gap-2 rounded-xl bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white shadow-[0_8px_24px_-12px_oklch(0.145_0_0/0.5)] transition-transform hover:scale-[1.02] active:scale-[0.98]"
            >
              Get started
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/examples/frontend-tool-calls"
              className="glass-soft glass-hover inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium"
            >
              <PlayCircle className="size-4" />
              Live example
            </Link>
          </div>

          <div className="mt-4">
            <CodeBlock
              filename="terminal"
              lang="bash"
              code="npm install lyzr-client-tools"
            />
          </div>
        </section>

        {/* Hero code */}
        <section
          className="animate-fade-up mt-12"
          style={{ animationDelay: "120ms" }}
        >
          <div className="mb-3 flex items-center gap-2 text-[13px] text-muted-foreground">
            <span className="font-mono text-[11px] uppercase tracking-[0.16em]">
              At a glance
            </span>
            <span className="h-px flex-1 bg-[var(--glass-border)]" />
          </div>
          <CodeBlock filename="register-a-tool.tsx" code={HERO_SNIPPET} />
        </section>

        {/* The flow */}
        <section
          className="animate-fade-up mt-12"
          style={{ animationDelay: "180ms" }}
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {FLOW.map((f) => (
              <div key={f.step} className="glass-soft rounded-2xl p-4">
                <span className="font-mono text-[11px] text-muted-foreground/60">
                  {f.step}
                </span>
                <p className="mt-1 font-heading text-sm font-semibold tracking-tight">
                  {f.label}
                </p>
                <p className="mt-1 text-[12.5px] leading-snug text-muted-foreground">
                  {f.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section
          className="animate-fade-up mt-14"
          style={{ animationDelay: "240ms" }}
        >
          <h2 className="font-heading text-xl font-semibold tracking-tight">
            What&apos;s inside
          </h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <Link
                key={f.title}
                href={f.href}
                className="glass-soft glass-hover group/feat flex flex-col rounded-2xl p-5"
              >
                <div className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-neutral-700 to-neutral-900 text-white shadow-[0_6px_16px_-8px_oklch(0.145_0_0/0.5)]">
                  <f.icon className="size-4" />
                </div>
                <p className="mt-3.5 font-heading text-sm font-semibold tracking-tight">
                  {f.title}
                </p>
                <p className="mt-1.5 flex-1 text-[13px] leading-snug text-muted-foreground">
                  {f.desc}
                </p>
                <span className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-medium text-foreground/70 transition-colors group-hover/feat:text-foreground">
                  Read more
                  <ArrowRight className="size-3.5 transition-transform group-hover/feat:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        <footer className="mt-16 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--glass-border)] pt-6 text-[12.5px] text-muted-foreground">
          <span>
            <span className="font-mono">lyzr-client-tools</span> · headless
            React bindings for Lyzr client tools · MIT
          </span>
          <span>Maintained by kanahaiya</span>
        </footer>
      </div>
    </div>
  );
}
