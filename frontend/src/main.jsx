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

import AuctionAnalysis
  from "./pages/AuctionAnalysis";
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

      <Route
        path="/auction/:itemId"
        element={
          <AuctionAnalysis />
        }
      />

    </Routes>

  </BrowserRouter>

);
