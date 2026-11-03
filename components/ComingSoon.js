export default function ComingSoon({ title }) {
  return (
    <div className="container section" style={{ textAlign: "center" }}>
      <h1>{title}</h1>
      <p style={{ color: "var(--color-text-muted)", marginTop: 12 }}>
        This page is being prepared. Please check back soon.
      </p>
    </div>
  );
}
