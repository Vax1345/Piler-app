// רכיב ראשי של יישום Hebrew TTS Studio
import { useState, useRef, useCallback, useEffect } from "react";

// ---- טיפוסים ----

// מנועי TTS זמינים
type TtsEngine = "gemini" | "edgetts";

// קולות Gemini זמינים
type GeminiVoice = "Zephyr" | "Puck" | "Kore" | "Charon";

// קולות Edge TTS עברי
type EdgeVoice = "he-IL-AvriNeural" | "he-IL-HilaNeural";

// מצבי ניגון
type PlayState = "idle" | "loading" | "playing" | "error";

// ---- קבועים ----

// טקסט ברירת מחדל לדגמה
const DEFAULT_TEXT =
  "שלום! [laughs] אני שמח להציג לכם את מודל הדיבור החדש של גוגל. [whispers] הוא יודע ללחוש, לצחוק ולדבר בקצב מושלם.";

// רשימת קולות Gemini עם תיאורים
const GEMINI_VOICES: { value: GeminiVoice; label: string; description: string }[] = [
  { value: "Zephyr", label: "Zephyr", description: "נשית, בהירה ונעימה" },
  { value: "Puck", label: "Puck", description: "גברי, חיוני ומבודח" },
  { value: "Kore", label: "Kore", description: "נשית, חמה ומקצועית" },
  { value: "Charon", label: "Charon", description: "גברי, עמוק ורציני" },
];

// רשימת קולות Edge TTS עברי
const EDGE_VOICES: { value: EdgeVoice; label: string; description: string }[] = [
  { value: "he-IL-AvriNeural", label: "אברי (גברי)", description: "קול גברי עברי טבעי" },
  { value: "he-IL-HilaNeural", label: "הילה (נשי)", description: "קול נשי עברי טבעי" },
];

// תגיות מהירות להוספה לטקסט Gemini
const QUICK_TAGS = [
  { tag: "[whispers]", label: "לוחש", icon: "🤫" },
  { tag: "[laughs]", label: "צוחק", icon: "😄" },
  { tag: "[sighs]", label: "נאנח", icon: "😮‍💨" },
  { tag: "[excited]", label: "נרגש", icon: "⚡" },
  { tag: "[short pause]", label: "הפסקה", icon: "⏸️" },
  { tag: "[sad]", label: "עצוב", icon: "😢" },
  { tag: "[angry]", label: "כועס", icon: "😠" },
];

// ---- רכיב אנימציית גל אודיו ----
function AudioWaveAnimation({ isPlaying }: { isPlaying: boolean }) {
  return (
    <div className="flex items-end justify-center gap-1 h-8" aria-hidden="true">
      {[...Array(7)].map((_, i) => (
        <div
          key={i}
          className={`w-1.5 rounded-full transition-all duration-300 ${
            isPlaying
              ? "audio-bar text-blue-400 bg-blue-400"
              : "bg-slate-600"
          }`}
          style={{
            height: isPlaying ? undefined : "6px",
            minHeight: "4px",
            maxHeight: "32px",
          }}
        />
      ))}
    </div>
  );
}

// ---- רכיב מסתון טעינה ----
function LoadingSpinner() {
  return (
    <div className="flex items-center justify-center gap-3">
      <svg
        className="w-5 h-5 animate-spin text-blue-400"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
      >
        <circle
          className="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="4"
        />
        <path
          className="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
        />
      </svg>
      <span className="text-sm text-slate-300">מייצר אודיו...</span>
    </div>
  );
}

// ---- רכיב נגן אודיו ----
interface AudioPlayerProps {
  audioUrl: string | null;
  playState: PlayState;
  engine: TtsEngine;
  onEnded: () => void;
  onError: () => void;
}

