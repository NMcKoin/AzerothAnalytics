import React from "react";
import ReactDOM from "react-dom/client";

import {
  BrowserRouter,
  Routes,
  Route
} from "react-router-dom";

import App from "./App";

import CommodityAnalysis
  from "./pages/CommodityAnalysis";

ReactDOM.createRoot(
  document.getElementById("root")
).render(

  <BrowserRouter>

    <Routes>

      <Route
        path="/"
        element={<App />}
      />

      <Route
        path="/commodity/:itemId"
        element={
          <CommodityAnalysis />
        }
      />

    </Routes>

  </BrowserRouter>

);
