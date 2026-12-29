import { useEffect, useState } from "react";
import { api } from "../api/client";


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

const today = () => new Date().toISOString().slice(0, 10);

const inputClass = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500";

export default function Transactions() {

  const [transactions, setTransactions] = useState([]);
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

  // async function loadTransactions() {
  //   try {
  //     const data = await api("/api/transactions");
  //     setTransactions(data.transactions);
  //   } catch (err) {
  //     setError(err.message);
  //   } finally {
  //     setLoading(false);
  //   }
  // }

  // Runs once when the page opens
  // useEffect(() => {
  //   loadTransactions();
  // }, []);

  useEffect(() => {
    let ignore = false;

    api("/api/transactions")
    .then((data) => {
      if(!ignore) setTransactions(data.transactions);
    })
    .catch((err) => {
      if(!ignore) setError(err.message);
    })
    .finally(() => {
      if(!ignore) setLoading(false);
    });
     return () => {
      ignore = true;
     };
  }, [refreshKey]);

  function handleChange(e) {
    setForm({...form, [e.target.name]: e.target.value});
  }

   async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await api("/api/transactions", {method: "POST", body: form});
      setForm({...form, amount: "", merchant: "", description: ""});
      setRefreshKey((k) => k + 1);  // re-run the effect to fetch the list again
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-6">
      <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl bg-white p-5 shadow">
        <h2 className="text-lg font-semibold text-slate-900">Add a transaction</h2>

        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        <div className="grid gap-3 sm:grid-cols-2">
          <input name="amount" type="number" min="0" step="0.01" placeholder="Amount (₹)" value={form.amount} onChange={handleChange} required className={inputClass}/>
          <select name="type" value={form.type} onChange={handleChange} className={inputClass}>
            <option value="debit">Debit (money out)</option>
            <option value="credit">Credit (money in)</option>
          </select>
          <select name="category" value={form.category} onChange={handleChange} className={inputClass}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input name="date" type="date" value={form.date} onChange={handleChange} required className={inputClass}/>
          <input name="merchant" placeholder="Merchant (e.g Zomato)" value={form.merchant} onChange={handleChange} className={inputClass}/>
          <input name="description" placeholder="Description" value={form.description} onChange={handleChange} className={inputClass}/>
        </div>

        <button 
        type="submit"
        disabled={saving}
        className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Add transaction"}
        </button>
      </form>

      <section className="rounded-2xl bg-white p-5 shadow">
        <h2 className="mb-3 text-lg font-semibold text-slate-900">Your transactions</h2>

        {loading ? (
          <p className="text-sm text-slate-500">Loading...</p>
        ) : transactions.length === 0 ? (
          <p className="text-sm text-slate-500">No transactions yet. Add your first one above.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 pr-4 font-medium">Date</th>
                  <th className="py-2 pr-4 font-medium">Details</th>
                  <th className="py-2 pr-4 font-medium">Category</th>
                  <th className="py-2 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((t) => (
                  <tr key={t._id} className="border-b border-slate-100">
                    <td className="py-2 pr-4 whitespace-nowrap">
                      {new Date(t.date).toLocaleDateString("en-IN", {timeZone: "UTC"})}
                    </td>
                    <td className="py-2 pr-4">{t.merchant || t.description || "-"}</td>
                    <td className="py-2 pr-4">{t.category}</td>
                    <td className={`py-2 text-right font-medium ${t.type === "debit" ? "text-red-600" : "text-green-600"}`}>
                      {t.type === "debit" ? "-" : "+"}₹{Number(t.amount).toLocaleString("en-In")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
