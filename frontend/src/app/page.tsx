
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://getmyserv-7qr5.onrender.com";

const categories = [
  "Technology",
  "Home Services",
  "Design",
  "Education",
  "Business",
  "Other",
];

type ServiceRequest = {
  id: number;
  title: string;
  description: string;
  category: string;
  budget: number;
  city: string;
  quotes: number;
  status: string;
};

type RequestApiItem = {
  id: number;
  title: string;
  description: string;
  category: string;
  budget: number;
  location: string;
  status: string;
  _count?: {
    quotes: number;
  };
};

type ServiceQuote = {
  id: number;
  provider: string;
  amount: number;
  message: string | null;
  createdAt: string;
  requestTitle: string;
  requestId: number;
};

type QuoteApiItem = {
  id: number;
  provider: string;
  amount: number;
  message: string | null;
  createdAt: string;
};

type RequestForm = {
  title: string;
  description: string;
  category: string;
  budget: string;
  city: string;
};

type QuoteForm = {
  provider: string;
  amount: string;
  message: string;
};

type RequestTableProps = {
  requests: ServiceRequest[];
  loading: boolean;
  statusStyle: (status: string) => string;
  handleStatusChange: (id: number, status: string) => Promise<void>;
  updatingId: number | null;
  onQuoteClick: (request: ServiceRequest) => void;
  title: string;
  subtitle: string;
};

type StatCardProps = {
  title: string;
  value: string | number;
  icon: string;
};

function formatRequest(item: RequestApiItem): ServiceRequest {
  return {
    id: item.id,
    title: item.title,
    description: item.description,
    category: item.category,
    budget: Number(item.budget),
    city: item.location,
    quotes: item._count?.quotes ?? 0,
    status:
      item.status === "OPEN"
        ? "Open"
        : item.status === "PENDING"
        ? "Pending"
        : item.status === "CLOSED"
        ? "Closed"
        : item.status,
  };
}

