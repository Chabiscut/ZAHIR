"use client";

import { signOut } from "next-auth/react";

export default function SignOutButton({ className = "btn btn-outline" }) {
  return (
    <button className={className} onClick={() => signOut({ redirectTo: "/" })}>
      Log out
    </button>
  );
}
