import LoginFormPage from "./LoginForm";

export default function LoginPage() {
  const facebookConfigured = Boolean(
    process.env.FACEBOOK_CLIENT_ID && process.env.FACEBOOK_CLIENT_SECRET
  );

  return <LoginFormPage facebookConfigured={facebookConfigured} />;
}
