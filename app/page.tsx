"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { useUser } from "@clerk/nextjs";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

import { HomeHeader } from "./components/home/home-header";
import { HomeHero } from "./components/home/home-hero";
import { GenreFilters } from "./components/genre-filters";
import { SignedOutCta } from "./components/home/signed-out-cta";
import {
  SignedInMovieList,
  SignedOutMovieList,
} from "./components/home/home-movie-list";
import { ConfirmDeleteModal } from "./components/confirm-delete-modal";

import { FILTERS, type FilterType } from "@/lib/genres";

type HomeRec = {
  _id: Id<"recommendations">;
  title: string;
  genre: string;
  blurb: string;
  createdByName: string;
  link: string;
  isStaffPick: boolean;
  posterUrl?: string | null;
};

export default function HomePage() {
  const { isSignedIn } = useUser();

  const latestRecs = useQuery(api.recommendations.getLatestPublicRecs, {
    limit: 50,
  }) as HomeRec[] | undefined;

  const myRole = useQuery(api.roles.myRole);
  const isAdmin = (myRole?.role ?? "user") === "admin";

  const deleteRec = useMutation(api.recommendations.deleteRec);
  const markStaffPick = useMutation(api.recommendations.markStaffPick);

  const [selectedFilter, setSelectedFilter] = useState<FilterType>("all");
  const [actionId, setActionId] = useState<string | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{
    recId: Id<"recommendations">;
    title: string;
  } | null>(null);

  const currentStaffPick = useMemo(() => {
    if (!latestRecs) return null;
    return latestRecs.find((r) => r.isStaffPick) ?? null;
  }, [latestRecs]);

  const filteredRecs = useMemo(() => {
    if (!latestRecs) return [];

    const base =
      selectedFilter === "all"
        ? latestRecs
        : latestRecs.filter((rec) => rec.genre === selectedFilter);

    const sorted = [...base].sort((a, b) => {
      const ap = a.isStaffPick ? 1 : 0;
      const bp = b.isStaffPick ? 1 : 0;
      return bp - ap;
    });

    if (!isSignedIn) return sorted.slice(0, 4);
    return sorted;
  }, [latestRecs, selectedFilter, isSignedIn]);

  function requestDelete(recId: Id<"recommendations">, title: string) {
    setDeleteTarget({ recId, title });
    setDeleteOpen(true);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;

    setActionId(`delete-${deleteTarget.recId}`);
    try {
      await deleteRec({ recId: deleteTarget.recId });
      setDeleteOpen(false);
      setDeleteTarget(null);
    } finally {
      setActionId(null);
    }
  }

  async function handleToggleStaffPick(
    recId: Id<"recommendations">,
    nextValue: boolean
  ) {
    setActionId(`staff-${recId}`);
    try {
      await markStaffPick({ recId, isStaffPick: nextValue });
    } finally {
      setActionId(null);
    }
  }

  const deletingBusy =
    !!deleteTarget && actionId === `delete-${deleteTarget.recId}`;

  return (
    <main className="min-h-screen bg-black text-zinc-100">
      <ConfirmDeleteModal
        open={deleteOpen}
        title={deleteTarget?.title}
        busy={deletingBusy}
        onClose={() => {
          if (deletingBusy) return;
          setDeleteOpen(false);
          setDeleteTarget(null);
        }}
        onConfirm={confirmDelete}
      />

      <div className="mx-auto max-w-7xl px-6 py-10">
        <HomeHeader />
        <HomeHero />

        <GenreFilters
          filters={FILTERS}
          selected={selectedFilter}
          onChange={setSelectedFilter}
        />

        {latestRecs === undefined ? (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 text-sm text-zinc-400">
            Loading recommendations...
          </div>
        ) : filteredRecs.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 text-sm text-zinc-400">
            No recommendations found for{" "}
            <span className="text-zinc-200">{selectedFilter}</span>. Try another
            filter.
          </div>
        ) : isSignedIn ? (
          <SignedInMovieList
            recs={filteredRecs}
            staffPickExists={Boolean(currentStaffPick)}
            currentStaffPickTitle={currentStaffPick?.title ?? null}
            isAdmin={Boolean(isAdmin)}
            busy={actionId !== null}
            onDeleteRequest={requestDelete}
            onToggleStaffPick={handleToggleStaffPick}
          />
        ) : (
          <SignedOutMovieList
            recs={filteredRecs}
            staffPickExists={Boolean(currentStaffPick)}
            currentStaffPickTitle={currentStaffPick?.title ?? null}
          />
        )}

        <SignedOutCta />
      </div>
    </main>
  );
}
