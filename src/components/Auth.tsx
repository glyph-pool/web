import { useState } from "react";
import { Wordmark } from "./Wordmark";

type Mode = "login" | "signup";

async function post(path: string, body: unknown) {
  const response = await fetch(path, {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.message ?? data?.error ?? "request failed");
  }
  return data;
}

export default function Auth({ mode }: { mode: Mode }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      if (mode === "signup") {
        await post("/api/auth/sign-up/email", { email, username, password, name });
      } else {
        await post("/api/auth/sign-in/username", { username, password });
      }
      window.location.href = "/";
    } catch (err) {
      setError(err instanceof Error ? err.message : "request failed");
    } finally {
      setPending(false);
    }
  }

  async function social(provider: "discord" | "google") {
    setPending(true);
    setError(null);
    try {
      const data = await post("/api/auth/sign-in/social", {
        provider,
        callbackURL: "/",
      });
      if (data?.url) window.location.href = data.url;
      else throw new Error("provider did not return a redirect");
    } catch (err) {
      setError(err instanceof Error ? err.message : "request failed");
      setPending(false);
    }
  }

  return (
    <main className="auth-page shell">
      <a className="wordmark-link" href="/" aria-label="Glyph Pool home">
        <Wordmark />
      </a>
      <section className="auth-card">
        <p className="eyebrow mono">{mode === "signup" ? "CREATE ACCOUNT" : "WORKER ACCESS"}</p>
        <h1>{mode === "signup" ? "Join the pool." : "Welcome back."}</h1>
        <p className="auth-lede">
          Username and password is the primary sign-in. Discord and Google are
          optional links; your mining token is never your Qubic seed.
        </p>
        <form onSubmit={submit}>
          {mode === "signup" && (
            <>
              <label>
                Display name
                <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
              </label>
              <label>
                Email
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
              </label>
            </>
          )}
          <label>
            Username
            <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              minLength={8}
              required
            />
          </label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="btn btn-primary" disabled={pending}>
            {pending ? "Working…" : mode === "signup" ? "Create account" : "Sign in"}
          </button>
        </form>
        <div className="auth-social">
          <button className="btn btn-ghost" disabled={pending} onClick={() => social("discord")}>Discord</button>
          <button className="btn btn-ghost" disabled={pending} onClick={() => social("google")}>Google</button>
        </div>
        <p className="auth-switch">
          {mode === "signup" ? (
            <>Already registered? <a href="/login">Sign in</a></>
          ) : (
            <>New here? <a href="/signup">Create an account</a></>
          )}
        </p>
      </section>
    </main>
  );
}
