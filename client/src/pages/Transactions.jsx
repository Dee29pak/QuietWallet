import { useEffect, useState } from "react";
import { ArrowDownLeft, ArrowDownRight, Plus, Receipt, Scale } from "lucide-react";
import { api } from "../api/client";
import CategoryBadge from "../components/CategoryBadge";

const CATEGORIES = [
  "food",
  "transport",
  "shopping",
  "utilities",
  "health",
  "entertainment",
  "investment",
  "income",
  "other",
  "uncategorized",
];

// Today's date in the user's own time zone, formatted for <input type="date">
const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};

const formatINR = (n) =>
  `₹${Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

const formatDate = (d) =>
  new Date(d).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

function Field({ label, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

function StatCard({ label, value, icon: Icon, tone }) {
  return (
    <div className="card flex items-center gap-4">
      <span
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone}`}
      >
        <Icon size={20} />
      </span>
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="truncate text-xl font-bold tracking-tight">{value}</p>
      </div>
    </div>
  );
}

export default function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [total, setTotal] = useState(0);
  const [form, setForm] = useState({
    amount: "",
    type: "debit",
    category: "food",
    merchant: "",
    description: "",
    date: today(),
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let ignore = false;

    api("/api/transactions")
      .then((data) => {
        if (!ignore) {
          setTransactions(data.transactions);
          setTotal(data.total);
        }
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [refreshKey]);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await api("/api/transactions", { method: "POST", body: form });
      setForm({ ...form, amount: "", merchant: "", description: "" });
      setRefreshKey((k) => k + 1); // re-run the effect to fetch the list again
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // Numbers worked out from the list. They are not stored in state.
  const moneyIn = transactions
    .filter((t) => t.type === "credit")
    .reduce((sum, t) => sum + t.amount, 0);
  const moneyOut = transactions
    .filter((t) => t.type === "debit")
    .reduce((sum, t) => sum + t.amount, 0);
  const net = moneyIn - moneyOut;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Transactions</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Add what you spend and earn, and keep everthing in one place.
        </p>
      </div>

      {error && (
        <p className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Money in"
          value={formatINR(moneyIn)}
          icon={ArrowDownLeft}
          tone="bg-success-soft text-success"
        />
        <StatCard
          label="Money out"
          value={formatINR(moneyOut)}
          icon={ArrowDownRight}
          tone="bg-danger-soft text-danger"
        />
        <StatCard
          label="Net"
          value={`${net < 0 ? "-" : ""}${formatINR(Math.abs(net))}`}
          icon={Scale}
          tone="bg-primary-soft text-primary"
        />
      </div>

      {total > transactions.length && (
        <p className="-mt-3 text-xs text-muted-foreground">
          These cards add up the {transactions.length} latest of your {total}{" "}
          transactions. Full monthly totals arrive with the analytics on Day 8.
        </p>
      )}

      <form onSubmit={handleSubmit} className="card space-y-4">
        <h2 className="text-lg font-semibold">Add a transaction</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Amount (₹)">
            <input
              name="amount"
              type="number"
              min="0"
              step="0.01"
              placeholder="450"
              value={form.amount}
              onChange={handleChange}
              required
              className="field"
            />
          </Field>

          <Field label="Type">
            <select
              name="type"
              value={form.type}
              onChange={handleChange}
              className="field"
            >
              <option value="debit">Debit (money out)</option>
              <option value="credit">Credit (money in)</option>
            </select>
          </Field>

          <Field label="Category">
            <select
              name="category"
              value={form.category}
              onChange={handleChange}
              className="field"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Date">
            <input
              name="date"
              type="date"
              value={form.date}
              onChange={handleChange}
              required
              className="field"
            />
          </Field>

          <Field label="Merchant">
            <input
              name="merchant"
              placeholder="e.g. Zomato"
              value={form.merchant}
              onChange={handleChange}
              className="field"
            />
          </Field>

          <Field label="Description">
            <input
              name="description"
              placeholder="Optional note"
              value={form.description}
              onChange={handleChange}
              className="field"
            />
          </Field>
        </div>

        <button type="submit" disabled={saving} className="btn-primary gap-2">
          <Plus size={16}/>
          {saving ? "Saving..." : "Add transaction"}
        </button>
      </form>

      <section className="card">
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 className="text-lg font-semibold">Recent transactions</h2>
          {!loading && total > 0 && (
            <span className="text-sm text-muted-foreground">
              Showing {transactions.length} of {total}
            </span>
          )}
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Loading...</p>
        ) : transactions.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Receipt size={22}/>
            </span>
            <p className="font-medium">No transactions yet</p>
            <p className="text-sm text-muted-foreground">Add your first one using the form above.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-muted-foreground">
                  <th className="pb-3 pr-4 font-medium">Date</th>
                  <th className="pb-3 pr-4 font-medium">Details</th>
                  <th className="pb-3 pr-4 font-medium">Category</th>
                  <th className="pb-3 pr-4 font-medium">Amount</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((t) => (
                  <tr key={t._id} className="border-t border-border transition-colors hover:bg-muted/50">
                    <td className="whitespace-nowrap py-3 pr-4 text-muted-foreground">
                      {formatDate(t.date)}
                    </td>
                    <td className="max-w-[16rem] py-3 pr-4">
                      <p className="truncate font-medium">{t.merchant || t.description || "-"}</p>
                      {t.merchant && t.description && (
                        <p className="truncate text-xs text-muted-foreground">{t.description}</p>
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      <CategoryBadge category={t.category}/>
                    </td>
                    <td 
                    className={`whitespace-nowrap py-3 text-right font-semibold tabular-nums ${
                      t.type === "debit" ? "text-danger" : "text-success"
                    }`}
                    >
                      {t.type === "debit" ? "-" : "+"}
                      {formatINR(t.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
