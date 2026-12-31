import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, registerSchema } from "@lakatz/shared";
import { api } from "../api";



export default function AuthPage() {
  const [mode, setMode] = useState("login");
  const navigate = useNavigate();
  const location = useLocation();
  const form = useForm({ resolver: zodResolver(mode === "login" ? loginSchema : registerSchema), defaultValues: mode === "login" ? { email: "", password: "" } : { name: "", email: "", password: "" } });
  const [error, setError] = useState("");
  async function submit(values) {
    setError("");
    try {
      const result = await api(`/api/auth/${mode}`, { method: "POST", body: JSON.stringify(values) });
      localStorage.setItem("lakatz_access", result.accessToken);
      localStorage.setItem("lakatz_refresh", result.refreshToken);
      localStorage.setItem("lakatz_role", result.user.role);
      const redirect = location.state?.from || "/";
      navigate(redirect);
    }
    catch (caught) {
      setError(caught instanceof Error ? caught.message : "Authentication failed");
    }
  }
  return (<main className="auth-page">
    <section className="auth-brand"><span className="brand-mark">C</span><h1>Christo</h1><p>Faith, music and teaching — beautifully together.</p></section>
    <section className="auth-card">
      <h2>{mode === "login" ? "Welcome back" : "Create your account"}</h2>
      {error && <div className="form-error" role="alert">{error}</div>}
      <form onSubmit={form.handleSubmit(values => submit(values))}>
        {mode === "register" && <label>Name<input {...form.register("name")} /></label>}
        <label>Email<input type="email" {...form.register("email")} /></label>
        <label>Password<input type="password" {...form.register("password")} /></label>
        <button className="primary-button" type="submit">{mode === "login" ? "Sign in" : "Create account"}</button>
      </form>
      <button className="text-button" onClick={() => setMode(mode === "login" ? "register" : "login")}>{mode === "login" ? "New here? Create an account" : "Already have an account? Sign in"}</button>
    </section>
  </main>);
}
