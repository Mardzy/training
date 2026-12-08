import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { sessions, initialDate, errors } from "virtual:session";
import App from "./App";

// ?date=YYYY-MM-DD picks a day in the dev server; a built page holds just one day.
const date = new URLSearchParams(location.search).get("date") || initialDate;

const root = document.getElementById("root");
if (!root) throw new Error("index.html has no #root element");

createRoot(root).render(
  <StrictMode>
    <App
      session={date ? sessions[date] : undefined}
      error={date ? errors[date] : undefined}
      date={date}
      dates={Object.keys(sessions)}
    />
  </StrictMode>,
);
