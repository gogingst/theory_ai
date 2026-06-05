import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;
app.use(express.json());

// ─────────────────────────────────────────────
// SDK 초기화
// ─────────────────────────────────────────────
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const KOFIC_API_KEY = process.env.KOFIC_API_KEY;

let ai: GoogleGenAI | null = null;
if (GEMINI_API_KEY && GEMINI_API_KEY !== "MY_GEMINI_API_KEY") {
  try {
    ai = new GoogleGenAI({
      apiKey: GEMINI_API_KEY,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
    console.log("✅ Gemini AI 초기화 완료.");
  } catch (err) {
    console.error("❌ Gemini AI 초기화 실패:", err);
  }
} else {
  console.log("⚠️  Gemini API 키 없음. 폴백 모드로 실행합니다.");
}

const isKoficActive =
  !!KOFIC_API_KEY &&
  KOFIC_API_KEY !== "MY_KOFIC_API_KEY" &&
  KOFIC_API_KEY !== "";

if (isKoficActive) {
  console.log("✅ Kofic API 키 확인 완료.");
} else {
  console.log("⚠️  Kofic API 키 없음. 폴백 모드로 실행합니다.");
}

// ─────────────────────────────────────────────
// 폴백 데이터
// ─────────────────────────────────────────────
const FALLBACK_BOX_OFFICE = [
  {
    rank: 1, rankInten: "0", movieCd: "",
    title: "범죄도시4", englishTitle: "The Roundup: Punishment",
    releaseDate: "2024-04-24", dailyAudience: "324,510명",
    cumulativeAudience: "11,210,400명", salesShare: "44.5%",
    director: "허명행", genres: ["액션", "범죄", "스릴러"],
    summaryShort: "괴물형사 마석도, 대규모 온라인 불법 도박 조직을 움직이는 특수부대 용병 출신의 빌런 백창기 소탕 작전!",
  },
  {
    rank: 2, rankInten: "+1", movieCd: "",
    title: "인사이드 아웃 2", englishTitle: "Inside Out 2",
    releaseDate: "2024-06-12", dailyAudience: "215,800명",
    cumulativeAudience: "5,600,000명", salesShare: "28.2%",
    director: "켈시 맨", genres: ["애니메이션", "코미디", "판타지"],
    summaryShort: "머릿속 감정 컨트롤 본부에 '불안', '당황', '따분', '부럽'이라는 새로운 감정들이 등장하며 벌어지는 일들!",
  },
  {
    rank: 3, rankInten: "-1", movieCd: "",
    title: "파묘", englishTitle: "Exhuma",
    releaseDate: "2024-02-22", dailyAudience: "85,420명",
    cumulativeAudience: "11,910,200명", salesShare: "12.1%",
    director: "장재현", genres: ["미스터리", "공포", "스릴러"],
    summaryShort: "거액의 돈을 받고 수상한 묘를 이장한 풍수사와 장의사, 무속인들에게 벌어지는 기이한 일을 그린 미스터리 오컬트.",
  },
  {
    rank: 4, rankInten: "0", movieCd: "",
    title: "하이재킹", englishTitle: "Hijack 1971",
    releaseDate: "2024-06-21", dailyAudience: "71,200명",
    cumulativeAudience: "1,520,000명", salesShare: "7.8%",
    director: "김성한", genres: ["드라마", "스릴러"],
    summaryShort: "1971년 대한민국 상공, 여객기가 공중 납치된 극한의 상황 속에서 승객들을 구하기 위해 사투를 벌이는 조종사들의 이야기.",
  },
  {
    rank: 5, rankInten: "New", movieCd: "",
    title: "설계자", englishTitle: "The Plot",
    releaseDate: "2024-05-29", dailyAudience: "45,110명",
    cumulativeAudience: "520,000명", salesShare: "3.5%",
    director: "이요섭", genres: ["범죄", "드라마"],
    summaryShort: "의뢰받은 청부 살인을 완벽한 사고사로 조작하는 설계자 영일이 예기치 못한 사건에 휘말리며 벌어지는 범죄 스릴러.",
  },
  {
    rank: 6, rankInten: "-1", movieCd: "",
    title: "퓨리오사: 매드맥스 사가", englishTitle: "Furiosa: A Mad Max Saga",
    releaseDate: "2024-05-22", dailyAudience: "32,450명",
    cumulativeAudience: "1,410,000명", salesShare: "2.1%",
    director: "조지 밀러", genres: ["액션", "SF", "어드벤처"],
    summaryShort: "문명 붕괴 45년 후, 황무지에 떨어진 '퓨리오사'가 고향으로 돌아가기 위해 자신의 인생 전부를 건 거대한 사투를 시작한다.",
  },
  {
    rank: 7, rankInten: "+2", movieCd: "",
    title: "원더랜드", englishTitle: "Wonderland",
    releaseDate: "2024-06-05", dailyAudience: "21,500명",
    cumulativeAudience: "620,000명", salesShare: "1.2%",
    director: "김태용", genres: ["SF", "드라마", "멜로"],
    summaryShort: "죽은 사람을 인공지능으로 복원하는 영상통화 서비스 '원더랜드'를 통해 사랑하는 사람을 다시 만나는 이들의 휴먼 드라마.",
  },
  {
    rank: 8, rankInten: "-2", movieCd: "",
    title: "존 윅 4", englishTitle: "John Wick: Chapter 4",
    releaseDate: "2023-04-12", dailyAudience: "12,120명",
    cumulativeAudience: "1,920,000명", salesShare: "0.8%",
    director: "채드 스타헬스키", genres: ["액션", "스릴러"],
    summaryShort: "자유를 향한 마지막 관문을 마주한 존 윅이 최고 회의를 무너뜨리기 위해 전 세계 암살자들과의 사투에 돌입한다.",
  },
  {
    rank: 9, rankInten: "-1", movieCd: "",
    title: "노량: 죽음의 바다", englishTitle: "Noryang: Deadly Sea",
    releaseDate: "2023-12-20", dailyAudience: "8,940명",
    cumulativeAudience: "4,570,000명", salesShare: "0.4%",
    director: "김한민", genres: ["역사", "액션", "전쟁"],
    summaryShort: "임진왜란 최후의 장전, 거대한 노량해전해상에서 왜군 총퇴각을 격퇴하기 위한 이순신 장군의 마지막 사투.",
  },
  {
    rank: 10, rankInten: "0", movieCd: "",
    title: "혹성탈출: 새로운 시대", englishTitle: "Kingdom of the Planet of the Apes",
    releaseDate: "2024-05-08", dailyAudience: "7,800명",
    cumulativeAudience: "890,000명", salesShare: "0.3%",
    director: "웨스 볼", genres: ["SF", "액션", "스릴러"],
    summaryShort: "인류의 문명이 몰락한 후 수세대가 흐른 뒤, 새로운 지배자가 된 유인원 제국과 숲 속에서 야생화된 인간들의 사투.",
  },
];

const FALLBACK_DETAILS: Record<string, any> = {
  "범죄도시4": {
    title: "범죄도시4", englishTitle: "The Roundup: Punishment",
    director: "허명행", genres: ["액션", "범죄", "스릴러", "코미디"],
    runtime: "109분", rating: "15세 이상 관람가", releaseDate: "2024-04-24",
    summary: "신종 마약 사건 해결 후 3년, 괴물형사 '마석도'와 서울 광수대는 배달앱을 이용한 마약 판매 사건을 수사하던 중, 수배 중인 앱 개발자가 필리핀에서 사망한 사건이 대규모 온라인 불법 도박 조직과 연계되어 있음을 알아낸다. 필리핀에 거점을 두고 납치, 감금, 폭행, 살인 등으로 대한민국 온라인 불법 도박 시장을 장악한 특수부대 용병 출신의 빌런 '백창기'와 한국에서 더 큰 판을 짜고 있는 IT 업계 천재 CEO '장동철'. '마석도'는 국경 없는 범죄를 소탕하기 위해 다시 한번 판을 흔든다.",
    cast: [
      { name: "마동석", englishName: "Don Lee", characterName: "마석도 (형사)" },
      { name: "김무열", englishName: "Kim Mu-yeol", characterName: "백창기 (용병 출신 빌런)" },
      { name: "박지환", englishName: "Park Ji-hwan", characterName: "장이수 (공조 파트너)" },
      { name: "이동휘", englishName: "Lee Dong-hwi", characterName: "장동철 (IT 천재)" },
    ],
    funFacts: [
      "실제 무술감독 경력이 압도적인 허명행 감독이 다이렉터 데뷔를 완수한 정통 리얼 액션 무비입니다.",
      "장이수 역의 박지환 배우가 주도하는 코믹 시퀀스 멜로디가 극장에서 기립 폭소를 유도했습니다.",
      "필리핀 카지노와 불법 토토 사이트 범죄를 실제 모티브로 하여 극단적인 실감성을 부여했습니다.",
    ],
    trailerSearchQuery: "범죄도시4 공식 예고편",
  },
  "인사이드 아웃 2": {
    title: "인사이드 아웃 2", englishTitle: "Inside Out 2",
    director: "켈시 맨", genres: ["애니메이션", "코미디", "판타지", "가족"],
    runtime: "96분", rating: "전체 관람가", releaseDate: "2024-06-12",
    summary: "13살이 된 라일리의 머릿속 감정 컨트롤 본부. 평화롭던 일상에 사춘기 경보가 울리고, '불안', '당황', '따분', '부럽'이라는 새로운 감정들이 대거 본부에 들이닥친다. 기존 감정인 기쁨, 슬픔, 버럭, 까칠, 소심은 사춘기 라일리의 자아를 형성하는 과정에서 쫓겨나 유리병에 갇히는 신세가 되고 만다.",
    cast: [
      { name: "에이미 포엘러", englishName: "Amy Poehler", characterName: "기쁨이 (Joy)" },
      { name: "마야 루돌프", englishName: "Maya Rudolph", characterName: "불안이 (Anxiety)" },
      { name: "필리스 스미스", englishName: "Phyllis Smith", characterName: "슬픔이 (Sadness)" },
      { name: "토니 헤일", englishName: "Tony Hale", characterName: "소심이 (Fear)" },
    ],
    funFacts: [
      "픽사 역사상 역대급 오프닝 스코어를 달성하며 글로벌 애니메이션 흥행 기록을 전부 새로 썼습니다.",
      "사춘기에 맞이하는 다중적 자아 형성을 심리학적으로 완벽하게 묘사해 성인 관객들의 심금을 울렸습니다.",
      "'따분(Ennui)' 캐릭터는 프랑스 출신 전설적인 배우 아델 에그자르코풀로스가 더빙해 디테일을 높였습니다.",
    ],
    trailerSearchQuery: "인사이드 아웃 2 공식 예고편",
  },
  "파묘": {
    title: "파묘", englishTitle: "Exhuma",
    director: "장재현", genres: ["미스터리", "공포", "스릴러", "오컬트"],
    runtime: "134분", rating: "15세 이상 관람가", releaseDate: "2024-02-22",
    summary: "미국 LA, 거액의 의뢰를 받은 무당 '화림'과 '봉길'은 대물림되는 기이한 병을 앓는 집안의 장손을 만난다. 조상의 묫자리가 화근임을 알아챈 '화림'은 파묘를 제안하고, 최고의 풍수사 '상덕'과 장의사 '영근'이 합류한다. 절대 사람이 누울 자리가 없는 악지에 묻힌 의문의 무덤. '상덕'은 불길한 기운을 느끼고 이장을 거절하지만, '화림'의 설득으로 결국 파묘가 시작된다.",
    cast: [
      { name: "최민식", englishName: "Choi Min-sik", characterName: "김상덕 (풍수사)" },
      { name: "김고은", englishName: "Kim Go-eun", characterName: "이화림 (무당)" },
      { name: "유해진", englishName: "Yoo Hae-jin", characterName: "고영근 (장의사)" },
      { name: "이도현", englishName: "Lee Do-hyun", characterName: "윤봉길 (법사)" },
    ],
    funFacts: [
      "한국 정통 풍수지리와 전통 상장례, 그리고 무속 신앙을 완벽한 리서치로 녹여낸 명작 오컬트 영화입니다.",
      "김고은 배우의 대살굿 씬은 타 무속인 전문가들도 진짜로 혀를 내두를 수준의 리얼리티 연기였습니다.",
      "장재현 감독은 검은 사제들, 사바하를 거쳐 드디어 '오컬트 거장'이자 1천만 흥행 감독 타이틀을 거머쥐었습니다.",
    ],
    trailerSearchQuery: "파묘 공식 예고편",
  },
};

// ─────────────────────────────────────────────
// 유틸리티 헬퍼
// ─────────────────────────────────────────────

/** Kobis API 날짜 포맷(YYYYMMDD 또는 YYYY-MM-DD)을 YYYY-MM-DD로 정규화 */
function normalizeDate(raw: string): string {
  const cleaned = raw.replace(/-/g, "");
  if (cleaned.length === 8) {
    return `${cleaned.substring(0, 4)}-${cleaned.substring(4, 6)}-${cleaned.substring(6, 8)}`;
  }
  return raw; // 이미 올바른 포맷이거나 알 수 없는 포맷
}

/** Kofic rankInten 값을 사람이 읽기 좋은 문자열로 변환 */
function formatRankInten(rankOldAndNew: string, rankInten: string): string {
  if (rankOldAndNew === "NEW") return "New";
  const val = Number(rankInten);
  if (val > 0) return `+${val}`;
  if (val < 0) return `${val}`;
  return "0";
}

/** Gemini/AI 응답 텍스트에서 JSON을 추출 (마크다운 코드블록 자동 제거) */
function extractJson(text: string): any {
  // 1. 직접 파싱 시도
  try { return JSON.parse(text); } catch { /* next */ }

  // 2. ```json ... ``` 코드블록 제거 후 파싱
  const codeBlockMatch = text.match(/```(?:json)?([\s\S]*?)```/);
  if (codeBlockMatch?.[1]) {
    try { return JSON.parse(codeBlockMatch[1].trim()); } catch { /* next */ }
  }

  // 3. 배열 경계 추출
  const arrStart = text.indexOf("[");
  const arrEnd = text.lastIndexOf("]");
  if (arrStart !== -1 && arrEnd !== -1) {
    try { return JSON.parse(text.substring(arrStart, arrEnd + 1)); } catch { /* next */ }
  }

  // 4. 객체 경계 추출
  const objStart = text.indexOf("{");
  const objEnd = text.lastIndexOf("}");
  if (objStart !== -1 && objEnd !== -1) {
    try { return JSON.parse(text.substring(objStart, objEnd + 1)); } catch { /* next */ }
  }

  throw new Error("Gemini 응답에서 JSON 추출 실패: " + text.substring(0, 200));
}

// ─────────────────────────────────────────────
// Kofic(Kobis) API 헬퍼
// ─────────────────────────────────────────────
const KOBIS_BASE = "http://www.kobis.or.kr/kobisopenapi/webservice/rest";

async function fetchKoficBoxOffice(dateStr: string): Promise<any[]> {
  const targetDt = dateStr.replace(/-/g, "");
  const url = `${KOBIS_BASE}/boxoffice/searchDailyBoxOfficeList.json?key=${KOFIC_API_KEY}&targetDt=${targetDt}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Kofic 박스오피스 API 오류: ${res.status}`);
  const data: any = await res.json();
  return data.boxOfficeResult?.dailyBoxOfficeList ?? [];
}

async function fetchKoficMovieInfo(movieCd: string): Promise<any | null> {
  const url = `${KOBIS_BASE}/movie/searchMovieInfo.json?key=${KOFIC_API_KEY}&movieCd=${movieCd}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Kofic 영화정보 API 오류: ${res.status}`);
  const data: any = await res.json();
  return data.movieInfoResult?.movieInfo ?? null;
}

