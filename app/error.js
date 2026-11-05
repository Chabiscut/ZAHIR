"use client";
export default function Error({ error, reset }) {
  return (
    <div className="container section" style={{ textAlign: "center" }}>
      <h1>Something went wrong</h1>
      <p style={{ color: "var(--color-text-muted)", margin: "12px 0 24px" }}>
        {error?.message || "An unexpected error occurred."}
      </p>
      <button className="btn btn-primary" onClick={() => reset()}>Try again</button>
    </div>
  );
}