function AudioPlayer({ audioUrl, playState, engine, onEnded, onError }: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);

  // הפעלת האודיו כאשר נוצר URL חדש
  useEffect(() => {
    if (audioUrl && audioRef.current) {
      audioRef.current.load();
      audioRef.current.play().catch(() => {
        onError();
      });
    }
  }, [audioUrl, onError]);

  // צבע הנגן לפי מנוע
  const engineColor = engine === "gemini" ? "from-blue-600 to-blue-400" : "from-cyan-600 to-cyan-400";
  const engineName = engine === "gemini" ? "Google Gemini" : "Microsoft Edge TTS";

  if (playState === "loading") {
    return (
      <div className="card p-6 fade-in-up">
        <div className="flex flex-col items-center gap-4">
          <LoadingSpinner />
          <div className="shimmer w-full h-12 rounded-xl" />
        </div>
      </div>
    );
  }

  if (playState === "error") {
    return (
      <div className="card p-6 border-red-500/30 fade-in-up">
        <div className="flex items-center gap-3 text-red-400">
          <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="text-sm">שגיאה בניגון האודיו</span>
        </div>
      </div>
    );
  }

  if (!audioUrl) return null;

  return (
    <div className="card p-5 fade-in-up">
      {/* כותרת הנגן */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${engineColor} flex items-center justify-center`}>
            <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z" />
            </svg>
          </div>
          <div>
            <p className="text-xs text-slate-400">מייצר על ידי</p>
            <p className="text-sm font-semibold text-white">{engineName}</p>
          </div>
        </div>

        {/* אנימציית גל בזמן ניגון */}
        <AudioWaveAnimation isPlaying={playState === "playing"} />
      </div>

      {/* נגן HTML5 */}
      <audio
        ref={audioRef}
        controls
        className="w-full rounded-xl"
        onEnded={onEnded}
        onError={onError}
        onPlay={() => {}}
      >
        <source src={audioUrl} type={engine === "gemini" ? "audio/wav" : "audio/mpeg"} />
        הדפדפן שלך אינו תומך ברכיב אודיו.
      </audio>
    </div>
  );
}

// ---- רכיב כרטיס בחירת מנוע ----
interface EngineCardProps {
  engine: TtsEngine;
  selected: boolean;
  onSelect: () => void;
}

function EngineCard({ engine, selected, onSelect }: EngineCardProps) {
  const isGemini = engine === "gemini";

  return (
    <button
      onClick={onSelect}
      className={`flex-1 p-4 rounded-xl border-2 transition-all duration-200 text-right ${
        selected
          ? isGemini
            ? "border-blue-500 bg-blue-500/10"
            : "border-cyan-500 bg-cyan-500/10"
          : "border-slate-700 bg-slate-800/40 hover:border-slate-600"
      }`}
    >
      <div className="flex items-start gap-3">
        {/* אייקון המנוע */}
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
            isGemini
              ? "bg-gradient-to-br from-blue-600 to-purple-600"
              : "bg-gradient-to-br from-cyan-600 to-blue-500"
          }`}
        >
          {isGemini ? (
            <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="white" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          ) : (
            <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 3C6.477 3 2 7.477 2 13s4.477 10 10 10 10-4.477 10-10S17.523 3 12 3zm0 18c-4.411 0-8-3.589-8-8s3.589-8 8-8 8 3.589 8 8-3.589 8-8 8z"/>
              <path d="M9 9l6 3-6 3V9z" fill="white"/>
            </svg>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-white text-sm">
              {isGemini ? "Google Gemini" : "Microsoft Edge TTS"}
            </h3>
            {isGemini && (
              <span className="px-2 py-0.5 text-xs bg-purple-500/20 text-purple-300 rounded-full border border-purple-500/30">
                AI מתקדם
              </span>
            )}
            {!isGemini && (
              <span className="px-2 py-0.5 text-xs bg-green-500/20 text-green-300 rounded-full border border-green-500/30">
                חינמי
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            {isGemini
              ? "תמיכה בהבעות רגש, לחישה וצחוק"
              : "קולות עבריים טבעיים, ללא עלות"}
          </p>
        </div>

        {/* אינדיקטור בחירה */}
        <div
          className={`w-4 h-4 rounded-full border-2 flex-shrink-0 mt-0.5 transition-all ${
            selected
              ? isGemini
                ? "border-blue-500 bg-blue-500"
                : "border-cyan-500 bg-cyan-500"
              : "border-slate-600"
          }`}
        >
          {selected && (
            <div className="w-full h-full rounded-full flex items-center justify-center">
              <div className="w-1.5 h-1.5 rounded-full bg-white" />
            </div>
          )}
        </div>
      </div>
    </button>
  );
}

// ---- רכיב ראשי ----
export default function App() {
  // מצב הטקסט שיומר לדיבור
  const [text, setText] = useState(DEFAULT_TEXT);

  // מנוע TTS שנבחר
  const [engine, setEngine] = useState<TtsEngine>("gemini");

  // קול Gemini שנבחר
  const [geminiVoice, setGeminiVoice] = useState<GeminiVoice>("Zephyr");

  // קול Edge TTS שנבחר
  const [edgeVoice, setEdgeVoice] = useState<EdgeVoice>("he-IL-AvriNeural");

  // מצב ניגון האודיו
  const [playState, setPlayState] = useState<PlayState>("idle");

  // URL האודיו שנוצר
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  // הודעת שגיאה
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // ref לטקסטאייה (לצורך הוספת תגיות בעמדת הסמן)
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // ניקוי URL blob ישן כדי למנוע דליפת זיכרון
  useEffect(() => {
    return () => {
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  // ---- הוספת תגית בעמדת הסמן ----
  const insertTagAtCursor = useCallback((tag: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const currentText = text;

    // הוספת רווח לפני התגית אם צריך
    const needsSpaceBefore = start > 0 && currentText[start - 1] !== " ";
    const needsSpaceAfter = end < currentText.length && currentText[end] !== " ";

    const prefix = needsSpaceBefore ? " " : "";
    const suffix = needsSpaceAfter ? " " : "";
    const insertion = `${prefix}${tag}${suffix}`;

    const newText =
      currentText.substring(0, start) + insertion + currentText.substring(end);

    setText(newText);

    // החזרת מיקום הסמן לאחר התגית שנוספה
    const newCursorPos = start + insertion.length;
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(newCursorPos, newCursorPos);
    }, 0);
  }, [text]);

  // ---- שליחת בקשה ל-TTS ----
  const handleGenerate = useCallback(async () => {
    // ניקוי מצב קודם
    setErrorMessage(null);
    setPlayState("loading");

    // ניקוי URL קודם
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }

    try {
      // הגדרת endpoint לפי מנוע
      const endpoint = engine === "gemini" ? "/api/tts/gemini" : "/api/tts/edgetts";

      // הגדרת גוף הבקשה לפי מנוע
      const body =
        engine === "gemini"
          ? { text, voice: geminiVoice }
          : { text, voice: edgeVoice };

      // שליחת בקשה לשרת
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      // טיפול בשגיאות HTTP
      if (!response.ok) {
        let errorText = `שגיאת שרת: ${response.status}`;
        try {
          const errorData = await response.json();
          errorText = errorData.error || errorText;
        } catch {
          // אם התגובה אינה JSON, נשתמש בהודעת ברירת מחדל
        }
        throw new Error(errorText);
      }

      // קריאת הנתונים כ-blob
      const blob = await response.blob();

      // יצירת URL זמני לניגון
      const newAudioUrl = URL.createObjectURL(blob);
      setAudioUrl(newAudioUrl);
      setPlayState("playing");
    } catch (err) {
      const message = err instanceof Error ? err.message : "שגיאה לא ידועה";
      setErrorMessage(message);
      setPlayState("error");
      console.error("[TTS] שגיאה:", err);
    }
  }, [text, engine, geminiVoice, edgeVoice, audioUrl]);

  // ---- ספירת תווים ----
  const charCount = text.length;
  const isTextTooLong = charCount > 5000;
  const isTextEmpty = text.trim().length === 0;

  return (
    <div className="min-h-screen bg-slate-950 text-white" dir="rtl">
      {/* רקע דקורטיבי */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-blue-600/5 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-purple-600/5 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-blue-900/3 rounded-full blur-3xl" />
      </div>

      {/* תוכן ראשי */}
      <div className="relative max-w-3xl mx-auto px-4 py-8 sm:py-12">
        {/* כותרת ראשית */}
        <header className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 mb-4 shadow-lg shadow-blue-900/30">
            <span className="text-3xl">🎙️</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white mb-2">
            Hebrew TTS Studio
          </h1>
          <p className="text-slate-400 text-base">
            סטודיו לסינתזת דיבור עברי מבוסס בינה מלאכותית
          </p>
        </header>

        {/* תוכן */}
        <div className="space-y-6">
          {/* בחירת מנוע TTS */}
          <section className="card p-5">
            <h2 className="label text-base font-bold text-white mb-3">
              בחר מנוע סינתזה
            </h2>
            <div className="flex gap-3 flex-col sm:flex-row">
              <EngineCard
                engine="gemini"
                selected={engine === "gemini"}
                onSelect={() => setEngine("gemini")}
              />
              <EngineCard
                engine="edgetts"
                selected={engine === "edgetts"}
                onSelect={() => setEngine("edgetts")}
              />
            </div>
          </section>

          {/* בחירת קול */}
          <section className="card p-5">
            <h2 className="label text-base font-bold text-white mb-3">
              בחר קול{" "}
              <span className="text-slate-500 font-normal text-sm">
                ({engine === "gemini" ? "Gemini" : "Edge TTS"})
              </span>
            </h2>

            {engine === "gemini" ? (
              // קולות Gemini
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {GEMINI_VOICES.map((v) => (
                  <button
                    key={v.value}
                    onClick={() => setGeminiVoice(v.value)}
                    className={`p-3 rounded-xl border text-center transition-all duration-200 ${
                      geminiVoice === v.value
                        ? "border-blue-500 bg-blue-500/15 text-blue-300"
                        : "border-slate-700 bg-slate-800/40 text-slate-300 hover:border-slate-600 hover:text-white"
                    }`}
                  >
                    <p className="font-semibold text-sm">{v.label}</p>
                    <p className="text-xs text-slate-400 mt-0.5 leading-tight">{v.description}</p>
                  </button>
                ))}
              </div>
            ) : (
              // קולות Edge TTS
              <div className="grid grid-cols-2 gap-2">
                {EDGE_VOICES.map((v) => (
                  <button
                    key={v.value}
                    onClick={() => setEdgeVoice(v.value)}
                    className={`p-3 rounded-xl border text-right transition-all duration-200 ${
                      edgeVoice === v.value
                        ? "border-cyan-500 bg-cyan-500/15 text-cyan-300"
                        : "border-slate-700 bg-slate-800/40 text-slate-300 hover:border-slate-600 hover:text-white"
                    }`}
                  >
                    <p className="font-semibold text-sm">{v.label}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{v.description}</p>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* כפתורי תגיות מהירות - רק עבור Gemini */}
          {engine === "gemini" && (
            <section className="card p-5 fade-in-up">
              <h2 className="label text-base font-bold text-white mb-1">
                הוספת תגיות הבעה מהירה
              </h2>
              <p className="text-xs text-slate-500 mb-3">
                לחץ על תגית להוספה בעמדת הסמן בטקסט
              </p>
              <div className="flex flex-wrap gap-2">
                {QUICK_TAGS.map((t) => (
                  <button
                    key={t.tag}
                    onClick={() => insertTagAtCursor(t.tag)}
                    className="tag-button"
                    title={`הוסף ${t.tag}`}
                  >
                    <span className="mr-1">{t.icon}</span>
                    <span>{t.label}</span>
                    <span className="text-slate-500 mr-1"> · {t.tag}</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* אזור הטקסט */}
          <section className="card p-5">
            <div className="flex items-center justify-between mb-2">
              <h2 className="label text-base font-bold text-white mb-0">
                טקסט לסינתזה
              </h2>
              <span
                className={`text-xs ${
                  isTextTooLong ? "text-red-400" : "text-slate-500"
                }`}
              >
                {charCount.toLocaleString("he-IL")} / 5,000
              </span>
            </div>

            <textarea
              ref={textareaRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="הזן טקסט עברי לסינתזה..."
              rows={6}
              className={`input-field resize-none text-base leading-relaxed ${
                isTextTooLong ? "border-red-500 focus:border-red-400 focus:ring-red-500" : ""
              }`}
              dir="rtl"
              lang="he"
            />

            {isTextTooLong && (
              <p className="text-red-400 text-xs mt-1">
                הטקסט ארוך מדי. אנא קצר ל-5,000 תווים לכל היותר.
              </p>
            )}

            {/* כפתור ניקוי */}
            {text && (
              <button
                onClick={() => setText("")}
                className="mt-2 text-xs text-slate-500 hover:text-slate-300 transition-colors"
              >
                נקה טקסט
              </button>
            )}
          </section>

          {/* הודעת שגיאה */}
          {errorMessage && (
            <div className="card p-4 border-red-500/40 bg-red-900/10 fade-in-up">
              <div className="flex items-start gap-3">
                <svg
                  className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <div>
                  <p className="text-red-300 font-medium text-sm">שגיאה בסינתזת הדיבור</p>
                  <p className="text-red-400/80 text-xs mt-1">{errorMessage}</p>
                </div>
                <button
                  onClick={() => setErrorMessage(null)}
                  className="mr-auto text-slate-500 hover:text-slate-300 transition-colors"
                  aria-label="סגור"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
          )}

          {/* כפתור יצירת אודיו */}
          <button
            onClick={handleGenerate}
            disabled={playState === "loading" || isTextEmpty || isTextTooLong}
            className={`w-full py-4 rounded-2xl font-bold text-lg transition-all duration-300
              shadow-lg active:scale-[0.98]
              disabled:opacity-50 disabled:cursor-not-allowed disabled:scale-100
              ${
                engine === "gemini"
                  ? "bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 shadow-blue-900/30 hover:shadow-blue-800/40"
                  : "bg-gradient-to-r from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 shadow-cyan-900/30 hover:shadow-cyan-800/40"
              }
            `}
          >
            {playState === "loading" ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                מייצר אודיו...
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                </svg>
                {engine === "gemini" ? "סנתז עם Gemini" : "סנתז עם Edge TTS"}
              </span>
            )}
          </button>

          {/* נגן האודיו */}
          {(playState !== "idle" || audioUrl) && (
            <AudioPlayer
              audioUrl={audioUrl}
              playState={playState}
              engine={engine}
              onEnded={() => setPlayState("idle")}
              onError={() => {
                setPlayState("error");
                setErrorMessage("שגיאה בניגון האודיו - ייתכן שפורמט האודיו אינו נתמך");
              }}
            />
          )}

          {/* מידע על מגבלות */}
          <div className="card p-4 bg-slate-900/40">
            <h3 className="text-xs font-semibold text-slate-400 mb-2 flex items-center gap-1">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              מידע טכני
            </h3>
            <div className="grid grid-cols-2 gap-2 text-xs text-slate-500">
              <div>
                <span className="text-slate-400 font-medium">Gemini:</span> PCM 24kHz, 16-bit, Mono → WAV
              </div>
              <div>
                <span className="text-slate-400 font-medium">Edge TTS:</span> MP3, קולות עבריים Neural
              </div>
              <div>
                <span className="text-slate-400 font-medium">תגיות:</span> רק ב-Gemini
              </div>
              <div>
                <span className="text-slate-400 font-medium">גיבוי:</span> Edge TTS ללא עלות
              </div>
            </div>
          </div>
        </div>

        {/* כותרת תחתונה */}
        <footer className="mt-10 text-center text-xs text-slate-600">
          <p>Hebrew TTS Studio · מבוסס על Google Gemini ו-Microsoft Edge TTS</p>
        </footer>
      </div>
    </div>
  );
}
