"use client";

import Link from "next/link";
import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";

export function HomeHeader() {
  return (
    <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-xs uppercase tracking-[0.18em] text-zinc-500">
          A shared recommendations hub for friends
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-white">
          HypeShelf
        </h1>
      </div>

      <div className="flex items-center gap-3">
        <SignedOut>
          <SignInButton mode="modal">
            <button className="rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-100 hover:border-purple-500 hover:text-white">
              Sign in to add yours
            </button>
          </SignInButton>
        </SignedOut>

        <SignedIn>
          <Link
            href="/shelf"
            className="rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-100 hover:border-purple-500"
          >
            MyShelf
          </Link>
          <UserButton />
        </SignedIn>
      </div>
    </header>
  );
}