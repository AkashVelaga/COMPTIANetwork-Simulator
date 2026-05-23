"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

type Rule = {
  action: "allow" | "deny";
  source: string;
  destination: string;
  protocol: string;
  port: string;
};

const blankRule: Rule = {
  action: "allow",
  source: "10.30.10.0/24",
  destination: "any",
  protocol: "tcp",
  port: "443"
};

export function AclBuilder({
  config,
  value,
  onChange
}: {
  config?: Record<string, unknown>;
  value?: unknown;
  onChange: (answer: unknown) => void;
}) {
  const available = useMemo(() => {
    const rules = Array.isArray(config?.rules) ? (config.rules as Rule[]) : [];
    return rules.length ? rules : [blankRule];
  }, [config]);
  const [rules, setRules] = useState<Rule[]>(Array.isArray((value as { rawRules?: Rule[] })?.rawRules) ? ((value as { rawRules: Rule[] }).rawRules) : [available[0]]);

  function update(next: Rule[]) {
    setRules(next);
    onChange({
      rawRules: next,
      allow: next.filter((rule) => rule.action === "allow").map(ruleText),
      deny: next.filter((rule) => rule.action === "deny").map(ruleText)
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {available.map((rule, index) => (
          <button
            key={`${rule.action}-${rule.source}-${rule.destination}-${rule.port}-${index}`}
            className="rounded-md border border-borderline bg-panel2 px-3 py-2 text-left text-xs text-muted hover:border-cyan-400/40 hover:text-ink"
            onClick={() => update([...rules, rule])}
            type="button"
          >
            <span className={rule.action === "allow" ? "text-emerald-300" : "text-rose-300"}>{rule.action.toUpperCase()}</span>{" "}
            {rule.source} to {rule.destination} {rule.protocol}/{rule.port}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-md border border-borderline">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-panel2 text-xs uppercase tracking-[0.12em] text-muted">
            <tr>
              <th className="px-3 py-2 text-left">Action</th>
              <th className="px-3 py-2 text-left">Source</th>
              <th className="px-3 py-2 text-left">Destination</th>
              <th className="px-3 py-2 text-left">Protocol</th>
              <th className="px-3 py-2 text-left">Port</th>
              <th className="w-12 px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {rules.map((rule, index) => (
              <tr key={index} className="border-t border-borderline">
                <td className="px-3 py-2">
                  <select
                    className="w-full rounded-md border border-borderline bg-background px-2 py-1 text-ink"
                    value={rule.action}
                    onChange={(event) => update(rules.map((item, i) => (i === index ? { ...item, action: event.target.value as Rule["action"] } : item)))}
                  >
                    <option value="allow">allow</option>
                    <option value="deny">deny</option>
                  </select>
                </td>
                {(["source", "destination", "protocol", "port"] as const).map((field) => (
                  <td key={field} className="px-3 py-2">
                    <input
                      className="w-full rounded-md border border-borderline bg-background px-2 py-1 text-ink"
                      value={rule[field]}
                      onChange={(event) => update(rules.map((item, i) => (i === index ? { ...item, [field]: event.target.value } : item)))}
                    />
                  </td>
                ))}
                <td className="px-3 py-2">
                  <Button variant="ghost" size="icon" onClick={() => update(rules.filter((_, i) => i !== index))} type="button" title="Remove rule">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between">
        <Badge tone="info">Implicit deny applies</Badge>
        <Button variant="secondary" size="sm" onClick={() => update([...rules, blankRule])} type="button">
          <Plus className="h-4 w-4" />
          Add Rule
        </Button>
      </div>
    </div>
  );
}

function ruleText(rule: Rule) {
  return `${rule.source} -> ${rule.destination} ${rule.protocol}/${rule.port}`;
}
