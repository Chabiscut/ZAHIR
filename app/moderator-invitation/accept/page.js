import { Suspense } from "react";
import ModeratorInvitationAcceptance from "./ModeratorInvitationAcceptance";

export const metadata = {
  title: "Accept Moderator Invitation | ZAHIR",
  robots: { index: false, follow: false },
};

export default async function ModeratorInvitationPage({ searchParams }) {
  const params = await searchParams;
  const token = typeof params?.token === "string" ? params.token : "";

  return (
    <Suspense fallback={<div className="container section">Loading invitation…</div>}>
      <ModeratorInvitationAcceptance token={token} />
    </Suspense>
  );
}
