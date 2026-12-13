import { MotionProvider } from "./components/Motion";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";

if (window.top === window.self) {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <MotionProvider>
        <App />
      </MotionProvider>
    </StrictMode>,
  );
} else {
  document.body.replaceChildren();
}
