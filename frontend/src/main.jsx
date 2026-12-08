import React from "react";
import ReactDOM from "react-dom/client";

import {
  BrowserRouter,
  Routes,
  Route
} from "react-router-dom";

import App from "./App";

import AuctionAnalysis
  from "./pages/AuctionAnalysis";

import MarketExplorer
  from "./pages/MarketExplorer";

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
        path="/markets"
        element={
          <MarketExplorer />
        }
      />

      <Route
        path="/auction/:itemId"
        element={
          <AuctionAnalysis />
        }
      />

    </Routes>

  </BrowserRouter>

);