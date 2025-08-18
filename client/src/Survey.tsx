import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

type QuestionType = "text" | "number" | "radio" | "select" | "checkbox";
type Question = {
  id: string;
  title: string;
  description?: string;
  type: QuestionType;
  required?: boolean;
  options?: string[];
  min?: number;
  max?: number;
  pattern?: string;
};

const API = "http://localhost:4000";

export default function Survey() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [idx, setIdx] = useState(0);
  const navigate = useNavigate();

  // focus the input for each question when the page changes
  const focusRef = useRef<HTMLInputElement | HTMLSelectElement | null>(null);

  useEffect(() => {
    fetch(`${API}/api/questions`)
      .then(r => r.json())
      .then(d => {
        setQuestions(d.questions || []);
        setLoading(false);
      });
  }, []);

  function setAnswer(qid: string, v: string) {
    setAnswers(a => ({ ...a, [qid]: v }));
    setErrors(e => ({ ...e, [qid]: "" })); // clear any error for this field
  }

  function toggleCheckbox(q: Question, opt: string) {
    const current = answers[q.id] || "";
    const set = new Set(current.split(",").map(s => s.trim()).filter(Boolean));
    if (set.has(opt)) set.delete(opt); else set.add(opt);
    setAnswer(q.id, Array.from(set).join(","));
  }

  function validateOne(q: Question, raw: string | undefined): string | null {
    const v = (raw ?? "").trim();
    if (q.required && !v) return "This field is required.";

    if (q.type === "number" && v) {
      const n = Number(v);
      if (Number.isNaN(n)) return "Please enter a valid number.";
      if (q.min != null && n < q.min) return `Must be at least ${q.min}.`;
      if (q.max != null && n > q.max) return `Must be at most ${q.max}.`;
    }

    if ((q.type === "radio" || q.type === "select") && v && q.options && !q.options.includes(v)) {
      return "Invalid option.";
    }

    if (q.type === "checkbox") {
      if (q.required && !v) return "Please select at least one option.";
      if (v && q.options) {
        const chosen = v.split(",").map(s => s.trim()).filter(Boolean);
        const invalid = chosen.find(x => !q.options!.includes(x));
        if (invalid) return "Invalid option selected.";
      }
    }

    if (q.pattern && v) {
      try {
        const re = new RegExp(q.pattern);
        if (!re.test(v)) return "Value is not in the expected format.";
      } catch { /* ignore bad regex */ }
    }

    return null;
  }

  // Back never validates; Next validates current question.
  function goPrev() {
    setIdx(i => Math.max(0, i - 1));
  }
  function goNext() {
    const q = questions[idx];
    const msg = validateOne(q, answers[q.id]);
    if (msg) { setErrors(e => ({ ...e, [q.id]: msg })); return; }
    setIdx(i => Math.min(questions.length - 1, i + 1));
  }

  async function submit() {
    for (const q of questions) {
      const msg = validateOne(q, answers[q.id]);
      if (msg) {
        setErrors(e => ({ ...e, [q.id]: msg }));
        setIdx(questions.findIndex(qq => qq.id === q.id));
        alert(`Please fix: ${q.title}`);
        return;
      }
    }
    const res = await fetch(`${API}/api/responses`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers })
    });
    const json = await res.json();
    navigate(`/review/${json.id}`);
  }

  // Keyboard: Left/Right arrows; Enter for text/number to advance.
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") { e.preventDefault(); goPrev(); }
      if (e.key === "ArrowRight") { e.preventDefault(); goNext(); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [idx, answers, questions]);

  // Focus the current input when idx changes
  useEffect(() => { focusRef.current?.focus(); }, [idx]);

  const progress = useMemo(() => {
    const req = questions.filter(q => q.required).length || 1;
    const answered = questions.filter(q => q.required && !!(answers[q.id]?.trim())).length;
    return Math.round((answered / req) * 100);
  }, [questions, answers]);

  if (loading) return <div className="mt-4">Loading…</div>;
  if (!questions.length) return <div>No questions.</div>;

  const q = questions[idx];
  const err = errors[q.id] || "";

  return (
    <div className="space-y-6">
      {/* Sticky progress + mobile stepper */}
      <div className="sticky top-0 z-10 bg-gray-50/80 backdrop-blur pt-2">
        <div className="h-2 bg-gray-200 rounded">
          <div className="h-2 bg-blue-600 rounded" style={{ width: `${progress}%` }} />
        </div>
        <div className="text-sm text-gray-600 mt-1">{progress}% complete</div>
        <div className="sm:hidden mt-2 flex gap-1 justify-center">
          {questions.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full ${i <= idx ? "bg-blue-600" : "bg-gray-300"}`}
              style={{ width: `${100 / Math.min(questions.length, 10)}%` }}
            />
          ))}
        </div>
      </div>

      <div className="p-5 rounded-2xl bg-white shadow max-w-2xl mx-auto">
        <div className="text-sm text-gray-500">Question {idx + 1} of {questions.length}</div>

        <h2 className="text-xl font-semibold mt-1">
          {q.title}{q.required && <span className="text-red-600"> *</span>}
        </h2>
        {q.description && <p className="text-gray-600 mt-1">{q.description}</p>}

        <div className="mt-4">
          <Field
            question={q}
            value={answers[q.id] ?? ""}
            onChange={(v) => setAnswer(q.id, v)}
            onToggle={(opt) => toggleCheckbox(q, opt)}
            inputRef={focusRef}
            onAdvance={goNext} // auto-advance for radio/select, Enter on text/number
          />
          {err && <p className="text-sm text-red-600 mt-2" role="alert">{err}</p>}
          {q.type === "number" && (q.min != null || q.max != null) && (
            <p className="text-xs text-gray-500 mt-1">
              {q.min != null ? `Min ${q.min}` : ""}{q.min != null && q.max != null ? " · " : ""}{q.max != null ? `Max ${q.max}` : ""}
            </p>
          )}
        </div>

        {/* Buttons (stack on mobile) */}
        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-between">
          <button
            className="px-4 py-2 rounded-xl border disabled:opacity-50"
            onClick={goPrev}
            disabled={idx === 0}
          >
            Previous
          </button>

          {idx < questions.length - 1 ? (
            <button
              className="px-4 py-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
              onClick={goNext}
            >
              Next
            </button>
          ) : (
            <button
              className="px-4 py-2 rounded-xl bg-green-600 text-white hover:bg-green-700"
              onClick={submit}
            >
              Submit
            </button>
          )}
        </div>
      </div>

      <div className="text-xs text-gray-500 text-center">
        Your answers are saved after you click Submit.
      </div>
    </div>
  );
}

function Field({
  question, value, onChange, onToggle, inputRef, onAdvance
}: {
  question: Question;
  value: string;
  onChange: (v: string) => void;
  onToggle: (opt: string) => void;
  inputRef: React.MutableRefObject<HTMLInputElement | HTMLSelectElement | null>;
  onAdvance: () => void;
}) {
  const base = "mt-2 w-full rounded-xl border px-3 py-2";

  if (question.type === "text") {
    return (
      <input
        ref={inputRef as React.MutableRefObject<HTMLInputElement | null>}
        className={base}
        value={value}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onAdvance(); } }}
        onChange={e => onChange(e.target.value)}
        aria-required={!!question.required}
        aria-invalid={false}
        placeholder={question.title}
      />
    );
  }

  if (question.type === "number") {
    return (
      <input
        ref={inputRef as React.MutableRefObject<HTMLInputElement | null>}
        type="number"
        className={base}
        value={value}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onAdvance(); } }}
        onChange={e => onChange(e.target.value)}
        aria-required={!!question.required}
        inputMode="numeric"
      />
    );
  }

  if (question.type === "radio") {
    return (
      <div className="mt-3 space-y-2">
        {(question.options || []).map(opt => (
          <label key={opt} className="flex items-center gap-2">
            <input
              type="radio"
              name={`q-${question.id}`}
              value={opt}
              checked={value === opt}
              onChange={() => { onChange(opt); setTimeout(onAdvance, 0); }}
            />
            <span>{opt}</span>
          </label>
        ))}
      </div>
    );
  }

  if (question.type === "select") {
    return (
      <select
        ref={inputRef as React.MutableRefObject<HTMLSelectElement | null>}
        className={base}
        value={value}
        onChange={e => { onChange(e.target.value); if (e.target.value) onAdvance(); }}
        aria-required={!!question.required}
      >
        <option value="">Select…</option>
        {(question.options || []).map(opt => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
      </select>
    );
  }

  if (question.type === "checkbox") {
    const selected = new Set(value.split(",").map(s => s.trim()).filter(Boolean));
    return (
      <div className="mt-3 space-y-2">
        {(question.options || []).map(opt => (
          <label key={opt} className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={selected.has(opt)}
              onChange={() => onToggle(opt)}
            />
            <span>{opt}</span>
          </label>
        ))}
      </div>
    );
  }

  return <div>Unsupported field</div>;
}
