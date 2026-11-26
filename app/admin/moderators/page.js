"use client";

import { useCallback, useEffect, useState } from "react";

function formatDate(value) {
  return new Date(value).toLocaleDateString("en-BD", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function ModeratorsPage() {
  const [email, setEmail] = useState("");
  const [moderators, setModerators] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [invitationUrl, setInvitationUrl] = useState("");

  const load = useCallback(async () => {
    const response = await fetch("/api/admin/moderators");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to load moderators.");
    setModerators(data.moderators || []);
    setInvitations(data.invitations || []);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/moderators")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load moderators.");
        return data;
      })
      .then((data) => {
        if (active) {
          setModerators(data.moderators || []);
          setInvitations(data.invitations || []);
        }
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || "Unable to load moderators.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, []);

  async function createInvitation(targetEmail) {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/moderators", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to invite moderator.");
      setInvitationUrl(data.invitationUrl);
      setEmail("");
      setNotice(`Invitation link created for ${data.email}. It expires ${formatDate(data.expiresAt)}. Send this link directly to the invited person.`);
      await load();
    } catch (inviteError) {
      setError(inviteError.message || "Unable to invite moderator.");
    } finally {
      setSaving(false);
    }
  }

  async function invite(event) {
    event.preventDefault();
    await createInvitation(email);
  }

  async function copyInvitation() {
    try {
      await navigator.clipboard.writeText(invitationUrl);
      setNotice("Invitation link copied. Send it only to the invited email address.");
    } catch {
      setError("Could not copy the link. Select and copy the invitation URL below.");
    }
  }

  async function resendInvitation(targetEmail) {
    setInvitationUrl("");
    await createInvitation(targetEmail);
  }

  async function revoke(target) {
    if (!window.confirm(target.userId
      ? `Revoke moderator access for ${target.email}?`
      : `Cancel the pending invitation for ${target.email}?`)) return;

    setBusy(target.userId || target.invitationId);
    setError("");
    setNotice("");
    setInvitationUrl("");
    try {
      const response = await fetch("/api/admin/moderators", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(target),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to revoke access.");
      setNotice("Moderator access updated.");
      await load();
    } catch (revokeError) {
      setError(revokeError.message || "Unable to revoke access.");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="admin-list-page">
      <div className="admin-page-heading">
        <div>
          <span className="admin-eyebrow">ACCESS CONTROL</span>
          <h1>Moderators</h1>
          <p>Only people you explicitly invite can accept moderator access.</p>
        </div>
      </div>

      <form className="admin-panel moderator-invite-form" onSubmit={invite}>
        <div className="form-group">
          <label htmlFor="moderator-email">Google account email</label>
          <input
            id="moderator-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="moderator@example.com"
            required
          />
        </div>
        <button className="admin-button admin-button-primary" type="submit" disabled={saving}>
          {saving ? "Creating link…" : "Create invitation link"}
        </button>
        <p>The invitee must sign in with this exact Google email and accept the one-time link. Links expire after 7 days. Product changes still require admin approval.</p>
      </form>

      {error && <p className="admin-inline-error" role="alert">{error}</p>}
      {notice && <p className="admin-inline-notice" role="status">{notice}</p>}
      {invitationUrl && (
        <div className="admin-panel moderator-invitation-link">
          <label htmlFor="moderator-invitation-url">One-time invitation link</label>
          <div>
            <input id="moderator-invitation-url" value={invitationUrl} readOnly onFocus={(event) => event.target.select()} />
            <button type="button" className="admin-button admin-button-quiet" onClick={copyInvitation}>Copy link</button>
          </div>
          <small>Anyone with this link must still sign in using the invited email address.</small>
        </div>
      )}

      {loading ? (
        <div className="admin-panel admin-empty-state"><strong>Loading moderator access…</strong></div>
      ) : (
        <>
          <section className="admin-panel admin-list-card moderator-list-section">
            <div className="moderator-section-heading"><h2>Active moderators</h2><span>{moderators.length}</span></div>
            {moderators.length === 0 ? (
              <p className="moderator-empty">No moderators have access yet.</p>
            ) : (
              <div className="admin-table-scroll">
                <table className="admin-table">
                  <thead><tr><th>Name</th><th>Email</th><th>Added</th><th /></tr></thead>
                  <tbody>
                    {moderators.map((moderator) => (
                      <tr key={moderator._id}>
                        <td>{moderator.name || "Moderator"}</td>
                        <td>{moderator.email}</td>
                        <td>{formatDate(moderator.createdAt)}</td>
                        <td>
                          <button
                            className="admin-action-delete"
                            onClick={() => revoke({ userId: moderator._id, email: moderator.email })}
                            disabled={busy === moderator._id}
                          >
                            {busy === moderator._id ? "Revoking…" : "Revoke"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="admin-panel admin-list-card moderator-list-section">
            <div className="moderator-section-heading"><h2>Pending invitations</h2><span>{invitations.length}</span></div>
            {invitations.length === 0 ? (
              <p className="moderator-empty">No invitations are waiting for sign-in.</p>
            ) : (
              <div className="admin-table-scroll">
                <table className="admin-table">
                  <thead><tr><th>Email</th><th>Invited by</th><th>Date</th><th /></tr></thead>
                  <tbody>
                    {invitations.map((invitation) => (
                      <tr key={invitation._id}>
                        <td>{invitation.email}</td>
                        <td>{invitation.invitedByEmail}</td>
                        <td>{invitation.expiresAt
                          ? `Expires ${formatDate(invitation.expiresAt)}`
                          : "Old link — replacement required"}</td>
                        <td>
                          <div className="admin-product-actions">
                            <button
                              className="admin-action-link"
                              onClick={() => resendInvitation(invitation.email)}
                              disabled={saving}
                            >
                              {saving ? "Creating…" : "Create new link"}
                            </button>
                            <button
                              className="admin-action-delete"
                              onClick={() => revoke({ invitationId: invitation._id, email: invitation.email })}
                              disabled={busy === invitation._id}
                            >
                              {busy === invitation._id ? "Cancelling…" : "Cancel"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
