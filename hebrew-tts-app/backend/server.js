// ייבוא מודולים נדרשים
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const { GoogleGenAI } = require("@google/genai");
const { exec } = require("child_process");
const { promisify } = require("util");
const fs = require("fs");
const path = require("path");
const os = require("os");

// טעינת משתני סביבה מקובץ .env
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const execAsync = promisify(exec);

// הגדרת middleware
app.use(cors());
app.use(express.json({ limit: "10mb" }));

// ---- פונקציית עזר: יצירת WAV RIFF header ----
// Gemini מחזיר PCM גולמי 24kHz, 16-bit, Mono
// אנחנו צריכים להוסיף header תקין כדי שהדפדפן יכיר את הפורמט
function createWavBuffer(pcmBuffer) {
  // גודל הנתונים הגולמיים
  const dataSize = pcmBuffer.length;

  // 44 bytes עבור WAV header
  const header = Buffer.alloc(44);

  // RIFF chunk descriptor
  header.write("RIFF", 0, "ascii");
  header.writeUInt32LE(36 + dataSize, 4); // גודל הקובץ פחות 8 bytes
  header.write("WAVE", 8, "ascii");

  // fmt sub-chunk
  header.write("fmt ", 12, "ascii");
  header.writeUInt32LE(16, 16); // גודל ה-sub-chunk (16 ל-PCM)
  header.writeUInt16LE(1, 20); // AudioFormat: 1 = PCM
  header.writeUInt16LE(1, 22); // NumChannels: 1 = Mono
  header.writeUInt32LE(24000, 24); // SampleRate: 24000 Hz
  header.writeUInt32LE(48000, 28); // ByteRate: SampleRate * NumChannels * BitsPerSample/8
  header.writeUInt16LE(2, 32); // BlockAlign: NumChannels * BitsPerSample/8
  header.writeUInt16LE(16, 34); // BitsPerSample: 16

  // data sub-chunk
  header.write("data", 36, "ascii");
  header.writeUInt32LE(dataSize, 40); // גודל נתוני ה-PCM

  // שרשור ה-header עם נתוני ה-PCM
  return Buffer.concat([header, pcmBuffer]);
}

// ---- Endpoint: Google Gemini TTS ----
app.post("/api/tts/gemini", async (req, res) => {
  const { text, voice } = req.body;

  // בדיקת קלטים
  if (!text || typeof text !== "string" || text.trim() === "") {
    return res.status(400).json({ error: "טקסט חסר או לא תקין" });
  }

  // בדיקת מפתח API
  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === "your_gemini_api_key_here") {
    return res.status(500).json({
      error: "מפתח GEMINI_API_KEY לא מוגדר בקובץ .env - יש להגדיר מפתח תקין",
    });
  }

  // שם קול ברירת מחדל
  const voiceName = voice || "Zephyr";
  const validVoices = ["Zephyr", "Puck", "Kore", "Charon", "Fenrir", "Leda", "Orus", "Aoede"];

  if (!validVoices.includes(voiceName)) {
    return res.status(400).json({ error: `קול לא תקין: ${voiceName}. קולות זמינים: ${validVoices.join(", ")}` });
  }

  try {
    // אתחול לקוח Google GenAI
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    console.log(`[Gemini TTS] מייצר אודיו עבור: "${text.substring(0, 50)}..." עם קול: ${voiceName}`);

    // קריאה ל-Gemini TTS API
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [text],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: voiceName,
            },
          },
        },
      },
    });

    // חילוץ נתוני ה-PCM מהתגובה
    const candidate = response.candidates?.[0];
    const part = candidate?.content?.parts?.[0];
    const inlineData = part?.inlineData;

    if (!inlineData || !inlineData.data) {
      console.error("[Gemini TTS] מבנה תגובה לא צפוי:", JSON.stringify(response, null, 2));
      return res.status(500).json({ error: "לא התקבלו נתוני אודיו מ-Gemini" });
    }

    // המרת base64 ל-Buffer
    const pcmBuffer = Buffer.from(inlineData.data, "base64");

    // הוספת WAV header
    const wavBuffer = createWavBuffer(pcmBuffer);

    console.log(`[Gemini TTS] הצלחה! גודל WAV: ${wavBuffer.length} bytes`);

    // שליחת הקובץ ללקוח
    res.set({
      "Content-Type": "audio/wav",
      "Content-Length": wavBuffer.length,
      "Cache-Control": "no-cache",
    });

    res.send(wavBuffer);
  } catch (error) {
    console.error("[Gemini TTS] שגיאה:", error);

    // טיפול בשגיאות ספציפיות
    if (error.status === 401 || error.message?.includes("API key")) {
      return res.status(401).json({ error: "מפתח API לא תקין - אנא בדוק את ה-GEMINI_API_KEY" });
    }
    if (error.status === 429) {
      return res.status(429).json({ error: "חריגה ממגבלת הבקשות - אנא נסה שוב מאוחר יותר" });
    }

    res.status(500).json({ error: `שגיאה בשרת Gemini: ${error.message}` });
  }
});

