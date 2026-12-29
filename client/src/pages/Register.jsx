import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { api } from "../api/client";
import { useAuthStore } from "../store/authStore";
import Logo from "../components/Logo";
import ThemeToggle from "../components/ThemeToggle";
import PasswordInput from "../components/PasswordInput";

export default function Register() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    monthlyIncome: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const token = useAuthStore((state) => state.token);
  const setAuth = useAuthStore((state) => state.setAuth);
  const navigate = useNavigate();

  if (token) return <Navigate to="/transactions" replace />;

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await api("/api/auth/register", {
        method: "POST",
        body: { ...form, monthlyIncome: Number(form.monthlyIncome) || 0 },
      });
      // Log in straight away with the same details
      const data = await api("api/auth/login", {
        method: "POST",
        body: { email: form.email, password: form.password },
      });
      setAuth(data.token, data.user);
      navigate("/transactions");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4 py-10">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <form
        onSubmit={handleSubmit}
        className="card w-full max-w-sm space-y-5 p-7"
      >
        <Logo />
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Create account</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Start tracking your spending in minutes.
          </p>
        </div>

        {error && (
          <p className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}

        <input
          name="name"
          placeholder="Name"
          value={form.name}
          onChange={handleChange}
          required
          className="field"
        />
        <input
          name="email"
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={handleChange}
          required
          className="field"
        />
        <PasswordInput
          name="password"
          placeholder="Password (at least 8 characters)"
          value={form.password}
          onChange={handleChange}
          required
          minLength={8}
          autoComplete="new-password"
        />
        <input
          name="monthlyIncome"
          type="number"
          min="0"
          placeholder="Monthly income in ₹ (optional)"
          value={form.monthlyIncome}
          onChange={handleChange}
          className="field"
        />

        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? "Creating account..." : "Register"}
        </button>

        <p className="text-center text-sm text-muted-foreground">
          Already registered?{" "}
          <Link
            to="/login"
            className="font-semibold text-primary hover:underline"
          >
            Log in
          </Link>
        </p>
      </form>
    </div>
  );
}
