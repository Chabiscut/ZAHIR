"use client";
export default function Error({ error, reset }) {
  return (
    <div className="container section">
      <div className="hero min-h-[50vh]">
        <div className="hero-content text-center">
          <div className="max-w-md">
            <div className="text-6xl mb-4">⚠️</div>
            <h1 className="text-3xl font-bold mb-3">Something went wrong</h1>
            <p className="mb-6 opacity-70">{error?.message || "An unexpected error occurred."}</p>
            <button className="btn btn-primary" onClick={() => reset()}>Try again</button>
          </div>
        </div>
      </div>
    </div>
  );
}
