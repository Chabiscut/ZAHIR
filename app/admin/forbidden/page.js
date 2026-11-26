import Link from "next/link";

export default function AdminForbiddenPage() {
  return (
    <div className="admin-panel admin-empty-state">
      <span className="admin-eyebrow">ACCESS RESTRICTED</span>
      <strong>You don&apos;t have permission to view this page.</strong>
      <p>Ask a store administrator to update your role if you need access.</p>
      <Link href="/admin" className="admin-button admin-button-primary">Back to overview</Link>
    </div>
  );
}
