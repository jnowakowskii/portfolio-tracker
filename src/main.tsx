import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles/index.css";

document.addEventListener("keydown", (e) => {
  if (
    e.key === "F5" || 
    (e.ctrlKey && e.key.toLowerCase() === "r") || 
    (e.metaKey && e.key.toLowerCase() === "r")
  ) {
    e.preventDefault();
  }
});

document.addEventListener(
  "contextmenu",
  (e) => {
    e.preventDefault();
  },
  true,
);

document.addEventListener(
  "mousedown",
  (e) => {
    if (e.button === 2) {
      e.preventDefault();
    }
  },
  true,
);

document.addEventListener(
  "auxclick",
  (e) => {
    if (e.button === 2) {
      e.preventDefault();
    }
  },
  true,
);

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);