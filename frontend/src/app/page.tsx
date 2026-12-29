
"use client";

import { useEffect, useMemo, useState } from "react";

const API_URL = "http://localhost:5003";

const categories = [
  "Technology",
  "Home Services",
  "Design",
  "Education",
  "Business",
  "Other",
];

function formatRequest(item) {
  return {
    id: item.id,
    title: item.title,
    description: item.description,
    category: item.category,
    budget: item.budget,
    city: item.location,
    quotes: item._count?.quotes ?? 0,
    status:
      item.status === "OPEN"
        ? "Open"
        : item.status === "IN_PROGRESS"
        ? "In Progress"
        : item.status,
  };
}

export default function Home() {
  const [requests, setRequests] = useState([]);
  const [filter, setFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "Technology",
    budget: "",
    city: "",
  });

  // Fetch requests from the backend
  useEffect(() => {
    async function fetchRequests() {
      try {
        setLoading(true);

        const response = await fetch(`${API_URL}/api/requests`);

        if (!response.ok) {
          throw new Error("Failed to load requests.");
        }

        const data = await response.json();

        setRequests(data.map(formatRequest));
      } catch (err) {
        setError(
          "Unable to connect to the server. Please check that the backend is running."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchRequests();
  }, []);

  // Search and category filtering
  const filteredRequests = useMemo(() => {
    return requests.filter((request) => {
      const matchesCategory =
        filter === "All" || request.category === filter;

      const matchesSearch =
        request.title.toLowerCase().includes(search.toLowerCase()) ||
        request.city.toLowerCase().includes(search.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [requests, filter, search]);

  const totalBudget = requests.reduce(
    (total, request) => total + request.budget,
    0
  );

  // Create a request in PostgreSQL
  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (
      !form.title.trim() ||
      !form.description.trim() ||
      !form.category ||
      !form.city.trim() ||
      !form.budget
    ) {
      setError("Please fill in all fields.");
      return;
    }

    if (Number(form.budget) <= 0 || !Number.isFinite(Number(form.budget))) {
      setError("Budget must be greater than zero.");
      return;
    }

    try {
      setSubmitting(true);

      const response = await fetch(`${API_URL}/api/requests`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: form.title.trim(),
          description: form.description.trim(),
          category: form.category,
          location: form.city.trim(),
          budget: Number(form.budget),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.errors?.map((item) => item.message).join(", ") ||
            data.message ||
            "Failed to create request."
        );
      }

      setRequests((prev) => [formatRequest(data.request), ...prev]);

      setForm({
        title: "",
        description: "",
        category: "Technology",
        budget: "",
        city: "",
      });

      setFilter("All");
      setSearch("");
      setShowForm(false);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f8fc] text-slate-800 md:flex">

      {/* Sidebar */}
      <aside className="w-full bg-[#111827] text-white md:fixed md:inset-y-0 md:left-0 md:flex md:w-64 md:flex-col">
        <div className="flex h-20 items-center gap-3 border-b border-white/10 px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-xl font-bold">
            G
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">
              GetMyServ
            </h1>
            <p className="text-xs text-slate-400">
              Service Marketplace
            </p>
          </div>
        </div>

        <nav className="flex gap-2 overflow-x-auto p-4 md:flex-col">
          <a
            href="#"
            className="flex shrink-0 items-center gap-3 rounded-xl bg-blue-600 px-4 py-3 text-sm font-medium"
          >
            <span>▦</span> Dashboard
          </a>
          <a
            href="#requests"
            className="flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-300 hover:bg-white/10"
          >
            <span>▤</span> My Requests
          </a>
          <a
            href="#requests"
            className="flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-300 hover:bg-white/10"
          >
            <span>◇</span> Quotes
          </a>
        </nav>

        <div className="mt-auto hidden border-t border-white/10 p-5 md:block">
          <p className="text-xs text-slate-400">Logged in as</p>
          <p className="mt-1 font-medium">Muhammed Suhail</p>
          <p className="text-xs text-slate-400">Customer Account</p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1 p-4 sm:p-6 md:ml-64 md:p-9">

        {/* Header */}
        <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm text-slate-500">Overview</p>
            <h2 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
              Dashboard
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Manage your service requests in one place.
            </p>
          </div>

          <button
            onClick={() => {
              setError("");
              setShowForm(true);
            }}
            className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            + Create Request
          </button>
        </header>

        {/* Statistics */}
        <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Total Requests" value={requests.length} icon="▤" />

          <StatCard
            title="Open Requests"
            value={requests.filter((r) => r.status === "Open").length}
            icon="◷"
          />

          <StatCard
            title="Total Quotes"
            value={requests.reduce((sum, r) => sum + r.quotes, 0)}
            icon="◇"
          />

          <StatCard
            title="Total Budget"
            value={`AED ${totalBudget.toLocaleString("en-US")}`}
            icon="د.إ"
          />
        </section>

        {/* Requests */}
        <section
          id="requests"
          className="rounded-2xl border border-slate-200 bg-white shadow-sm"
        >
          <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Recent Requests
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                View and manage your service requests.
              </p>
            </div>

            <input
              type="search"
              placeholder="Search requests..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-blue-500 sm:w-64"
            />
          </div>

          {/* Category Filter */}
          <div className="flex gap-2 overflow-x-auto border-b border-slate-100 px-5 py-4">
            {["All", ...categories].map((category) => (
              <button
                key={category}
                onClick={() => setFilter(category)}
                className={`shrink-0 rounded-lg px-4 py-2 text-xs font-medium transition ${
                  filter === category
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-4">Request</th>
                  <th className="px-6 py-4">Category</th>
                  <th className="px-6 py-4">Budget</th>
                  <th className="px-6 py-4">City</th>
                  <th className="px-6 py-4">Quotes</th>
                  <th className="px-6 py-4">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan="6" className="px-6 py-12 text-center text-slate-500">
                      Loading requests...
                    </td>
                  </tr>
                ) : (
                  <>
                    {filteredRequests.map((request) => (
                      <tr
                        key={request.id}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="px-6 py-5 font-semibold text-slate-800">
                          {request.title}
                        </td>
                        <td className="px-6 py-5 text-slate-600">
                          {request.category}
                        </td>
                        <td className="px-6 py-5 font-medium">
                          AED {request.budget.toLocaleString("en-US")}
                        </td>
                        <td className="px-6 py-5 text-slate-600">
                          {request.city}
                        </td>
                        <td className="px-6 py-5">
                          <span className="rounded-lg bg-blue-50 px-3 py-1.5 font-semibold text-blue-700">
                            {request.quotes}
                          </span>
                        </td>
                        <td className="px-6 py-5">
                          <span
                            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                              request.status === "Open"
                                ? "bg-green-50 text-green-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {request.status}
                          </span>
                        </td>
                      </tr>
                    ))}

                    {filteredRequests.length === 0 && (
                      <tr>
                        <td
                          colSpan="6"
                          className="px-6 py-12 text-center text-slate-500"
                        >
                          No requests found.
                        </td>
                      </tr>
                    )}
                  </>
                )}
              </tbody>
            </table>
          </div>

          <div className="border-t border-slate-100 px-5 py-4 text-xs text-slate-500">
            Showing {filteredRequests.length} of {requests.length} requests
          </div>
        </section>

        {/* Add Request Modal */}
        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
            <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold text-slate-900">
                    Create a Request
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Enter your service requirements.
                  </p>
                </div>

                <button
                  onClick={() => {
                    setShowForm(false);
                    setError("");
                  }}
                  className="text-2xl text-slate-400 hover:text-slate-700"
                  aria-label="Close form"
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Request Title
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    placeholder="e.g. Website Development"
                    value={form.title}
                    onChange={(e) =>
                      setForm({ ...form, title: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Description
                  </label>
                  <textarea
                    required
                    minLength={10}
                    rows={3}
                    placeholder="Describe the service you need..."
                    value={form.description}
                    onChange={(e) =>
                      setForm({ ...form, description: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
                  >
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Budget (AED)
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    step="0.01"
                    placeholder="Enter your budget"
                    value={form.budget}
                    onChange={(e) =>
                      setForm({ ...form, budget: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    City
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    placeholder="e.g. Dubai"
                    value={form.city}
                    onChange={(e) =>
                      setForm({ ...form, city: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                {error && (
                  <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                    {error}
                  </p>
                )}

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowForm(false);
                      setError("");
                    }}
                    className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold hover:bg-slate-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? "Creating..." : "Create Request"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {error && !showForm && (
          <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        <footer className="mt-8 text-center text-xs text-slate-400">
          © 2026 GetMyServ. All rights reserved.
        </footer>
      </main>
    </div>
  );
}

function StatCard({ title, value, icon }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-lg font-bold text-blue-600">
          {icon}
        </span>
      </div>
      <h3 className="mt-4 text-2xl font-bold text-slate-900">
        {value}
      </h3>
    </div>
  );
}
