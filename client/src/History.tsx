import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

type Item = { id: number; createdAt: string; answers: number };
const API = "http://localhost:4000";

export default function History() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API}/api/responses?limit=50`)
      .then(r => r.json())
      .then(d => setItems(d.items || []))
      .catch(e => setErr(String(e)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div>Loading…</div>;
  if (err) return <div className="text-red-600">Error: {err}</div>;
  if (!items.length) return <div>No prior submissions yet.</div>;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Previous submissions</h2>

      <div className="overflow-x-auto rounded-2xl bg-white shadow">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="text-left px-4 py-2">ID</th>
              <th className="text-left px-4 py-2">Submitted</th>
              <th className="text-left px-4 py-2">Answers</th>
              <th className="text-left px-4 py-2">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {items.map(it => (
              <tr key={it.id}>
                <td className="px-4 py-2">{it.id}</td>
                <td className="px-4 py-2">{new Date(it.createdAt).toLocaleString()}</td>
                <td className="px-4 py-2">{it.answers}</td>
                <td className="px-4 py-2">
                  <Link to={`/review/${it.id}`} className="px-3 py-1 rounded-xl border hover:bg-gray-50">
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
