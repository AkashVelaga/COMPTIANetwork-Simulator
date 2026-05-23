"use client";

import { FormEvent, useEffect, useState } from "react";
import { Play, TerminalSquare } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { apiFetch } from "@/lib/api";

type Scenario = {
  id: string;
  title: string;
  objective: string;
  expectedCommands: string[];
};

type TerminalLine = {
  command: string;
  output: string;
  useful: boolean;
  hint: string;
};

export default function TerminalPage() {
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [selected, setSelected] = useState("dns-outage");
  const [command, setCommand] = useState("");
  const [lines, setLines] = useState<TerminalLine[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void load();
  }, []);

  async function load() {
    try {
      const data = await apiFetch<{ scenarios: Scenario[] }>("/terminal/scenarios");
      setScenarios(data.scenarios);
      setSelected(data.scenarios[0]?.id ?? "dns-outage");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load terminal scenarios");
    }
  }

  async function run(event: FormEvent) {
    event.preventDefault();
    if (!command.trim()) return;
    const current = command;
    setCommand("");
    try {
      const data = await apiFetch<{ output: string; useful: boolean; hint: string }>("/terminal/run", {
        method: "POST",
        body: JSON.stringify({ scenarioId: selected, command: current })
      });
      setLines((prev) => [...prev, { command: current, ...data }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Command failed");
    }
  }

  const scenario = scenarios.find((item) => item.id === selected);

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap gap-2">
          <Badge tone="info">ping</Badge>
          <Badge>tracert</Badge>
          <Badge>nslookup</Badge>
          <Badge>route</Badge>
          <Badge>nmap</Badge>
          <Badge>tcpdump</Badge>
        </div>
        <h1 className="mt-3 text-3xl font-semibold text-ink">Command Line Simulator</h1>
        {error ? <Card className="mt-5 border-rose-400/40 bg-rose-950/20 text-sm text-rose-200">{error}</Card> : null}

        <div className="mt-6 grid gap-5 lg:grid-cols-[330px_1fr]">
          <Card>
            <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-muted">Scenario</h2>
            <div className="mt-4 space-y-2">
              {scenarios.map((item) => (
                <button
                  key={item.id}
                  className={`w-full rounded-md border p-3 text-left text-sm transition ${selected === item.id ? "border-cyan-400 bg-cyan-400/10 text-cyan-100" : "border-borderline bg-panel2 text-muted hover:text-ink"}`}
                  onClick={() => {
                    setSelected(item.id);
                    setLines([]);
                  }}
                >
                  <span className="block font-medium">{item.title}</span>
                  <span className="mt-1 block text-xs leading-5">{item.objective}</span>
                </button>
              ))}
            </div>
            {scenario ? (
              <div className="mt-5 rounded-md border border-borderline bg-background p-3 text-xs leading-5 text-muted">
                {scenario.expectedCommands.map((cmd) => <div key={cmd}>{cmd}</div>)}
              </div>
            ) : null}
          </Card>

          <Card className="min-h-[560px]">
            <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-ink">
              <TerminalSquare className="h-5 w-5 text-emerald-300" />
              network-lab
            </div>
            <div className="min-h-[410px] rounded-md border border-borderline bg-black p-4 font-mono text-sm leading-6 text-emerald-200">
              {lines.length === 0 ? <div className="text-emerald-500">C:\&gt; _</div> : null}
              {lines.map((line, index) => (
                <div key={`${line.command}-${index}`} className="mb-4">
                  <div className="text-cyan-200">C:\&gt; {line.command}</div>
                  <pre className="mt-1 whitespace-pre-wrap text-emerald-100">{line.output}</pre>
                  <div className={line.useful ? "text-emerald-300" : "text-amber-300"}>{line.hint}</div>
                </div>
              ))}
            </div>
            <form onSubmit={run} className="mt-4 flex gap-2">
              <input
                className="h-11 flex-1 rounded-md border border-borderline bg-background px-3 font-mono text-sm text-ink outline-none focus:shadow-focus"
                value={command}
                onChange={(event) => setCommand(event.target.value)}
                placeholder="nslookup intranet.example.com"
              />
              <Button type="submit">
                <Play className="h-4 w-4" />
                Run
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