export default function Home() {
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [quotes, setQuotes] = useState<ServiceQuote[]>([]);

  const [activePage, setActivePage] = useState<
    "Dashboard" | "My Requests" | "Quotes"
  >("Dashboard");

  const [filter, setFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [showQuoteForm, setShowQuoteForm] = useState(false);

  const [selectedRequest, setSelectedRequest] =
    useState<ServiceRequest | null>(null);

  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [quoteSubmitting, setQuoteSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const [form, setForm] = useState<RequestForm>({
    title: "",
    description: "",
    category: "Technology",
    budget: "",
    city: "",
  });

  const [quoteForm, setQuoteForm] = useState<QuoteForm>({
    provider: "",
    amount: "",
    message: "",
  });

  const fetchRequests = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/api/requests`);

      if (!response.ok) {
        throw new Error("Failed to load requests.");
      }

      const data: RequestApiItem[] = await response.json();
      const formatted = data.map(formatRequest);

      setRequests(formatted);

      // Load quotes for every request.
      const quoteResults = await Promise.all(
        formatted.map(async (request): Promise<ServiceQuote[]> => {
          try {
            const quoteResponse = await fetch(
              `${API_URL}/api/requests/${request.id}/quotes`
            );

            if (!quoteResponse.ok) return [];

            const quoteData: QuoteApiItem[] =
              await quoteResponse.json();

            return quoteData.map((quote) => ({
              ...quote,
              requestTitle: request.title,
              requestId: request.id,
            }));
          } catch {
            return [];
          }
        })
      );

      setQuotes(quoteResults.flat());
    } catch {
      setError(
        "Unable to connect to the server. Please check that the backend is running."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchRequests();
  }, [fetchRequests]);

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

  async function handleStatusChange(id: number, status: string) {
    try {
      setUpdatingId(id);
      setError("");

      const response = await fetch(
        `${API_URL}/api/requests/${id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status: status.toUpperCase(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update status.");
      }

      setRequests((previous) =>
        previous.map((request) =>
          request.id === id ? { ...request, status } : request
        )
      );
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to update status."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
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

    if (
      Number(form.budget) <= 0 ||
      !Number.isFinite(Number(form.budget))
    ) {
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
          data.errors
            ?.map((item: { message: string }) => item.message)
            .join(", ") ||
            data.message ||
            "Failed to create request."
        );
      }

      setForm({
        title: "",
        description: "",
        category: "Technology",
        budget: "",
        city: "",
      });

      setShowForm(false);
      setActivePage("My Requests");

      await fetchRequests();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function openQuoteForm(request: ServiceRequest) {
    setSelectedRequest(request);
    setQuoteForm({
      provider: "",
      amount: "",
      message: "",
    });
    setError("");
    setShowQuoteForm(true);
  }

  async function handleQuoteSubmit(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();
    setError("");

    if (!selectedRequest) {
      setError("Please select a service request.");
      return;
    }

    if (
      !quoteForm.provider.trim() ||
      !quoteForm.amount ||
      Number(quoteForm.amount) <= 0 ||
      !Number.isFinite(Number(quoteForm.amount))
    ) {
      setError("Enter a valid provider name and quote amount.");
      return;
    }

    try {
      setQuoteSubmitting(true);

      const response = await fetch(
        `${API_URL}/api/requests/${selectedRequest.id}/quotes`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            provider: quoteForm.provider.trim(),
            amount: Number(quoteForm.amount),
            message: quoteForm.message.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to submit quote."
        );
      }

      setShowQuoteForm(false);
      setSelectedRequest(null);

      setQuoteForm({
        provider: "",
        amount: "",
        message: "",
      });

      await fetchRequests();
      setActivePage("Quotes");
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while submitting the quote."
      );
    } finally {
      setQuoteSubmitting(false);
    }
  }

  const navigation = [
    { name: "Dashboard" as const, icon: "▦" },
    { name: "My Requests" as const, icon: "▤" },
    { name: "Quotes" as const, icon: "◇" },
  ];

  function statusStyle(status: string) {
    if (status === "Open") return "bg-green-50 text-green-700";
    if (status === "Pending") return "bg-amber-50 text-amber-700";
    return "bg-slate-100 text-slate-600";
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
          {navigation.map((item) => (
            <button
              key={item.name}
              onClick={() => {
                setActivePage(item.name);
                setError("");
              }}
              className={`flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium transition ${
                activePage === item.name
                  ? "bg-blue-600 text-white"
                  : "text-slate-300 hover:bg-white/10"
              }`}
            >
              <span>{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        <div className="mt-auto hidden border-t border-white/10 p-5 md:block">
          <p className="text-xs text-slate-400">Logged in as</p>
          <p className="mt-1 font-medium">Muhammed Suhail</p>
          <p className="text-xs text-slate-400">
            Customer Account
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1 p-4 sm:p-6 md:ml-64 md:p-9">
        {/* Header */}
        <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm text-slate-500">
              GetMyServ / {activePage}
            </p>

            <h2 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
              {activePage}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {activePage === "Dashboard"
                ? "Manage your service requests in one place."
                : activePage === "My Requests"
                ? "View and manage all your service requests."
                : "View quotations received from service providers."}
            </p>
          </div>

          {activePage !== "Quotes" && (
            <button
              onClick={() => {
                setError("");
                setShowForm(true);
              }}
              className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
            >
              + Create Request
            </button>
          )}
        </header>

        {/* Dashboard */}
        {activePage === "Dashboard" && (
          <>
            <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                title="Total Requests"
                value={requests.length}
                icon="▤"
              />

              <StatCard
                title="Open Requests"
                value={
                  requests.filter((r) => r.status === "Open").length
                }
                icon="◷"
              />

              <StatCard
                title="Total Quotes"
                value={quotes.length}
                icon="◇"
              />

              <StatCard
                title="Total Budget"
                value={`AED ${totalBudget.toLocaleString("en-US")}`}
                icon="د.إ"
              />
            </section>

            <RequestTable
              requests={filteredRequests.slice(0, 5)}
              loading={loading}
              statusStyle={statusStyle}
              handleStatusChange={handleStatusChange}
              updatingId={updatingId}
              onQuoteClick={openQuoteForm}
              title="Recent Requests"
              subtitle="Your latest service requests."
            />

            <div className="mt-5 text-right">
              <button
                onClick={() => setActivePage("My Requests")}
                className="text-sm font-semibold text-blue-600 hover:text-blue-800"
              >
                View all requests →
              </button>
            </div>
          </>
        )}

        {/* My Requests */}
        {activePage === "My Requests" && (
          <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  All Requests
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Search, filter and update your requests.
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

            <div className="flex gap-2 overflow-x-auto border-b border-slate-100 px-5 py-4">
              {["All", ...categories].map((category) => (
                <button
                  key={category}
                  onClick={() => setFilter(category)}
                  className={`shrink-0 rounded-lg px-4 py-2 text-xs font-medium ${
                    filter === category
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>

            <RequestTable
              requests={filteredRequests}
              loading={loading}
              statusStyle={statusStyle}
              handleStatusChange={handleStatusChange}
              updatingId={updatingId}
              onQuoteClick={openQuoteForm}
              title="My Requests"
              subtitle=""
            />

            <div className="border-t border-slate-100 px-5 py-4 text-xs text-slate-500">
              Showing {filteredRequests.length} of {requests.length} requests
            </div>
          </section>
        )}

        {/* Quotes */}
        {activePage === "Quotes" && (
          <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-5">
              <h3 className="text-lg font-bold text-slate-900">
                Received Quotes
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Quotations submitted for your service requests.
              </p>
            </div>

            {loading ? (
              <p className="p-10 text-center text-slate-500">
                Loading quotes...
              </p>
            ) : quotes.length === 0 ? (
              <div className="p-12 text-center">
                <div className="mb-3 text-4xl text-slate-300">
                  ◇
                </div>

                <h3 className="font-semibold text-slate-800">
                  No quotes yet
                </h3>

                <p className="mt-2 text-sm text-slate-500">
                  Quotes from service providers will appear here.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[650px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-6 py-4">Provider</th>
                      <th className="px-6 py-4">Request</th>
                      <th className="px-6 py-4">Amount</th>
                      <th className="px-6 py-4">Message</th>
                      <th className="px-6 py-4">Date</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {quotes.map((quote) => (
                      <tr
                        key={quote.id}
                        className="hover:bg-slate-50"
                      >
                        <td className="px-6 py-5 font-semibold">
                          {quote.provider}
                        </td>

                        <td className="px-6 py-5">
                          {quote.requestTitle}
                        </td>

                        <td className="px-6 py-5 font-semibold">
                          AED{" "}
                          {Number(quote.amount).toLocaleString("en-US")}
                        </td>

                        <td className="px-6 py-5 text-slate-600">
                          {quote.message || "—"}
                        </td>

                        <td className="px-6 py-5 text-slate-500">
                          {new Date(
                            quote.createdAt
                          ).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* General Error Message */}
        {error && !showForm && !showQuoteForm && (
          <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        {/* Create Request Modal */}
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
                    className="flex-1 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    {submitting ? "Creating..." : "Create Request"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Submit Quote Modal */}
        {showQuoteForm && selectedRequest && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
            <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold text-slate-900">
                    Submit a Quote
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    Submit your quotation for {selectedRequest.title}.
                  </p>
                </div>

                <button
                  onClick={() => {
                    setShowQuoteForm(false);
                    setSelectedRequest(null);
                    setError("");
                  }}
                  className="text-2xl text-slate-400 hover:text-slate-700"
                  aria-label="Close quote form"
                >
                  ×
                </button>
              </div>

              <form
                onSubmit={handleQuoteSubmit}
                className="space-y-4"
              >
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Provider Name
                  </label>

                  <input
                    type="text"
                    required
                    minLength={2}
                    placeholder="Enter provider or company name"
                    value={quoteForm.provider}
                    onChange={(e) =>
                      setQuoteForm({
                        ...quoteForm,
                        provider: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Quote Amount (AED)
                  </label>

                  <input
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    placeholder="Enter your quotation amount"
                    value={quoteForm.amount}
                    onChange={(e) =>
                      setQuoteForm({
                        ...quoteForm,
                        amount: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Message
                  </label>

                  <textarea
                    rows={3}
                    placeholder="Describe your offer, service details or timeline..."
                    value={quoteForm.message}
                    onChange={(e) =>
                      setQuoteForm({
                        ...quoteForm,
                        message: e.target.value,
                      })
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
                      setShowQuoteForm(false);
                      setSelectedRequest(null);
                      setError("");
                    }}
                    className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold hover:bg-slate-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={quoteSubmitting}
                    className="flex-1 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    {quoteSubmitting
                      ? "Submitting..."
                      : "Submit Quote"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        <footer className="mt-8 text-center text-xs text-slate-400">
          © 2026 GetMyServ. All rights reserved.
        </footer>
      </main>
    </div>
  );
}

function RequestTable({
  requests,
  loading,
  statusStyle,
  handleStatusChange,
  updatingId,
  onQuoteClick,
  title,
  subtitle,
}: RequestTableProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 p-5">
        <h3 className="text-lg font-bold text-slate-900">
          {title}
        </h3>

        {subtitle && (
          <p className="mt-1 text-sm text-slate-500">
            {subtitle}
          </p>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1000px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-6 py-4">Request</th>
              <th className="px-6 py-4">Category</th>
              <th className="px-6 py-4">Budget</th>
              <th className="px-6 py-4">City</th>
              <th className="px-6 py-4">Quotes</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4">Action</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-6 py-12 text-center text-slate-500"
                >
                  Loading requests...
                </td>
              </tr>
            ) : requests.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-6 py-12 text-center text-slate-500"
                >
                  No requests found.
                </td>
              </tr>
            ) : (
              requests.map((request) => (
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
                    <select
                      value={request.status}
                      disabled={updatingId === request.id}
                      onChange={(e) =>
                        handleStatusChange(
                          request.id,
                          e.target.value
                        )
                      }
                      className={`rounded-full border-0 px-3 py-2 text-xs font-semibold outline-none ${statusStyle(
                        request.status
                      )}`}
                    >
                      <option value="Open">Open</option>
                      <option value="Pending">Pending</option>
                      <option value="Closed">Closed</option>
                    </select>
                  </td>

                  <td className="px-6 py-5">
                    <button
                      onClick={() => onQuoteClick(request)}
                      className="whitespace-nowrap rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
                    >
                      Submit Quote
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function StatCard({ title, value, icon }: StatCardProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">
          {title}
        </p>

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
