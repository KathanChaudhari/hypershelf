"use client";

import { SignedOut, SignInButton } from "@clerk/nextjs";

export function SignedOutCta() {
  return (
    <SignedOut>
      <div className="mt-6 flex justify-center text-zinc-400">
        <span>
          <SignInButton mode="modal">
            <button className="font-medium text-purple-300 underline underline-offset-4 hover:text-purple-200">
              Sign in
            </button>
          </SignInButton>{" "}
          to see more
        </span>
      </div>
    </SignedOut>
  );
}