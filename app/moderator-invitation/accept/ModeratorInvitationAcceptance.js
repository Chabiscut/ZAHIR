"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useState } from "react";

export default function ModeratorInvitationAcceptance({ token }) {
  const router = useRouter();
  const { data: session, status, update } = useSession();
  const [error, setError] = useState("");
  const [accepting, setAccepting] = useState(false);

  async function accept() {
    setAccepting(true);
    setError("");
    try {
      const response = await fetch("/api/moderator-invitations/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to accept invitation.");
      await update();
      router.replace("/admin");
      router.refresh();
    } catch (acceptError) {
      setError(acceptError.message || "Unable to accept invitation.");
      setAccepting(false);
    }
  }

  const callbackUrl = `/moderator-invitation/accept?token=${encodeURIComponent(token || "")}`;

  return (
    <div className="container section" style={{ maxWidth: 560 }}>
      <div className="admin-panel moderator-accept-card">
        <span className="admin-eyebrow">ZAHIR STAFF INVITATION</span>
        <h1>Moderator access</h1>
        {!token ? (
          <p>This invitation link is missing its token. Ask the administrator to send you a new invitation.</p>
        ) : status === "loading" ? (
          <p>Checking your sign-in…</p>
        ) : !session?.user ? (
          <>
            <p>Sign in with the Google account that received this invitation, then return here to accept it.</p>
            <Link className="admin-button admin-button-primary" href={`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`}>
              Sign in to accept
            </Link>
          </>
        ) : (
          <>
            <p>Signed in as <strong>{session.user.email}</strong>. Moderator access applies only to the email address this invitation was sent to.</p>
            {error && <p className="admin-inline-error" role="alert">{error}</p>}
            <button className="admin-button admin-button-primary" type="button" onClick={accept} disabled={accepting}>
              {accepting ? "Accepting…" : "Accept moderator invitation"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