async function searchKoficMovieByTitle(title: string): Promise<any | null> {
  const url = `${KOBIS_BASE}/movie/searchMovieList.json?key=${KOFIC_API_KEY}&movieNm=${encodeURIComponent(title)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Kofic 영화검색 API 오류: ${res.status}`);
  const data: any = await res.json();
  const list: any[] = data.movieListResult?.movieList ?? [];
  return list[0] ?? null;
}

// ─────────────────────────────────────────────
// Gemini 헬퍼
// ─────────────────────────────────────────────

/** 여러 영화 제목에 대한 한 줄 줄거리를 한 번의 Gemini 호출로 일괄 생성 */
async function generateSummariesBatch(titles: string[]): Promise<Record<string, string>> {
  if (!ai || titles.length === 0) return {};
  const titlesList = titles.join(", ");
  const prompt = `당신은 한국 영화 데이터베이스 전문가입니다. 아래 영화 목록에 대해 각각 40자 이내의 짧고 흥미로운 한국어 줄거리 요약을 작성해주세요: ${titlesList}.
반드시 아래 형식의 JSON 객체만 반환하세요 (마크다운 금지):
{
  "영화제목1": "요약 줄거리1",
  "영화제목2": "요약 줄거리2"
}`;

  const response = await ai.models.generateContent({
    model: "gemini-2.0-flash",
    contents: prompt,
    config: { responseMimeType: "application/json" },
  });
  if (!response.text) return {};
  return extractJson(response.text);
}

