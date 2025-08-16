import { Link, Outlet } from "react-router-dom";

export default function App() {
  return (
    <div className="min-h-screen mx-auto max-w-3xl p-6">
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">Waterlily Survey (MVP)</h1>
          <p className="text-sm text-gray-600">Demographic intake (demo)</p>
        </div>
        <nav className="flex gap-2">
          <Link to="/" className="px-3 py-1.5 rounded-xl border hover:bg-gray-50">New survey</Link>
          <Link to="/history" className="px-3 py-1.5 rounded-xl border hover:bg-gray-50">History</Link>
        </nav>
      </header>

      <main className="mt-4">
        <Outlet />
      </main>
    </div>
  );
}
