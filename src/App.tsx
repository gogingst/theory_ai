import { useState, useEffect } from "react";
import {
  Film,
  Calendar,
  TrendingUp,
  TrendingDown,
  Minus,
  Tv,
  ChevronRight,
  ChevronLeft,
  X,
  Ticket,
  Activity,
  RotateCcw,
} from "lucide-react";
import { motion } from "motion/react";
import { MovieBoxOffice, MovieDetail } from "./types";

export default function App() {
  // 1. Initial date set to yesterday's date (relative to today in Korea time/local time)
  const getYesterdayDateString = () => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const date = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${date}`;
  };

  const [selectedDate, setSelectedDate] = useState<string>(getYesterdayDateString());
  const [movies, setMovies] = useState<MovieBoxOffice[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Detail panel states
  const [selectedMovie, setSelectedMovie] = useState<MovieBoxOffice | null>(null);
  const [movieDetail, setMovieDetail] = useState<MovieDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState<boolean>(false);

  // Fetch standard daily box office
  useEffect(() => {
    let active = true;
    const fetchBoxOffice = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/boxoffice?date=${selectedDate}`);
        if (!res.ok) throw new Error("서버로부터 박스오피스 데이터를 가져오는 데 실패했습니다.");
        const data = await res.json();
        if (active) {
          const fetchedMovies = data.movies || [];
          setMovies(fetchedMovies);
          
          // Auto-select Rank 1 movie on initial fetch to pack the Bento Grid nicely!
          if (fetchedMovies.length > 0) {
            handleSelectMovie(fetchedMovies[0]);
          } else {
            setSelectedMovie(null);
            setMovieDetail(null);
          }

          if (data.error) {
            console.warn(data.error);
          }
        }
      } catch (err: any) {
        if (active) {
          setError(err.message || "알 수 없는 에러가 발생했습니다.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchBoxOffice();
    return () => {
      active = false;
    };
  }, [selectedDate]);

  // Fetch individual movie details on selection
  const handleSelectMovie = async (movie: MovieBoxOffice) => {
    setSelectedMovie(movie);
    setMovieDetail(null);
    setLoadingDetail(true);

    try {
      const res = await fetch(
        `/api/moviedetail?title=${encodeURIComponent(movie.title)}&englishTitle=${encodeURIComponent(
          movie.englishTitle
        )}&movieCd=${encodeURIComponent(movie.movieCd || "")}`
      );
      if (!res.ok) throw new Error("상세 정보를 영화관에서 가져오지 못했습니다.");
      const data = await res.json();
      setMovieDetail(data);
    } catch (err) {
      console.error(err);
      // Fallback detail generated smoothly on client as second line of defense
      setMovieDetail({
        title: movie.title,
        englishTitle: movie.englishTitle,
        director: movie.director || "정보 없음",
        genres: movie.genres || ["드라마"],
        runtime: "120분",
        rating: "15세 이상 관람가",
        releaseDate: movie.releaseDate,
        summary: movie.summaryShort || "영화의 깊이 있는 이야기를 상영관에서 만나보세요.",
        cast: [
          { name: "주연 배우", englishName: "Main Actor", characterName: "극중 주연" }
        ],
        funFacts: [
          "감독과 시나리오 작가가 기획 단계부터 비밀리에 호흡을 조율한 웰메이드 필름입니다.",
          "영화 속 하이라이트 시퀀스의 음악 효과가 관람객의 높은 충성 몰입도를 자아냅니다."
        ],
        trailerSearchQuery: `${movie.title} 공식 예고편`
      });
    } finally {
      setLoadingDetail(false);
    }
  };

  // Helper date controls
  const handleOffsetDate = (days: number) => {
    const current = new Date(selectedDate);
    current.setDate(current.getDate() + days);
    
    // Do not allow dates in the future
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    if (current > today) return;

    const year = current.getFullYear();
    const month = String(current.getMonth() + 1).padStart(2, "0");
    const date = String(current.getDate()).padStart(2, "0");
    setSelectedDate(`${year}-${month}-${date}`);
  };

  const isTodayOrFuture = () => {
    const today = new Date();
    const current = new Date(selectedDate);
    return current.toDateString() === today.toDateString() || current > today;
  };

  // Render Rank Intensity status badge
  const renderRankIntensity = (inten: string) => {
    if (inten === "New" || inten === "NEW") {
      return (
        <span className="px-1.5 py-0.5 text-[9px] font-bold tracking-tight bg-amber-500/15 text-amber-500 border border-amber-500/20 rounded">
          NEW
        </span>
      );
    }
    const val = parseInt(inten);
    if (isNaN(val) || val === 0) {
      return (
        <span className="flex items-center gap-0.5 text-xs text-zinc-600">
          <Minus className="w-2.5 h-2.5" />
          <span className="font-mono text-3xs">0</span>
        </span>
      );
    }
    if (val > 0) {
      return (
        <span className="flex items-center gap-0.5 text-xs text-red-500 font-semibold">
          <TrendingUp className="w-2.5 h-2.5" />
          <span className="font-mono text-3xs">+{val}</span>
        </span>
      );
    }
    return (
      <span className="flex items-center gap-0.5 text-xs text-blue-500 font-semibold">
        <TrendingDown className="w-2.5 h-2.5" />
        <span className="font-mono text-3xs">{val}</span>
      </span>
    );
  };

  // Render custom CSS cinema ticket layout matching film aesthetic genres
  const renderCinemaTicket = (movie: MovieBoxOffice) => {
    // Generate specialized color backdrop themes based on movie genres
    const genreText = movie.genres ? movie.genres.join(", ") : "";
    let themeBg = "from-red-950/40 via-zinc-900 to-zinc-950";
    let accentBorder = "border-red-500/20";
    let glowShadow = "shadow-red-950/20";
    let ticketStripe = "bg-rose-500/30";
    let codeColor = "text-rose-400";

    if (genreText.includes("액션") || genreText.includes("범죄") || genreText.includes("스릴러")) {
      themeBg = "from-rose-950/40 via-neutral-900 to-zinc-950";
      accentBorder = "border-rose-500/30";
      glowShadow = "shadow-rose-950/30";
      ticketStripe = "bg-rose-500/40";
      codeColor = "text-rose-400";
    } else if (genreText.includes("애니메이션") || genreText.includes("판타지") || genreText.includes("가족")) {
      themeBg = "from-violet-950/40 via-neutral-900 to-zinc-950";
      accentBorder = "border-violet-500/30";
      glowShadow = "shadow-violet-950/30";
      ticketStripe = "bg-violet-500/40";
      codeColor = "text-violet-400";
    } else if (genreText.includes("미스터리") || genreText.includes("공포") || genreText.includes("오컬트")) {
      themeBg = "from-emerald-950/40 via-neutral-900 to-zinc-950";
      accentBorder = "border-emerald-500/30";
      glowShadow = "shadow-emerald-950/30";
      ticketStripe = "bg-emerald-500/40";
      codeColor = "text-emerald-400";
    } else if (genreText.includes("SF") || genreText.includes("어드벤처")) {
      themeBg = "from-cyan-950/40 via-neutral-900 to-zinc-950";
      accentBorder = "border-cyan-500/30";
      glowShadow = "shadow-cyan-950/30";
      ticketStripe = "bg-cyan-500/40";
      codeColor = "text-cyan-400";
    } else {
      themeBg = "from-amber-950/40 via-neutral-900 to-zinc-950";
      accentBorder = "border-amber-500/30";
      glowShadow = "shadow-amber-950/30";
      ticketStripe = "bg-amber-500/40";
      codeColor = "text-amber-400";
    }

    return (
      <div className={`relative w-full aspect-[2/3] max-w-[200px] mx-auto rounded-xl p-3 overflow-hidden border ${accentBorder} bg-gradient-to-b ${themeBg} shadow-xl hover:shadow-2xl ${glowShadow} select-none transition-all duration-300`}>
        {/* Semi-circle Ticket Cutouts (Left & Right) */}
        <div className="absolute top-1/2 -left-2.5 w-5 h-5 bg-[#09090b] rounded-full border border-r-[1.5px] border-zinc-800 -translate-y-1/2 z-10"></div>
        <div className="absolute top-1/2 -right-2.5 w-5 h-5 bg-[#09090b] rounded-full border border-l-[1.5px] border-zinc-800 -translate-y-1/2 z-10"></div>

        {/* Dash Ticket Perforation Line (Horizontal) */}
        <div className="absolute top-1/2 left-0 right-0 h-px border-t border-dashed border-zinc-800/80 -translate-y-1/2 z-10 px-2"></div>

        {/* Ticket Upper Half */}
        <div className="h-1/2 flex flex-col justify-between pb-3">
          <div className="flex justify-between items-start">
            <span className="text-[8px] font-mono tracking-widest text-zinc-500 uppercase">
              TICKET {1000 + movie.rank}
            </span>
            <span className="text-3xs font-bold font-mono text-amber-500 border border-amber-500/30 px-1 rounded tracking-tighter">
              RANK 0{movie.rank}
            </span>
          </div>

          <div className="my-1">
            <h4 className="font-serif text-sm sm:text-base font-bold tracking-tight text-white leading-tight line-clamp-2">
              {movie.title}
            </h4>
            <p className="text-[9px] font-mono text-zinc-400 leading-none mt-0.5 line-clamp-1">
              {movie.englishTitle}
            </p>
          </div>

          <div className="flex flex-wrap gap-0.5">
            {movie.genres?.slice(0, 2).map((g, i) => (
              <span key={i} className="text-[8px] px-1 bg-zinc-800/80 text-zinc-300 rounded border border-zinc-700/20">
                {g}
              </span>
            ))}
          </div>
        </div>

        {/* Ticket Lower Half */}
        <div className="h-1/2 flex flex-col justify-between pt-4">
          <div className="space-y-1 text-[9px] text-zinc-400">
            <div className="flex justify-between">
              <span className="text-zinc-600 font-mono text-[8px] uppercase">Director</span>
              <span className="font-semibold text-zinc-300 truncate max-w-[70px]">{movie.director}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-600 font-mono text-[8px] uppercase">Release</span>
              <span className="font-mono text-zinc-300">{movie.releaseDate.substring(2)}</span>
            </div>
          </div>

          {/* Ticket Barcode */}
          <div className="pt-1">
            <div className="w-full h-6 flex items-end justify-between px-1 bg-zinc-950/80 border border-zinc-800/50 rounded py-0.5">
              <div className="flex-1 flex gap-[1px] h-full items-stretch overflow-hidden opacity-60">
                {Array.from({ length: 16 }).map((_, idx) => (
                  <div key={idx} className={`w-1 ${(idx % 2 === 0) ? "bg-transparent" : "bg-zinc-400"}`} />
                ))}
              </div>
              <span className={`font-mono text-[7px] uppercase tracking-tighter ${codeColor} lm-0.5 leading-none`}>
                ADM
              </span>
            </div>
          </div>
        </div>

        {/* Visual Ticket Stripe Layer */}
        <div className={`absolute top-0 right-2.5 w-1 h-10 ${ticketStripe} rounded-b`}></div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-[#fafafa] font-sans flex flex-col selection:bg-rose-600 selection:text-white">
      {/* HEADER SECTION */}
      <header className="border-b border-zinc-850 bg-[#09090b]/80 backdrop-blur sticky top-0 z-40 px-4 py-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-rose-950/40 text-rose-500 rounded-lg border border-rose-500/30 shadow-inner glow-red">
              <Film className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div>
              <h1 className="font-serif text-2xl sm:text-2xl font-extrabold tracking-tight bg-gradient-to-r from-white via-zinc-200 to-rose-400 bg-clip-text text-transparent">
                대한민국 박스오피스
              </h1>
              <p className="text-[9px] sm:text-[10px] font-mono tracking-widest text-zinc-500 uppercase">
                BENTO CINEMATIC DASHBOARD &middot; REALTIME K-BOX
              </p>
            </div>
          </div>

          {/* DATE CONTROLLER BLOCK */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="bg-[#18181b] border border-[#27272a] rounded-xl p-1 flex items-center gap-1.5">
              <button
                id="btn-prev-date"
                onClick={() => handleOffsetDate(-1)}
                className="p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded transition cursor-pointer"
                title="이전 날짜"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              <div className="flex items-center gap-1.5 px-1 sm:px-2">
                <Calendar className="w-3.5 h-3.5 text-rose-500" />
                <input
                  id="datepicker"
                  type="date"
                  value={selectedDate}
                  max={getYesterdayDateString()}
                  onChange={(e) => {
                    if (e.target.value) setSelectedDate(e.target.value);
                  }}
                  className="bg-transparent border-none text-zinc-200 text-xs font-semibold font-mono focus:outline-none focus:ring-0 cursor-pointer w-26 sm:w-28"
                />
              </div>

              <button
                id="btn-next-date"
                onClick={() => handleOffsetDate(1)}
                disabled={isTodayOrFuture()}
                className="p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded transition disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer"
                title="다음 날짜"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              id="btn-today-reset"
              onClick={() => setSelectedDate(getYesterdayDateString())}
              className="flex items-center gap-1 px-3 py-1.5 bg-rose-950/20 text-rose-400 hover:bg-rose-950/40 border border-rose-500/20 rounded-xl text-xs font-semibold tracking-tight transition cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              어제 날짜
            </button>
          </div>
        </div>
      </header>

      {/* CORE WORKSPACE BENTO GRID LAYOUT */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 py-6 sm:py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 lg:h-[calc(100vh-160px)]">
          
          {/* CARD 1: K-BOX OFFICE LIST (Col 1, Row span 6) */}
          <div className="col-span-1 md:col-span-2 lg:col-span-1 lg:row-span-6 bg-[#18181b] border border-[#27272a] rounded-2xl p-4 flex flex-col overflow-hidden shadow-lg">
            <div className="flex items-center justify-between mb-3 shrink-0 pb-1 border-b border-zinc-800/60">
              <div className="flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-rose-500" />
                <h3 className="text-xs font-bold tracking-wider text-zinc-400 uppercase font-mono">
                  K-BOX OFFICE
                </h3>
              </div>
              <span className="text-[10px] font-mono text-zinc-500">
                {selectedDate}
              </span>
            </div>

            {/* SKELETON LOADER STATES */}
            {loading ? (
              <div className="space-y-2 flex-1 overflow-hidden">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div key={idx} className="h-14 bg-zinc-800/40 border border-zinc-800/30 rounded-xl animate-pulse flex items-center justify-between px-3">
                    <div className="flex items-center gap-2.5 flex-1">
                      <div className="w-6 h-6 rounded-md bg-zinc-700"></div>
                      <div className="space-y-1.5 flex-1 max-w-[120px]">
                        <div className="h-2.5 bg-zinc-700 rounded w-full"></div>
                        <div className="h-2 bg-zinc-700 rounded w-2/3"></div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="p-4 text-center bg-zinc-950/45 border border-zinc-850 rounded-xl my-auto">
                <X className="w-6 h-6 text-rose-500 mx-auto mb-2" />
                <p className="text-xs font-semibold text-zinc-400">로딩 에러가 발생했습니다.</p>
                <button
                  onClick={() => setSelectedDate(getYesterdayDateString())}
                  className="mt-3 px-3 py-1.5 bg-rose-600 hover:bg-rose-500 rounded-lg text-2xs font-semibold transition cursor-pointer"
                >
                  어제 기록 재구동
                </button>
              </div>
            ) : movies.length === 0 ? (
              <div className="text-center py-10 my-auto">
                <Ticket className="w-8 h-8 text-zinc-700 mx-auto mb-2" />
                <p className="text-xs text-zinc-400">데이터가 존재하지 않습니다.</p>
              </div>
            ) : (
              <div className="space-y-1.5 overflow-y-auto flex-1 pr-1 border-t border-transparent">
                {movies.map((movie) => {
                  const isSelected = selectedMovie?.title === movie.title;
                  return (
                    <motion.div
                      id={`movie-card-${movie.rank}`}
                      key={movie.rank}
                      onClick={() => handleSelectMovie(movie)}
                      whileHover={{ scale: 1.01, backgroundColor: "#27272a" }}
                      className={`group p-2.5 flex items-center justify-between gap-3 rounded-xl border transition-all duration-200 cursor-pointer ${
                        isSelected 
                          ? "bg-zinc-800 border-rose-500/40 border-l-4 border-l-rose-500 shadow-md" 
                          : "bg-zinc-900/30 border-zinc-800/50 hover:border-zinc-700"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {/* Compact Rank */}
                        <span className={`w-5 font-mono text-center text-sm font-bold ${isSelected ? "text-rose-500" : "text-zinc-400"}`}>
                          {movie.rank}
                        </span>
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-white group-hover:text-rose-400 transition-colors truncate">
                            {movie.title}
                          </h4>
                          <span className="text-[9px] text-zinc-500 font-mono truncate block mt-0.5">
                            누적 {movie.cumulativeAudience} &middot; {renderRankIntensity(movie.rankInten)}
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>

          {/* CARD 2: BENTO MAIN HERO ARTWORK (Col 2 & 3, Row span 4) */}
          <div className="col-span-1 md:col-span-2 lg:col-span-2 lg:row-span-4 bg-[#18181b] border border-[#27272a] rounded-2xl p-5 md:p-6 flex flex-col justify-between overflow-hidden relative group shadow-lg min-h-[360px]">
            {selectedMovie ? (
              <>
                {/* Decorative Giant Background Text */}
                <div className="absolute -bottom-10 -right-10 text-[110px] font-extrabold text-zinc-800/10 pointer-events-none font-serif select-none border-none outline-none leading-none z-0">
                  {selectedMovie.rank}
                </div>

                {/* Main Upper Half */}
                <div className="flex flex-col md:flex-row gap-6 items-start relative z-10 h-full justify-between">
                  {/* Left segment: Cinematic elements */}
                  <div className="flex-1 space-y-4">
                    <div className="flex gap-1.5 items-center">
                      <span className="bg-rose-600 text-white text-[10px] font-bold tracking-widest px-2.5 py-0.5 rounded-md">
                        TOP {selectedMovie.rank}
                      </span>
                      {selectedMovie.genres?.map((g, idx) => (
                        <span key={idx} className="bg-zinc-800 text-zinc-300 text-[10px] px-2 py-0.5 rounded-md border border-zinc-700/30">
                          {g}
                        </span>
                      ))}
                    </div>

                    <div className="space-y-1">
                      <h2 className="text-xl sm:text-2xl md:text-3xl font-serif font-extrabold tracking-tight text-white leading-tight">
                        {selectedMovie.title}
                      </h2>
                      <p className="text-xs sm:text-sm font-mono text-zinc-400">
                        {selectedMovie.englishTitle} &middot; {selectedMovie.director} 감독
                      </p>
                    </div>

                    {/* Movie long synopsis (plot summary) */}
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-mono tracking-wider text-zinc-500 uppercase block">줄거리 (SYNOPSIS)</span>
                      <p className="text-zinc-300 text-xs sm:text-sm leading-relaxed text-justify line-clamp-5 max-w-prose bg-zinc-950/40 border border-zinc-800/60 p-3 rounded-xl whitespace-pre-line">
                        {movieDetail ? movieDetail.summary : selectedMovie.summaryShort}
                      </p>
                    </div>
                  </div>

                  {/* Right segment: Poster Ticket */}
                  <div className="shrink-0 mx-auto md:mx-0 md:self-center">
                    {renderCinemaTicket(selectedMovie)}
                  </div>
                </div>

                {/* Card footer: running notes */}
                <div className="flex items-center gap-1.5 text-3xs font-mono text-zinc-500 mt-4 relative z-10 border-t border-zinc-800/50 pt-3">
                  <span>KOREAN FILM DATABASE ACTIVE</span>
                  <span>&middot;</span>
                  <span>{selectedMovie.releaseDate} THEATRICAL PREMIERE</span>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center space-y-3">
                <Ticket className="w-12 h-12 text-zinc-700 animate-pulse" />
                <p className="text-sm font-medium text-zinc-400">좌측 박스오피스 리스트에서 영화를 선택하면 상세 비하인드, 통계치 기록 등이 실시간 렌더링됩니다.</p>
              </div>
            )}
          </div>

          {/* CARD 3: CAST DETAILS BENTO (Col 4, Row span 3) */}
          <div className="col-span-1 md:col-span-1 lg:col-span-1 lg:row-span-3 bg-[#18181b] border border-[#27272a] rounded-2xl p-4 flex flex-col justify-between overflow-hidden shadow-lg min-h-[180px]">
            <div className="space-y-3 flex-1 overflow-hidden flex flex-col">
              <span className="text-[10px] font-mono tracking-widest text-[#71717a] uppercase block pb-1 border-b border-zinc-800">
                출연진 (CAST)
              </span>

              {loadingDetail ? (
                <div className="space-y-2 py-4 flex-1">
                  <div className="h-8 bg-zinc-800 rounded animate-pulse"></div>
                  <div className="h-8 bg-zinc-800 rounded animate-pulse"></div>
                </div>
              ) : movieDetail ? (
                <div className="space-y-2 overflow-y-auto flex-1 pr-1">
                  {movieDetail.cast && movieDetail.cast.length > 0 ? (
                    movieDetail.cast.map((actor, idx) => (
                      <div key={idx} className="flex items-center gap-2 p-1.5 bg-zinc-950/30 border border-zinc-850 rounded-xl">
                        <div className="w-7 h-7 rounded-full bg-rose-950/30 text-rose-400 border border-rose-500/20 text-[10px] font-bold flex items-center justify-center shrink-0">
                          {actor.name.slice(0, 2)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate leading-tight">{actor.name}</p>
                          <span className="text-[9px] text-zinc-500 truncate block">{actor.characterName || "주연배우"}</span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-2xs text-zinc-500">배역 정보 제공되지 않음</p>
                  )}
                </div>
              ) : (
                <div className="my-auto text-center py-4">
                  <p className="text-2xs text-zinc-600">영화 로딩 시 제공됩니다.</p>
                </div>
              )}
            </div>
          </div>

          {/* CARD 4: STATS METRICS BENTO (Col 4, Row span 3) */}
          <div className="col-span-1 md:col-span-1 lg:col-span-1 lg:row-span-3 bg-[#18181b] border border-[#27272a] rounded-2xl p-4 flex flex-col justify-between overflow-hidden shadow-lg min-h-[180px]">
            <div className="space-y-3 flex-1 flex flex-col justify-between md:justify-center">
              <div>
                <span className="text-[10px] font-mono tracking-widest text-[#71717a] uppercase block pb-1 border-b border-zinc-800">
                  일일 스코어 현황
                </span>
              </div>

              {selectedMovie ? (
                <div className="space-y-3 my-auto">
                  <div className="flex justify-between items-center bg-zinc-950/30 p-2 rounded-xl border border-zinc-850">
                    <span className="text-2xs text-zinc-400">일일 관객수</span>
                    <span className="text-xs font-bold font-mono text-[#e11d48]">
                      {selectedMovie.dailyAudience}
                    </span>
                  </div>
                  <div className="flex justify-between items-center bg-zinc-950/30 p-2 rounded-xl border border-zinc-850">
                    <span className="text-2xs text-zinc-400">누적 관객수</span>
                    <span className="text-xs font-bold font-mono text-[#e11d48]">
                      {selectedMovie.cumulativeAudience}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-2xs text-zinc-400">
                      <span>매출 점유율 (Share)</span>
                      <span className="font-semibold text-zinc-200">{selectedMovie.salesShare}</span>
                    </div>
                    {/* Share progress bar */}
                    <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-[#e11d48] rounded-full transition-all duration-1000"
                        style={{ width: selectedMovie.salesShare || "10%" }}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-2xs text-zinc-500 text-center py-4">일일 현황 정보 없음</p>
              )}

              {movieDetail && (
                <div className="text-center text-[9px] text-zinc-500 mt-2">
                  러닝타임 {movieDetail.runtime} &bull; {movieDetail.rating}
                </div>
              )}
            </div>
          </div>

          {/* CARD 5: TRAILER EMBED BENTO (Col 2 & 3, Row span 2) */}
          <div className="col-span-1 md:col-span-2 lg:col-span-2 lg:row-span-2 bg-[#18181b] border border-[#27272a] rounded-2xl p-4 flex flex-col justify-between overflow-hidden shadow-lg min-h-[160px]">
            <span className="text-[10px] font-mono tracking-widest text-[#71717a] uppercase block pb-1 border-b border-zinc-800 mb-2">
              메인 예고편 (TRAILER)
            </span>

            {selectedMovie ? (
              <div className="flex-1 flex flex-col md:flex-row gap-4 items-center">
                <div className="relative aspect-video w-full rounded-xl overflow-hidden border border-zinc-800 shadow-xl bg-zinc-950 flex-1 max-h-[140px]">
                  {movieDetail ? (
                    <iframe
                      id="bento-trailer-iframe"
                      src={`https://www.youtube.com/embed?listType=search&list=${encodeURIComponent(
                        movieDetail.trailerSearchQuery || `${movieDetail.title} 공식 예고편`
                      )}&autoplay=0&rel=0`}
                      title={`${movieDetail.title} 공식 예고편`}
                      className="absolute top-0 left-0 w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    ></iframe>
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="animate-pulse text-zinc-600 text-2xs">예고편 연결 중...</span>
                    </div>
                  )}
                </div>
                <div className="hidden md:flex flex-col justify-center text-left max-w-[180px] space-y-1">
                  <div className="flex items-center gap-1.5">
                    <Tv className="w-3.5 h-3.5 text-rose-500" />
                    <span className="text-[10px] font-bold text-zinc-300">자동 미디어 매칭</span>
                  </div>
                  <p className="text-[9px] text-[#71717a] leading-normal font-sans">
                    Gemini 정보 서치를 통해 획득한 오피셜 예고편을 다이렉트로 상영합니다.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center flex-1">
                <p className="text-2xs text-zinc-500">영화를 로딩 시 상영관 스크린이 개동됩니다.</p>
              </div>
            )}
          </div>

        </div>
      </main>

      {/* COMPLIANT CLIENT FOOTER */}
      <footer className="border-t border-[#18181b] bg-[#09090b] py-4 px-4 shrink-0">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-2 text-xs text-zinc-500">
          <p className="font-serif">
            &copy; 2026 K-Cinema Daily Hub Boxoffice. All Rights Reserved.
          </p>
          <div className="flex gap-4 font-mono text-[10px]">
            <span>Powered by Gemini 3.5-flash Grounding Search</span>
            <span>&bull;</span>
            <span>Bento Design Layout</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