/** 개별 영화의 상세 줄거리·트리비아·트레일러 쿼리를 Gemini로 생성 */
async function generateMovieEnrichment(
  title: string,
  englishTitle: string,
  director: string,
  releaseDate: string,
): Promise<{ summary: string; funFacts: string[]; trailerSearchQuery: string } | null> {
  if (!ai) return null;
  const prompt = `당신은 프리미엄 영화 데이터베이스의 전문 영화 아카이비스트입니다.
영화: "${title}" (영문: "${englishTitle}"), 감독: ${director}, 개봉일: ${releaseDate}

아래 JSON 형식으로만 응답하세요 (마크다운 금지):
{
  "summary": "한국어로 작성된 최소 3~4문장의 정확하고 몰입감 있는 영화 줄거리",
  "funFacts": [
    "한국어 제작 비하인드 또는 트리비아 #1",
    "한국어 캐스팅/촬영 비하인드 #2",
    "한국어 흥행 또는 음악 관련 트리비아 #3"
  ],
  "trailerSearchQuery": "'${title} 공식 예고편'과 같은 최적화된 유튜브 검색 쿼리"
}`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
      },
    });
    if (!response.text) return null;
    return extractJson(response.text);
  } catch (err) {
    console.error(`Gemini 영화 상세 생성 실패 [${title}]:`, err);
    return null;
  }
}

