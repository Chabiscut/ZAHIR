"use client";

import { Suspense, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";

function GoogleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="login-social-icon">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.74 7.18l7.65 5.94c4.46-4.12 7.13-10.2 7.13-17.59Z" />
      <path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.89.93 7.59 2.56 10.78l7.97-6.19Z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.86l-7.65-5.94c-2.13 1.43-4.86 2.28-8.25 2.28-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="login-social-icon">
      <path fill="currentColor" d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.4c0-3.03 1.79-4.7 4.53-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.96.93-1.96 1.89v2.27h3.34l-.53 3.49h-2.81V24C19.61 23.1 24 18.1 24 12.07Z" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="login-arrow-icon">
      <path d="M4.5 10h11m-4.5-4.5 4.5 4.5-4.5 4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function LoginForm({ facebookConfigured }) {
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl") || "/";
  const [phone, setPhone] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [showPhonePreview, setShowPhonePreview] = useState(false);
  const [facebookNotice, setFacebookNotice] = useState("");

  function handlePhoneSubmit(event) {
    event.preventDefault();
    setShowPhonePreview(true);
  }

  function handleFacebookSignIn() {
    if (!facebookConfigured) {
      setFacebookNotice("Facebook sign-in needs FACEBOOK_CLIENT_ID and FACEBOOK_CLIENT_SECRET. Add them to your environment, then restart or redeploy.");
      return;
    }

    signIn("facebook", { callbackUrl });
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <header className="login-hero">
          <div className="login-hero-copy">
            <Image src="/logo.jpg" alt="ZAHIR" width={52} height={52} className="login-logo" />
            <p className="login-brand-name">ZAHIR</p>
            <p className="login-brand-caption">FIND YOUR SIGNATURE</p>
          </div>
          <div className="login-hero-bottle" aria-hidden="true">
            <span />
          </div>
          <span className="login-hero-glint login-hero-glint-one" aria-hidden="true" />
          <span className="login-hero-glint login-hero-glint-two" aria-hidden="true" />
        </header>

        <section className="login-card-content" aria-labelledby="login-title">
          <p className="login-eyebrow">YOUR ZAHIR ACCOUNT</p>
          <h1 id="login-title">Welcome to ZAHIR</h1>
          <p className="login-intro">Sign in or create an account to discover your signature scent.</p>

          {showPhonePreview ? (
            <div className="alert alert-info text-left items-start mb-4" role="status" aria-live="polite">
              <span className="badge badge-info badge-sm mt-0.5 font-bold" aria-hidden="true">i</span>
              <div>
                <strong className="block text-sm">Phone registration preview</strong>
                <p className="text-xs opacity-80 mt-1">
                  Demo only: no SMS has been sent and this number has not been verified.
                  Phone sign-in is not available yet.
                </p>
                <button type="button" className="btn btn-link btn-xs px-0 mt-1" onClick={() => setShowPhonePreview(false)}>
                  Edit phone number
                </button>
              </div>
            </div>
          ) : (
            <form className="login-phone-form" onSubmit={handlePhoneSubmit}>
              <label className="login-field-label" htmlFor="login-phone">Continue with your mobile number</label>
              <div className="login-phone-field">
                <span aria-hidden="true">+880</span>
                <input
                  autoComplete="tel-national"
                  id="login-phone"
                  inputMode="tel"
                  maxLength={11}
                  name="phone"
                  onChange={(event) => setPhone(event.target.value.replace(/\D/g, ""))}
                  pattern="01[3-9][0-9]{8}"
                  placeholder="01XXXXXXXXX"
                  required
                  type="tel"
                  value={phone}
                />
              </div>
              <p className="login-phone-hint">Use a Bangladesh mobile number, e.g. 017XXXXXXXX</p>
              <label className="login-consent">
                <input className="checkbox checkbox-sm checkbox-primary" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} required type="checkbox" />
                <span>
                  I agree to the <Link href="/terms">Terms of Use</Link> and <Link href="/privacy">Privacy Policy</Link>,
                  and confirm I am 18 or older.
                </span>
              </label>
              <button className="btn btn-primary w-full mt-2" type="submit">
                Continue with phone <ArrowIcon />
              </button>
            </form>
          )}

          <div className="divider text-xs opacity-60 my-5">or continue with</div>
          <div className="login-social-actions">
            <button className="login-social-button login-google-button" onClick={() => signIn("google", { callbackUrl })} type="button">
              <GoogleIcon />
              <span>Continue with Google</span>
            </button>
            <button className="login-social-button login-facebook-button" onClick={handleFacebookSignIn} type="button">
              <FacebookIcon />
              <span>Continue with Facebook</span>
            </button>
          </div>
          {facebookNotice && <div className="alert alert-warning text-xs mt-3 py-2" role="status">{facebookNotice}</div>}
          <p className="login-assurance">A little closer to the scents you love.</p>
        </section>
      </div>
    </div>
  );
}

export default function LoginFormPage({ facebookConfigured }) {
  return (
    <Suspense fallback={<div className="login-loading flex items-center justify-center gap-2"><span className="loading loading-spinner loading-sm" /> Preparing your sign-in...</div>}>
      <LoginForm facebookConfigured={facebookConfigured} />
    </Suspense>
  );
}
