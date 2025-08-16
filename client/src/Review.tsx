import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";

const API = "http://localhost:4000";

type Row = { question: string; value: string };
type Resp = { id: number; createdAt: string; answers: Row[] };

export default function Review() {
  const { id } = useParams();
  const [data, setData] = useState<Resp | null>(null);

  useEffect(() => {
    fetch(`${API}/api/responses/${id}`)
      .then(r => r.json())
      .then(setData);
  }, [id]);

  if (!data) return <div className="mt-4">Loading…</div>;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Your submission</h2>
      <div className="text-sm text-gray-600">ID: {data.id}</div>
      <div className="rounded-2xl bg-white shadow divide-y">
        {data.answers.map((a, i) => (
          <div key={i} className="p-4">
            <div className="text-sm text-gray-500">{a.question}</div>
            <div>{a.value || <span className="text-gray-400">(blank)</span>}</div>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <Link to="/" className="inline-block px-4 py-2 border rounded-xl">New survey</Link>
        <Link to="/history" className="inline-block px-4 py-2 border rounded-xl">All submissions</Link>
      </div>
    </div>
  );
}
