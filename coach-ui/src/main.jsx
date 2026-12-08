import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { sessions, initialDate, errors } from "virtual:session";
import App from "./App.jsx";

// ?date=YYYY-MM-DD picks a day in the dev server; a built page holds just one day.
const date = new URLSearchParams(location.search).get("date") || initialDate;

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App session={sessions[date]} error={errors[date]} date={date} dates={Object.keys(sessions)} />
  </StrictMode>,
);