// ---- Endpoint: Microsoft Edge TTS (גיבוי חינמי) ----
app.post("/api/tts/edgetts", async (req, res) => {
  const { text, voice } = req.body;

  // בדיקת קלטים
  if (!text || typeof text !== "string" || text.trim() === "") {
    return res.status(400).json({ error: "טקסט חסר או לא תקין" });
  }

  // קולות זמינים עבור עברית ב-Edge TTS
  const validEdgeVoices = ["he-IL-AvriNeural", "he-IL-HilaNeural"];
  const selectedVoice = voice || "he-IL-AvriNeural";

  if (!validEdgeVoices.includes(selectedVoice)) {
    return res.status(400).json({
      error: `קול לא תקין: ${selectedVoice}. קולות זמינים: ${validEdgeVoices.join(", ")}`,
    });
  }

  // יצירת קובץ זמני ייחודי למניעת התנגשויות
  const tempDir = os.tmpdir();
  const tempFile = path.join(tempDir, `tts_${Date.now()}_${Math.random().toString(36).substr(2, 9)}.mp3`);

  try {
    // ניקוי הטקסט ממשתנים בעייתיים לצורך shell command
    const escapedText = text.replace(/"/g, '\\"').replace(/\$/g, "\\$").replace(/`/g, "\\`");

    const command = `edge-tts --voice "${selectedVoice}" --text "${escapedText}" --write-media "${tempFile}"`;

    console.log(`[Edge TTS] מייצר אודיו עם קול: ${selectedVoice}`);

    // הרצת edge-tts
    await execAsync(command, { timeout: 30000 });

    // בדיקה שהקובץ נוצר
    if (!fs.existsSync(tempFile)) {
      return res.status(500).json({ error: "edge-tts לא יצר קובץ אודיו" });
    }

    // קריאת הקובץ לזיכרון
    const audioBuffer = fs.readFileSync(tempFile);

    // מחיקת הקובץ הזמני
    fs.unlinkSync(tempFile);

    console.log(`[Edge TTS] הצלחה! גודל MP3: ${audioBuffer.length} bytes`);

    // שליחת הקובץ ללקוח
    res.set({
      "Content-Type": "audio/mpeg",
      "Content-Length": audioBuffer.length,
      "Cache-Control": "no-cache",
    });

    res.send(audioBuffer);
  } catch (error) {
    // ניקוי הקובץ הזמני במקרה של שגיאה
    if (fs.existsSync(tempFile)) {
      try {
        fs.unlinkSync(tempFile);
      } catch (cleanupError) {
        console.error("[Edge TTS] שגיאה במחיקת קובץ זמני:", cleanupError);
      }
    }

    console.error("[Edge TTS] שגיאה:", error);

    // בדיקה אם edge-tts מותקן
    if (error.message?.includes("command not found") || error.message?.includes("not found")) {
      return res.status(500).json({
        error: "edge-tts אינו מותקן. יש להתקין: pip install edge-tts",
      });
    }

    res.status(500).json({ error: `שגיאה ב-Edge TTS: ${error.message}` });
  }
});

// ---- Endpoint בדיקת בריאות השרת ----
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "שרת TTS פועל תקין",
    geminiConfigured: !!(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "your_gemini_api_key_here"),
    timestamp: new Date().toISOString(),
  });
});

// הפעלת השרת
app.listen(PORT, () => {
  console.log(`🎙️  שרת Hebrew TTS פועל על פורט ${PORT}`);
  console.log(`   בריאות: http://localhost:${PORT}/api/health`);
  console.log(`   Gemini TTS: http://localhost:${PORT}/api/tts/gemini`);
  console.log(`   Edge TTS:   http://localhost:${PORT}/api/tts/edgetts`);
  const geminiKey = process.env.GEMINI_API_KEY;
  if (!geminiKey || geminiKey === "your_gemini_api_key_here") {
    console.warn("⚠️  אזהרה: GEMINI_API_KEY לא מוגדר ב-.env");
  }
});
