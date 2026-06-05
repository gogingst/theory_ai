export interface MovieBoxOffice {
  rank: number;
  rankInten: string; // rank change (e.g. "+1", "-2", "0", "New")
  title: string;
  englishTitle: string;
  releaseDate: string;
  dailyAudience: string; // e.g. "124,510명"
  cumulativeAudience: string; // e.g. "5,210,400명"
  salesShare: string; // e.g. "42.1%"
  director: string;
  genres: string[];
  summaryShort: string;
  movieCd?: string;
}

export interface CastMember {
  name: string;
  englishName: string;
  characterName: string;
  imageUrl?: string;
}

export interface MovieDetail {
  title: string;
  englishTitle: string;
  director: string;
  genres: string[];
  runtime: string;
  rating: string;
  releaseDate: string;
  summary: string;
  cast: CastMember[];
  funFacts: string[];
  trailerSearchQuery: string;
}
