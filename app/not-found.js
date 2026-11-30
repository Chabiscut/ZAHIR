import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container section">
      <div className="hero min-h-[60vh]">
        <div className="hero-content text-center">
          <div className="max-w-md">
            <p className="text-8xl font-bold opacity-10 mb-2">404</p>
            <h1 className="text-3xl font-bold mb-3">Page not found</h1>
            <p className="mb-8 opacity-70">The page you are looking for does not exist.</p>
            <div className="flex gap-4 justify-center flex-wrap">
              <Link href="/" className="btn btn-primary">Go Home</Link>
              <Link href="/shop" className="btn btn-outline">Browse Fragrances</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
