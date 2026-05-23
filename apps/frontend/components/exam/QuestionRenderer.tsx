"use client";

import { AclBuilder } from "@/components/pbq/AclBuilder";
import { Badge } from "@/components/ui/badge";
import type { ExamItem, Question } from "@/lib/types";

export function QuestionRenderer({
  item,
  value,
  submitted,
  onChange
}: {
  item: ExamItem;
  value: unknown;
  submitted: boolean;
  onChange: (value: unknown) => void;
}) {
  const question = item.question;
  const options = Array.isArray(question.options) ? question.options as Array<{ id: string; text: string }> : [];
  const answerArray = Array.isArray(value) ? value as string[] : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="info">{question.domain}</Badge>
        <Badge>{question.topic}</Badge>
        <Badge tone={question.difficulty === "HARD_PBQ" ? "bad" : "warn"}>{question.type.replaceAll("_", " ")}</Badge>
      </div>

      {question.scenario ? <p className="rounded-md border border-borderline bg-panel2 p-4 text-sm leading-6 text-muted">{question.scenario}</p> : null}
      <h2 className="text-xl font-semibold leading-8 text-ink">{question.stem}</h2>
      {question.commandOutput ? <pre className="overflow-x-auto rounded-md border border-borderline bg-black p-4 text-sm leading-6 text-emerald-200">{question.commandOutput}</pre> : null}

      {question.type === "PBQ" || question.type === "TROUBLESHOOTING_LAB" ? (
        <AclBuilder config={question.pbqConfig} value={value} onChange={onChange} />
      ) : question.type === "MATCHING" || question.type === "DRAG_DROP" ? (
        <MatchingQuestion question={question} value={value} onChange={onChange} />
      ) : question.type === "MULTIPLE_RESPONSE" ? (
        <div className="grid gap-3">
          {options.map((option) => (
            <label key={option.id} className="flex cursor-pointer items-start gap-3 rounded-md border border-borderline bg-panel2 p-4 text-sm text-ink hover:border-cyan-400/40">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4"
                checked={answerArray.includes(option.id)}
                onChange={(event) => {
                  onChange(event.target.checked ? [...answerArray, option.id] : answerArray.filter((id) => id !== option.id));
                }}
              />
              <span><span className="font-semibold">{option.id}.</span> {option.text}</span>
            </label>
          ))}
        </div>
      ) : (
        <div className="grid gap-3">
          {options.map((option) => (
            <label key={option.id} className="flex cursor-pointer items-start gap-3 rounded-md border border-borderline bg-panel2 p-4 text-sm text-ink hover:border-cyan-400/40">
              <input
                type="radio"
                className="mt-1 h-4 w-4"
                name={question.id}
                checked={value === option.id}
                onChange={() => onChange(option.id)}
              />
              <span><span className="font-semibold">{option.id}.</span> {option.text}</span>
            </label>
          ))}
        </div>
      )}

      {submitted ? <Explanation question={question} /> : null}
    </div>
  );
}

function MatchingQuestion({ question, value, onChange }: { question: Question; value: unknown; onChange: (value: unknown) => void }) {
  const opts = question.options as { prompts?: string[]; draggable?: string[]; choices?: string[]; targets?: string[] };
  const prompts = opts.prompts ?? opts.draggable ?? [];
  const choices = opts.choices ?? opts.targets ?? [];
  const answer = (value && typeof value === "object" ? value : {}) as Record<string, string>;

  return (
    <div className="grid gap-3">
      {prompts.map((prompt) => (
        <div key={prompt} className="grid gap-3 rounded-md border border-borderline bg-panel2 p-4 sm:grid-cols-[220px_1fr] sm:items-center">
          <div className="font-medium text-ink">{prompt}</div>
          <select
            className="h-10 rounded-md border border-borderline bg-background px-3 text-sm text-ink"
            value={answer[prompt] ?? ""}
            onChange={(event) => onChange({ ...answer, [prompt]: event.target.value })}
          >
            <option value="">Select match</option>
            {choices.map((choice) => (
              <option key={choice} value={choice}>{choice}</option>
            ))}
          </select>
        </div>
      ))}
    </div>
  );
}

function Explanation({ question }: { question: Question }) {
  const explanation = question.explanation ?? {};
  return (
    <div className="rounded-md border border-cyan-400/30 bg-cyan-400/10 p-4">
      <h3 className="text-sm font-semibold text-cyan-200">Explanation</h3>
      <p className="mt-2 text-sm leading-6 text-ink">{String(explanation.correct ?? "Review the selected objective and compare it with the expected answer.")}</p>
      {explanation.protocolDetails ? <p className="mt-2 text-sm text-muted">{String(explanation.protocolDetails)}</p> : null}
      {explanation.osiLayer ? <p className="mt-2 text-sm text-muted">OSI: {String(explanation.osiLayer)}</p> : null}
      {explanation.examTip ? <p className="mt-2 text-sm text-amber-200">Tip: {String(explanation.examTip)}</p> : null}
    </div>
  );
}
