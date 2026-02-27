"use client";

import { MovieCard } from "../../components/movie-card";
import type { Id } from "@/convex/_generated/dataModel";

type Rec = {
  _id: Id<"recommendations">;
  title: string;
  genre: string;
  blurb: string;
  createdByName: string;
  link: string;
  isStaffPick: boolean;
  posterUrl?: string | null;
};

type CommonProps = {
  recs: Rec[];
  currentStaffPickTitle?: string | null;
  staffPickExists: boolean;
};

type SignedOutProps = CommonProps;

type SignedInProps = CommonProps & {
  isAdmin: boolean;
  busy: boolean;
  onDeleteRequest: (recId: Id<"recommendations">, title: string) => void;
  onToggleStaffPick: (recId: Id<"recommendations">, nextValue: boolean) => void;
};

export function SignedOutMovieList({
  recs,
  staffPickExists,
  currentStaffPickTitle,
}: SignedOutProps) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {recs.map((rec) => (
        <MovieCard
          key={rec._id}
          title={rec.title}
          genre={rec.genre}
          blurb={rec.blurb}
          createdByName={undefined}
          link={rec.link}
          isStaffPick={rec.isStaffPick}
          posterUrl={rec.posterUrl}
          staffPickExists={staffPickExists}
          staffPickTitle={currentStaffPickTitle ?? null}
          isAdmin={false}
          busy={false}
        />
      ))}
    </div>
  );
}

export function SignedInMovieList({
  recs,
  staffPickExists,
  currentStaffPickTitle,
  isAdmin,
  busy,
  onDeleteRequest,
  onToggleStaffPick,
}: SignedInProps) {
  return (
    <div className="h-[70vh] overflow-y-auto pr-1">
      <div className="grid gap-3 md:grid-cols-2">
        {recs.map((rec) => (
          <MovieCard
            key={rec._id}
            title={rec.title}
            genre={rec.genre}
            blurb={rec.blurb}
            createdByName={rec.createdByName}
            link={rec.link}
            isStaffPick={rec.isStaffPick}
            posterUrl={rec.posterUrl}
            staffPickExists={staffPickExists}
            staffPickTitle={currentStaffPickTitle ?? null}
            isAdmin={isAdmin}
            busy={busy}
            onDelete={() => onDeleteRequest(rec._id, rec.title)}
            onToggleStaffPick={(next) => onToggleStaffPick(rec._id, next)}
          />
        ))}
      </div>
    </div>
  );
}