// ─────────────────────────────────────────────
// API 엔드포인트
// ─────────────────────────────────────────────

/** GET /api/boxoffice?date=YYYY-MM-DD */
app.get("/api/boxoffice", async (req, res) => {
  const dateStr = (req.query.date as string) || "2024-06-04";
  console.log(`[API] 박스오피스 조회: ${dateStr}`);

  // 1. Kofic API 우선 시도
  if (isKoficActive) {
    try {
      const rawList = await fetchKoficBoxOffice(dateStr);
      if (rawList.length > 0) {
        // 박스오피스 기본 데이터 매핑 (Kofic 상세정보 호출 없이)
        const movies = rawList.map((item: any) => ({
          rank: Number(item.rank),
          rankInten: formatRankInten(item.rankOldAndNew, item.rankInten),
          title: item.movieNm,
          englishTitle: "",           // 박스오피스 API는 영문제목 미제공 → 상세조회 시 보완
          releaseDate: normalizeDate(item.openDt || ""),
          dailyAudience: `${Number(item.audiCnt).toLocaleString()}명`,
          cumulativeAudience: `${Number(item.audiAcc).toLocaleString()}명`,
          salesShare: `${item.salesShare}%`,
          director: "",               // 상세조회 시 보완
          genres: [] as string[],     // 상세조회 시 보완
          summaryShort: "",
          movieCd: item.movieCd,
        }));

        // Gemini로 한 번에 한 줄 줄거리 생성 (실패해도 fallback)
        let summariesMap: Record<string, string> = {};
        try {
          summariesMap = await generateSummariesBatch(movies.map(m => m.title));
        } catch (e) {
          console.error("Gemini 줄거리 일괄 생성 실패:", e);
        }

        // 줄거리 적용 (Gemini → 폴백 데이터 → 기본 문구 순)
        for (const movie of movies) {
          movie.summaryShort =
            summariesMap[movie.title] ||
            FALLBACK_BOX_OFFICE.find(f => f.title === movie.title)?.summaryShort ||
            `${movie.title} - 지금 극장에서 만나보세요.`;
        }

        return res.json({ date: dateStr, movies });
      }
    } catch (koficErr) {
      console.error("[API] Kofic 박스오피스 조회 실패, 폴백으로 전환:", koficErr);
    }
  }

  // 2. Gemini 검색 폴백
  if (ai) {
    try {
      const prompt = `당신은 한국 영화 데이터베이스 전문가입니다.
${dateStr}의 한국 일별 박스오피스 TOP 10을 실제 데이터에 기반하여 조회해주세요.
실제 데이터가 없으면 해당 시기의 실제 개봉작 기준으로 합리적으로 재구성하세요.

반드시 아래 JSON 배열 형식으로만 응답하세요 (마크다운 금지):
[
  {
    "rank": 1,
    "rankInten": "0",
    "title": "영화 제목",
    "englishTitle": "English Title",
    "releaseDate": "YYYY-MM-DD",
    "dailyAudience": "관객수 (예: 250,121명)",
    "cumulativeAudience": "누적관객수 (예: 4,210,022명)",
    "salesShare": "매출액점유율 (예: 45.2%)",
    "director": "감독이름",
    "genres": ["액션", "코미디"],
    "summaryShort": "40자 이내 한 줄 줄거리",
    "movieCd": ""
  }
]`;

      const response = await ai.models.generateContent({
        model: "gemini-2.0-flash",
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
          responseMimeType: "application/json",
        },
      });
      if (!response.text) throw new Error("Gemini 응답 없음");
      const movies = extractJson(response.text);
      return res.json({ date: dateStr, movies });
    } catch (err) {
      console.error("[API] Gemini 박스오피스 조회 실패:", err);
    }
  }

  // 3. 정적 폴백
  console.log("[API] 정적 폴백 데이터 반환");
  return res.json({ date: dateStr, movies: FALLBACK_BOX_OFFICE });
});


