import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container section" style={{ textAlign: "center" }}>
      <h1>Page not found</h1>
      <p style={{ color: "var(--color-text-muted)", marginTop: 12, marginBottom: 24 }}>
        The page you are looking for does not exist.
      </p>
      <Link href="/" className="btn btn-primary">Go Home</Link>
    </div>
  );
}
