import { useEffect, useRef, useState } from "react";
import {
  NavLink,
  useNavigate,
  useLocation
} from "react-router-dom";

import azerothLogo from "../assets/AzerothAnalyticsIcon.png";
import axios from "axios";

// --------------------------------------------------
// Global Navigation Bar
//
// Purpose:
// Provides navigation and item search throughout
// Azeroth Analytics.
//
// Features:
// - Application branding
// - Home and Market Explorer navigation
// - Active page highlighting
// - Global item search
// - Search result suggestions
// - Item icons and names
// - Direct navigation to Auction Analysis
// - Loading and empty-result states
// - Clear search functionality
// - WoW-inspired styling
// --------------------------------------------------

function Navbar() {

  const navigate = useNavigate();
  const location = useLocation();
  // ----------------------------------------------
  // Search State
  // ----------------------------------------------

  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [searchError, setSearchError] = useState("");

  const searchContainerRef = useRef(null);
  const requestIdRef = useRef(0);

  // ----------------------------------------------
  // Navigation Link Styling
  // ----------------------------------------------

  const linkStyle = ({ isActive }) => ({

    color: isActive
      ? "#F5C76A"
      : "#C8CDD6",

    textDecoration: "none",

    fontWeight: isActive
      ? "700"
      : "500",

    padding: "0.65rem 1rem",

    borderRadius: "6px",

    background: isActive
      ? "rgba(245, 199, 106, 0.12)"
      : "transparent",

    border: isActive
      ? "1px solid rgba(245, 199, 106, 0.35)"
      : "1px solid transparent",

    transition: "all 0.2s ease"

  });

  // ----------------------------------------------
  // Search Items
  //
  // Purpose:
  // Retrieve matching items from the existing
  // Blizzard search endpoint.
  // ----------------------------------------------

  const searchItems = async (term) => {

    const trimmedTerm = term.trim();

    if (!trimmedTerm) {

      setSearchResults([]);
      setSearchError("");
      setIsSearching(false);
      return;

    }

    const requestId = ++requestIdRef.current;

    setIsSearching(true);
    setSearchError("");
    setShowResults(true);

    try {

      const response = await axios.get(
        `http://127.0.0.1:8000/blizzard/search/${encodeURIComponent(trimmedTerm)}`
      );

      // Ignore responses from older searches.
      if (requestId !== requestIdRef.current) {
        return;
      }

      setSearchResults(
        Array.isArray(response.data)
          ? response.data
          : []
      );

    } catch (error) {

      if (requestId !== requestIdRef.current) {
        return;
      }

      console.error(
        "Global item search failed:",
        error
      );

      setSearchResults([]);
      setSearchError("Unable to search items right now.");

    } finally {

      if (requestId === requestIdRef.current) {
        setIsSearching(false);
      }

    }

  };

  // ----------------------------------------------
  // Debounced Search
  //
  // Purpose:
  // Wait briefly after typing before requesting
  // results to avoid excessive API calls.
  // ----------------------------------------------

  useEffect(() => {

    if (!searchTerm.trim()) {

      requestIdRef.current += 1;

      setSearchResults([]);
      setSearchError("");
      setIsSearching(false);
      setShowResults(false);

      return;

    }

    const timeout = setTimeout(() => {

      searchItems(searchTerm);

    }, 350);

    return () => clearTimeout(timeout);

  }, [searchTerm]);

  // ----------------------------------------------
  // Close Search When Clicking Outside
  // ----------------------------------------------

  useEffect(() => {

    const handleOutsideClick = (event) => {

      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target)
      ) {

        setShowResults(false);

      }

    };

    document.addEventListener(
      "mousedown",
      handleOutsideClick
    );

    return () => {

      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );

    };

  }, []);

  // ----------------------------------------------
  // Clear Search
  // ----------------------------------------------

  const clearSearch = () => {

    requestIdRef.current += 1;

    setSearchTerm("");
    setSearchResults([]);
    setSearchError("");
    setShowResults(false);
    setIsSearching(false);

  };

  // ----------------------------------------------
  // Open Item Analysis
  //
  // Purpose:
  // Navigate directly to the selected item's
  // Auction Analysis page.
  // ----------------------------------------------

  const openItem = (itemId) => {

    clearSearch();

    navigate(
      `/auction/${itemId}`
    );

  };

  // ----------------------------------------------
  // Search Input Keyboard Handling
  //
  // Purpose:
  // Pressing Enter opens the full search results
  // page using the entered keyword.
  //
  // Selecting a suggestion still opens the
  // individual Auction Analysis page.
  // ----------------------------------------------

  const handleSearchKeyDown = (event) => {

    if (event.key === "Escape") {

      setShowResults(false);
      return;

    }

    if (event.key === "Enter") {

      const keyword = searchTerm.trim();

      if (!keyword) {
        return;
      }

      clearSearch();

      navigate(
        `/?search=${encodeURIComponent(keyword)}`
      );

    }

  };

  // ----------------------------------------------
  // Navigate to Item of the Day
  //
  // Purpose:
  // Scroll to the featured item on the Home page
  // from anywhere in the application.
  // ----------------------------------------------

  const openItemOfTheDay = async () => {

    try {

      const response = await axios.get(
        "http://127.0.0.1:8000/item-of-the-day"
      );

      const itemId = response.data?.item_id;

      if (itemId == null) {

        console.error(
          "Item of the Day is unavailable."
        );

        return;

      }

      clearSearch();

      navigate(
        `/auction/${itemId}`
      );

    } catch (error) {

      console.error(
        "Failed to load Item of the Day:",
        error
      );

    }

  };


  return (

    <nav
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: "1rem",
        padding: "1rem 2rem",
        background:
          "linear-gradient(90deg, #101722, #1B2635)",
        borderBottom: "2px solid #A77B35",
        boxShadow:
          "0 4px 20px rgba(0, 0, 0, 0.35)",
        position: "relative",
        zIndex: 100
      }}
    >

      {/* ----------------------------------------
    Application Branding
---------------------------------------- */}

      <NavLink
        to="/"
        style={{
          display: "flex",
          alignItems: "center",
          gap: "1rem",
          textDecoration: "none"
        }}
      >

        {/* Application Logo */}

        <img
          src={azerothLogo}
          alt="Azeroth Analytics Logo"
          style={{
            width: "72px",
            height: "72px",
            objectFit: "contain"
          }}
        />

        {/* Application Title */}

        <span
          style={{
            color: "#F5C76A",
            fontSize: "2rem",
            fontWeight: "800",
            letterSpacing: "0.5px",
            whiteSpace: "nowrap"
          }}
        >
          Azeroth Analytics
        </span>

      </NavLink>

      {/* ----------------------------------------
          Navigation Links
      ---------------------------------------- */}

      <div
        style={{
          display: "flex",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "0.5rem"
        }}
      >

        <NavLink
          to="/"
          end
          style={linkStyle}
        >
          Home
        </NavLink>

        <NavLink
          to="/markets"
          style={linkStyle}
        >
          Market Explorer
        </NavLink>

        <button
          type="button"
          onClick={openItemOfTheDay}
          style={{
            background: "transparent",
            border: "1px solid transparent",
            color: "#C8CDD6",
            fontWeight: "500",
            padding: "0.65rem 1rem",
            borderRadius: "6px",
            boxShadow: "none"
          }}
        >
          ⭐ Item of the Day
        </button>

      </div>

      {/* ----------------------------------------
          Global Item Search
      ---------------------------------------- */}

      <div
        ref={searchContainerRef}
        style={{
          position: "relative",
          flex: "1 1 280px",
          maxWidth: "420px",
          minWidth: "220px"
        }}
      >

        <div
          style={{
            display: "flex",
            alignItems: "center",
            background: "#0C121B",
            border: "1px solid #8B6936",
            borderRadius: "8px",
            overflow: "hidden"
          }}
        >

          <input
            type="search"
            placeholder="Search Azeroth items..."
            aria-label="Search Azeroth items"
            value={searchTerm}
            onChange={(event) => {
              setSearchTerm(event.target.value);
              setShowResults(true);
            }}
            onFocus={() => {
              if (searchTerm.trim()) {
                setShowResults(true);
              }
            }}
            onKeyDown={handleSearchKeyDown}
            style={{
              flex: 1,
              width: "100%",
              minWidth: 0,
              padding: "0.75rem",
              border: "none",
              outline: "none",
              background: "transparent",
              color: "#F4E7C8",
              fontSize: "0.95rem"
            }}
          />

          {searchTerm && (

            <button
              type="button"
              onClick={clearSearch}
              aria-label="Clear search"
              style={{
                background: "transparent",
                border: "none",
                color: "#D6B779",
                cursor: "pointer",
                padding: "0.65rem"
              }}
            >
              ✕
            </button>

          )}

        </div>

        {/* ------------------------------------
            Search Suggestions
        ------------------------------------ */}

        {showResults && searchTerm.trim() && (

          <div
            style={{
              position: "absolute",
              top: "calc(100% + 8px)",
              left: 0,
              right: 0,
              background: "#141D29",
              border: "1px solid #8B6936",
              borderRadius: "8px",
              boxShadow:
                "0 12px 30px rgba(0, 0, 0, 0.55)",
              maxHeight: "360px",
              overflowY: "auto",
              zIndex: 200
            }}
          >

            {/* Loading */}

            {isSearching && (

              <div
                style={{
                  padding: "1rem",
                  color: "#D6B779"
                }}
              >
                Searching items...
              </div>

            )}

            {/* Search Error */}

            {!isSearching && searchError && (

              <div
                style={{
                  padding: "1rem",
                  color: "#F28B82"
                }}
              >
                {searchError}
              </div>

            )}

            {/* Empty Results */}

            {!isSearching &&
              !searchError &&
              searchResults.length === 0 && (

                <div
                  style={{
                    padding: "1rem",
                    color: "#AEB8C7"
                  }}
                >
                  No matching items found.
                </div>

              )}

            {/* Matching Items */}

            {!isSearching &&
              !searchError &&
              searchResults.map((item) => (

                <button
                  key={item.id}
                  type="button"
                  onClick={() => openItem(item.id)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    width: "100%",
                    padding: "0.75rem",
                    background: "transparent",
                    border: "none",
                    borderBottom:
                      "1px solid rgba(255,255,255,0.07)",
                    color: "#F4E7C8",
                    textAlign: "left",
                    cursor: "pointer"
                  }}
                >

                  {item.icon && (

                    <img
                      src={item.icon}
                      alt=""
                      style={{
                        width: "36px",
                        height: "36px",
                        borderRadius: "4px"
                      }}
                    />

                  )}

                  <div>

                    <div
                      style={{
                        fontWeight: "600"
                      }}
                    >
                      {item.name}
                    </div>

                    <div
                      style={{
                        fontSize: "0.8rem",
                        color: "#AEB8C7"
                      }}
                    >
                      Item ID: {item.id}
                    </div>

                  </div>

                </button>

              ))}

          </div>

        )}

      </div>

    </nav>

  );

}

export default Navbar;