"use client";
import { Suspense } from "react";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";

function LoginForm() {
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl") || "/";
  return (
    <div className="container section" style={{ maxWidth: 480, textAlign: "center" }}>
      <h1>Sign in</h1>
      <p style={{ color: "var(--color-text-muted)", margin: "12px 0 24px" }}>
        Sign in with your Google account to manage orders and your profile.
      </p>
      <button
        className="btn btn-primary"
        onClick={() => signIn("google", { callbackUrl })}
        style={{ width: "100%" }}
      >
        Continue with Google
      </button>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="container section" style={{ textAlign: "center" }}>Loading...</div>}>
      <LoginForm />
    </Suspense>
  );
}

