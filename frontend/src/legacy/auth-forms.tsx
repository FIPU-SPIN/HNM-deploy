"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction, registerAction, type AuthState } from "@/server/auth-actions";

/** Original login card markup, submitting to the new server-side session auth. */
export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(loginAction, undefined);
  const q = next !== "/" ? `?next=${encodeURIComponent(next)}` : "";
  return (
    <div className="login-page">
      <form className="login-card" action={action}>
        <h2>Prijava</h2>
        <input type="hidden" name="next" value={next} />
        <input type="text" name="email" placeholder="Email ili korisničko ime" defaultValue={state?.fields?.email} autoComplete="username" autoCapitalize="none" spellCheck={false} required />
        <input type="password" name="password" placeholder="Lozinka" autoComplete="current-password" required />
        {state?.error && <p className="error-text">{state.error}</p>}
        <button type="submit" disabled={pending}>
          Login
        </button>
        <p className="register-link">
          Nemaš račun? <Link href={`/register${q}`}>Izradi račun</Link>
        </p>
      </form>
    </div>
  );
}

export function RegisterForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(registerAction, undefined);
  const q = next !== "/" ? `?next=${encodeURIComponent(next)}` : "";
  return (
    <div className="register-page">
      <form className="register-card" action={action}>
        <h2>Izrada računa</h2>
        <input type="hidden" name="next" value={next} />
        <div className="form-group">
          <input type="text" name="name" placeholder="Ime i prezime" defaultValue={state?.fields?.name} autoComplete="name" required />
          <small className="required-text">Obavezno polje</small>
        </div>
        <div className="form-group">
          <input type="email" name="email" placeholder="Email" defaultValue={state?.fields?.email} autoComplete="email" required />
          <small className="required-text">Obavezno polje</small>
        </div>
        <div className="form-group">
          <input type="password" name="password" placeholder="Lozinka" autoComplete="new-password" minLength={8} required />
          <small className="required-text">Obavezno polje</small>
        </div>
        {state?.error && <p className="error-text">{state.error}</p>}
        <button type="submit" disabled={pending}>
          Izradi račun
        </button>
        <p className="login-link">
          Već imaš račun? <Link href={`/login${q}`}>Prijavi se</Link>
        </p>
      </form>
    </div>
  );
}
