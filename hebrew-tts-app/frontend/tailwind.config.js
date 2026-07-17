/** @type {import('tailwindcss').Config} */
// הגדרת Tailwind CSS עבור פרויקט Hebrew TTS
export default {
  // סריקת כל קבצי ה-TypeScript וה-JSX לזיהוי classes
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      // צבעי מותג מותאמים אישית
      colors: {
        primary: {
          50: "#f0f9ff",
          100: "#e0f2fe",
          200: "#bae6fd",
          300: "#7dd3fc",
          400: "#38bdf8",
          500: "#0ea5e9",
          600: "#0284c7",
          700: "#0369a1",
          800: "#075985",
          900: "#0c4a6e",
        },
        gemini: {
          light: "#4285f4",
          DEFAULT: "#1a73e8",
          dark: "#1557b0",
        },
        edge: {
          light: "#00bcf2",
          DEFAULT: "#0078d4",
          dark: "#005a9e",
        },
      },
      // הגדרת גופן עברי
      fontFamily: {
        hebrew: ["'Heebo'", "'Rubik'", "system-ui", "sans-serif"],
      },
      // אנימציות מותאמות
      keyframes: {
        wave: {
          "0%, 100%": { transform: "scaleY(1)" },
          "50%": { transform: "scaleY(2)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        fadeIn: {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        wave: "wave 1s ease-in-out infinite",
        "wave-delay-1": "wave 1s ease-in-out 0.1s infinite",
        "wave-delay-2": "wave 1s ease-in-out 0.2s infinite",
        "wave-delay-3": "wave 1s ease-in-out 0.3s infinite",
        "wave-delay-4": "wave 1s ease-in-out 0.4s infinite",
        shimmer: "shimmer 2s infinite",
        "fade-in": "fadeIn 0.3s ease-out",
      },
    },
  },
  plugins: [],
};
