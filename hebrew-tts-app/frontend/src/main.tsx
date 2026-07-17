// נקודת כניסה ראשית של היישום
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

// רינדור רכיב ה-App לתוך אלמנט ה-root
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
