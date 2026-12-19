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

import Navbar
  from "./components/Navbar";

// --------------------------------------------------
// Application Routing
//
// Purpose:
// Provides shared navigation across all
// Azeroth Analytics pages.
// --------------------------------------------------

ReactDOM.createRoot(
  document.getElementById("root")
).render(

  <BrowserRouter>

    {/* Global Navigation */}

    <Navbar />

    {/* Application Pages */}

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