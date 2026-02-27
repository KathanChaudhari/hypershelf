export const GENRES = [
    "horror",
    "action",
    "comedy",
    "drama",
    "sci-fi",
    "romance",
    "thriller",
    "fantasy",
    "animation",
    "documentary",
  ] as const;
  
  export type Genre = (typeof GENRES)[number];
  
  export const FILTERS = ["all", ...GENRES] as const;
  export type FilterType = (typeof FILTERS)[number];
  
  export function isGenre(value: string): value is Genre {
    return (GENRES as readonly string[]).includes(value);
  }