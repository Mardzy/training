import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import DataProvider from "./data/DataProvider";
import App from "./App";

const root = document.getElementById("root");
if (!root) throw new Error("index.html has no #root element");

createRoot(root).render(
  <StrictMode>
    <DataProvider>
      <App />
    </DataProvider>
  </StrictMode>,
);