/** GET /api/moviedetail?title=...&englishTitle=...&movieCd=... */
app.get("/api/moviedetail", async (req, res) => {
  const title = (req.query.title as string) || "";
  const englishTitle = (req.query.englishTitle as string) || "";
  const movieCd = (req.query.movieCd as string) || "";
  console.log(`[API] 영화 상세 조회: "${title}" (코드: ${movieCd || "없음"})`);

  if (!title) {
    return res.status(400).json({ error: "영화 제목이 필요합니다." });
  }

  const cached = FALLBACK_DETAILS[title];

  // 1. Kofic 상세 정보 조회
  let koficInfo: any = null;
  if (isKoficActive) {
    try {
      let cd = movieCd;
      if (!cd) {
        const found = await searchKoficMovieByTitle(title);
        cd = found?.movieCd ?? "";
      }
      if (cd) {
        koficInfo = await fetchKoficMovieInfo(cd);
      }
    } catch (err) {
      console.error(`[API] Kofic 상세 조회 실패 [${title}]:`, err);
    }
  }

  // Kofic 데이터 또는 캐시/기본값으로 구조화된 필드 설정
  const finalTitle = koficInfo?.movieNm || title;
  const finalEnglishTitle = koficInfo?.movieNmEn || englishTitle;
  const finalDirector = koficInfo?.directors?.[0]?.peopleNm || cached?.director || "정보 없음";
  const finalGenres: string[] = koficInfo?.genres?.map((g: any) => g.genreNm) || cached?.genres || ["드라마"];
  const finalRuntime = koficInfo?.showTm ? `${koficInfo.showTm}분` : (cached?.runtime || "120분");
  const finalRating = koficInfo?.audits?.[0]?.watchGradeNm || cached?.rating || "15세 이상 관람가";
  const finalReleaseDate = koficInfo?.openDt ? normalizeDate(koficInfo.openDt) : (cached?.releaseDate || "");
  const finalCast = koficInfo?.actors?.length > 0
    ? koficInfo.actors.slice(0, 8).map((a: any) => ({
        name: a.peopleNm,
        englishName: a.peopleNmEn || "",
        characterName: a.cast || "주연배우",
      }))
    : (cached?.cast || [{ name: "주연 배우", englishName: "Main Actor", characterName: "주인공" }]);

  // 2. Gemini로 줄거리·트리비아·트레일러 쿼리 생성
  const enrichment = await generateMovieEnrichment(finalTitle, finalEnglishTitle, finalDirector, finalReleaseDate);
  const summary = enrichment?.summary || cached?.summary ||
    `영화 [${finalTitle}]은 탄탄한 연출진과 깊이 있는 시나리오를 통해 흥미진진한 몰입감을 전해주는 고품격 대한민국 상영작입니다.`;
  const funFacts = enrichment?.funFacts || cached?.funFacts || [
    "역대 오리지널 시나리오 작업을 위해 철저한 비밀 유지가 수행되었습니다.",
    "음악 감독이 정성이 깃든 악단 연주를 동원하여 감동의 크기를 배가했습니다.",
    "촬영 도중 기후 변화 등 온갖 악조건 속에서 야간 씬 소화 투혼이 기사에 보도되었습니다.",
  ];
  const trailerSearchQuery = enrichment?.trailerSearchQuery || cached?.trailerSearchQuery || `${finalTitle} 공식 예고편`;

  return res.json({
    title: finalTitle,
    englishTitle: finalEnglishTitle,
    director: finalDirector,
    genres: finalGenres,
    runtime: finalRuntime,
    rating: finalRating,
    releaseDate: finalReleaseDate,
    summary,
    cast: finalCast,
    funFacts,
    trailerSearchQuery,
  });
});


// ─────────────────────────────────────────────
// 서버 시작
// ─────────────────────────────────────────────
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("✅ Vite 개발 미들웨어 마운트 완료.");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("✅ 프로덕션 정적 파일 서빙 중.");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🎬 서버 실행 중: http://localhost:${PORT}`);
  });
}

startServer();
