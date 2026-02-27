"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { UserButton } from "@clerk/nextjs";
import type { Id } from "@/convex/_generated/dataModel";
import { api } from "@/convex/_generated/api";

import {
  RecommendationForm,
  type Genre,
} from "../components/shelf/recommendation-form";
import { MyRecommendations } from "../components/shelf/my-recommendations";
import { ConfirmDeleteModal } from "../components/confirm-delete-modal";
import { ArrowLeft } from "lucide-react";

type Rec = {
  _id: Id<"recommendations">;
  title: string;
  genre: string;
  link: string;
  blurb: string;
  createdByUserId: string;
  createdByName: string;
  isStaffPick: boolean;
  createdAt: number;
  posterUrl?: string | null;
  tmdbId?: number;
};

type DeleteTarget = { recId: Id<"recommendations">; title?: string };
type FilterValue = "all" | Genre;

export default function ShelfPage() {
  const whoAmI = useQuery(api.test.whoAmI);
  const myRole = useQuery(api.roles.myRole);

  const recs = useQuery(api.recommendations.getAllRecs, {}) as
    | Rec[]
    | undefined;

  const createRec = useMutation(api.recommendations.createRec);
  const deleteRec = useMutation(api.recommendations.deleteRec);

  const [submitting, setSubmitting] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);
  const [formServerError, setFormServerError] = useState<string>("");
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [selectedGenre, setSelectedGenre] = useState<FilterValue>("all");

  const currentUserId = whoAmI?.authenticated ? whoAmI.subject : null;

  const myRecommendations = useMemo(() => {
    if (!recs || !currentUserId) return [];

    const mine = recs.filter((rec) => rec.createdByUserId === currentUserId);

    if (selectedGenre === "all") return mine;
    return mine.filter((rec) => rec.genre === selectedGenre);
  }, [recs, currentUserId, selectedGenre]);

  async function handleCreateRec(values: {
    title: string;
    genre: Genre;
    link: string;
    blurb: string;
    posterUrl?: string;
    tmdbId?: number;
  }) {
    setFormServerError("");
    setSubmitting(true);

    try {
      await createRec(values);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to add recommendation";
      setFormServerError(msg);
      throw err;
    } finally {
      setSubmitting(false);
    }
  }

  function requestDelete(recId: Id<"recommendations">, title?: string) {
    setDeleteTarget({ recId, title });
  }

  async function confirmDelete() {
    if (!deleteTarget) return;

    const recId = deleteTarget.recId;
    setActionId(`delete-${recId}`);

    try {
      await deleteRec({ recId });
      setDeleteTarget(null);
    } catch (err) {
      console.error(err);
    } finally {
      setActionId(null);
    }
  }

  const deleteBusy =
    !!deleteTarget && actionId === `delete-${deleteTarget.recId}`;

  return (
    <main className="max-h-screen bg-black text-zinc-100">
      <ConfirmDeleteModal
        open={!!deleteTarget}
        title={deleteTarget?.title}
        busy={deleteBusy}
        onClose={() => {
          if (deleteBusy) return;
          setDeleteTarget(null);
        }}
        onConfirm={confirmDelete}
      />

      <div className="mx-auto max-w-7xl px-6">
        <header className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm text-zinc-500 underline underline-offset-4 hover:text-zinc-300"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to HypeShelf
            </Link>

            <h1 className="mt-4 text-2xl font-bold tracking-tight text-white">
              Your Shelf
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-xs text-zinc-300">
              Role:{" "}
              <span className="font-semibold text-white">
                {myRole?.role ?? "loading..."}
              </span>
            </div>
            <UserButton />
          </div>
        </header>

        <div className="grid gap-8 lg:grid-cols-[380px_minmax(0,1fr)]">
          <RecommendationForm
            onSubmit={handleCreateRec}
            submitting={submitting}
            serverError={formServerError}
          />

          <MyRecommendations
            recommendations={myRecommendations}
            actionId={actionId}
            onDeleteRequest={requestDelete}
            selectedGenre={selectedGenre}
            onGenreChange={setSelectedGenre}
          />
        </div>
      </div>
    </main>
  );
}
