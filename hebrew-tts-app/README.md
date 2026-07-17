# 🎙️ Hebrew TTS Studio

סטודיו מתקדם לסינתזת דיבור עברי המשלב את Google Gemini Flash TTS ו-Microsoft Edge TTS.

## ארכיטקטורה

```
/hebrew-tts-app
├── /backend          ← Node.js + Express API (פורט 5000)
│   ├── server.js     ← שרת REST עם endpoints ל-Gemini ו-Edge TTS
│   ├── package.json
│   └── .env          ← GEMINI_API_KEY כאן
└── /frontend         ← React + TypeScript + Tailwind CSS (פורט 3000)
    ├── index.html
    ├── package.json
    ├── tailwind.config.js
    ├── vite.config.ts
    └── /src
        ├── main.tsx
        ├── App.tsx   ← רכיב ראשי עם כל ה-UI
        └── index.css
```

## התקנה והפעלה

### דרישות מקדימות

- Node.js 18+
- Python 3.8+ (עבור edge-tts)
- מפתח API של Google Gemini

### התקנת edge-tts

```bash
pip install edge-tts
```

### הגדרת Backend

```bash
cd hebrew-tts-app/backend
npm install

# ערוך את קובץ .env והחלף את ה-GEMINI_API_KEY
nano .env
# GEMINI_API_KEY=your_actual_api_key_here

npm start
```

### הפעלת Frontend

```bash
cd hebrew-tts-app/frontend
npm install
npm run dev
```

פתח את הדפדפן על [http://localhost:3000](http://localhost:3000)

## API Endpoints

### `POST /api/tts/gemini`
סינתזת דיבור עם Google Gemini Flash TTS.

**Request body:**
```json
{
  "text": "שלום עולם! [laughs]",
  "voice": "Zephyr"
}
```

**Response:** `audio/wav` buffer (WAV עם RIFF header, 24kHz, 16-bit, Mono)

**קולות זמינים:** `Zephyr`, `Puck`, `Kore`, `Charon`

### `POST /api/tts/edgetts`
סינתזת דיבור עם Microsoft Edge TTS (חינמי).

**Request body:**
```json
{
  "text": "שלום עולם!",
  "voice": "he-IL-AvriNeural"
}
```

**Response:** `audio/mpeg` buffer (MP3)

**קולות זמינים:** `he-IL-AvriNeural`, `he-IL-HilaNeural`

### `GET /api/health`
בדיקת בריאות השרת.

## תכונות

- **Google Gemini TTS** - תמיכה בתגיות הבעה: `[laughs]`, `[whispers]`, `[sighs]`, `[excited]`, `[short pause]`
- **Microsoft Edge TTS** - קולות עבריים טבעיים ב-Neural quality, ללא עלות
- **RTL מלא** - ממשק משתמש עברי מקצועי עם תמיכה מלאה בכיוון ימין-לשמאל
- **הוספת תגיות מהירה** - כפתורים להוספת תגיות הבעה ישירות בעמדת הסמן
- **נגן אודיו מובנה** - נגן HTML5 עם אנימציית גל ומצב טעינה
- **טיפול בשגיאות** - הודעות שגיאה ברורות בעברית

## WAV Header Format

Gemini מחזיר PCM גולמי. השרת מוסיף RIFF header תקני:

| שדה | ערך |
|-----|-----|
| AudioFormat | 1 (PCM) |
| NumChannels | 1 (Mono) |
| SampleRate | 24,000 Hz |
| BitsPerSample | 16 |
| ByteRate | 48,000 |
