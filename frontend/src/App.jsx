import { useState, useEffect } from "react";
import axios from "axios";

import {
  useNavigate,
  useSearchParams
} from "react-router-dom";

import { formatCurrency } from "./utility";
import welcomeBattle from "./assets/welcome-battle.png"

// --------------------------------------------------
// Azeroth Analytics Home Page
// --------------------------------------------------

function App() {

  const navigate = useNavigate();

  // ----------------------------------------------
  // Global Search Keyword
  // ----------------------------------------------

  const [searchParams] = useSearchParams();

  const globalSearchTerm = (
    searchParams.get("search") || ""
  );

  // ----------------------------------------------
  // Page State
  // ----------------------------------------------

  const [blizzardResults, setBlizzardResults] = useState([]);

  const [itemOfTheDay, setItemOfTheDay] = useState(null);

  const [isSearching, setIsSearching] = useState(false);

  const [searchError, setSearchError] = useState("");

  // ----------------------------------------------
  // Item Quality Colors
  //
  // Purpose:
  // Apply familiar Warcraft rarity colors
  // to item names, icons, and quality badges.
  // ----------------------------------------------

  const qualityColors = {
    POOR: "#9D9D9D",
    COMMON: "#FFFFFF",
    UNCOMMON: "#1EFF00",
    RARE: "#0070DD",
    EPIC: "#A335EE",
    LEGENDARY: "#FF8000",
    ARTIFACT: "#E6CC80",
    HEIRLOOM: "#00CCFF"
  };

  // ----------------------------------------------
  // Get Item Quality Color
  // ----------------------------------------------

  const getQualityColor = (quality) => {

    if (!quality) {
      return "#FFFFFF";
    }

    return (
      qualityColors[quality.toUpperCase()]
      || "#FFFFFF"
    );

  };

  // ----------------------------------------------
  // Load Item of the Day
  // ----------------------------------------------

  useEffect(() => {

    const loadItemOfTheDay = async () => {

      try {

        const response = await axios.get(
          "http://127.0.0.1:8000/item-of-the-day"
        );

        setItemOfTheDay(response.data);

      } catch (error) {

        console.error(
          "Failed to load Item of the Day:",
          error
        );

      }

    };

    loadItemOfTheDay();

  }, []);

  // ----------------------------------------------
  // Load Blizzard Search Results
  //
  // Purpose:
  // Retrieve matching items whenever the
  // global search keyword changes.
  // ----------------------------------------------

  useEffect(() => {

    const keyword = globalSearchTerm.trim();

    if (!keyword) {

      setBlizzardResults([]);
      setSearchError("");
      setIsSearching(false);

      return;

    }

    let cancelled = false;

    const loadSearchResults = async () => {

      setIsSearching(true);
      setSearchError("");
      setBlizzardResults([]);

      try {

        const response = await axios.get(
          `http://127.0.0.1:8000/blizzard/search/${encodeURIComponent(keyword)}`
        );

        if (!cancelled) {

          setBlizzardResults(
            Array.isArray(response.data)
              ? response.data
              : []
          );

        }

      } catch (error) {

        if (!cancelled) {

          console.error(
            "Blizzard search failed:",
            error
          );

          setSearchError(
            "Unable to retrieve search results."
          );

        }

      } finally {

        if (!cancelled) {
          setIsSearching(false);
        }

      }

    };

    loadSearchResults();

    return () => {
      cancelled = true;
    };

  }, [globalSearchTerm]);

  return (

    <div
      style={{
        padding: "2rem",
        width: "100%"
      }}
    >

      {/* ----------------------------------------
          Page Heading
      ---------------------------------------- */}
      <section
        style={{
          position: "relative",
          overflow: "hidden",
          padding: "3rem 2.5rem",
          marginBottom: "2rem",
          inHeight: "400px",

          display: "flex",
          flexDirection: "column", justifyContent: "center",

          borderRadius: "14px",
          border: "1px solid #A77B35",

          backgroundImage: `
  linear-gradient(
    90deg,
    rgba(11, 17, 26, 0.98) 0%,
    rgba(11, 17, 26, 0.90) 30%,
    rgba(11, 17, 26, 0.55) 55%,
    rgba(11, 17, 26, 0.10) 100%
  ),
  url("${welcomeBattle}")
`,

          backgroundSize: "100% 100%, 70% auto",
          backgroundPosition: "center, calc(100% - 40px) 25%",
          backgroundRepeat: "no-repeat",
          backgroundColor: "#0B111A",

          boxShadow:
            "0 8px 30px rgba(0, 0, 0, 0.4)"
        }}
      >

        {/* ----------------------------------------
      Banner Subtitle
  ---------------------------------------- */}

        <div
          style={{
            color: "#D6A94F",
            fontSize: "3rem",
            fontWeight: "700",
            letterSpacing: "2px",
            textTransform: "uppercase",
            marginBottom: "0.75rem"
          }}
        >
          WoW Forever Market Intelligence
        </div>

        {/* ----------------------------------------
      Welcome Heading
  ---------------------------------------- */}

        <h1
          style={{
            fontSize: "2.5rem",
            margin: "0 0 1rem",
            color: "#F5C76A"
          }}
        >
          Welcome to Azeroth, Adventurer!
        </h1>

        {/* ----------------------------------------
      Welcome Description
  ---------------------------------------- */}

        <p
          style={{
            fontSize: "1.15rem",
            lineHeight: "1.7",
            color: "#C8CDD6",
            maxWidth: "850px",
            margin: 0
          }}
        >
          Your gateway to the WoW Forever economy.
          Explore auction house markets, track item prices,
          and uncover trading opportunities with
          data-driven insights.
        </p>

      </section>

      {/* ----------------------------------------
    Item of the Day
---------------------------------------- */}

      {itemOfTheDay && (

        <section
          id="item-of-the-day"
          style={{
            border: "2px solid #A77B35",
            borderRadius: "12px",
            padding: "1.5rem",
            marginTop: "2rem",
            marginBottom: "2rem",
            background:
              "linear-gradient(135deg, #141D29, #1B2635)",
            boxShadow:
              "0 8px 25px rgba(0, 0, 0, 0.3)",
            scrollMarginTop: "2rem"
          }}
        >

          <h2
            style={{
              marginBottom: "1.5rem",
              fontSize: "1.8rem"
            }}
          >
            ⭐ Item of the Day
          </h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "110px minmax(220px, 2fr) minmax(180px, 1fr) minmax(150px, 1fr) minmax(120px, 0.7fr) 200px",
              alignItems: "center",
              gap: "1.5rem"
            }}
          >

            {/* 1. Item Icon */}

            <div>

              {itemOfTheDay.icon && (

                <img
                  src={itemOfTheDay.icon}
                  alt={itemOfTheDay.name}
                  style={{
                    width: "96px",
                    height: "96px",
                    borderRadius: "10px",
                    border: "3px solid #F5C76A",
                    boxShadow:
                      "0 0 12px rgba(245, 199, 106, 0.2)"
                  }}
                />

              )}

            </div>

            {/* 2. Item Name */}

            <div>

              <div
                style={{
                  fontSize: "1.875rem",
                  fontWeight: "700",
                  color: "#F5C76A",
                  marginBottom: "0.5rem"
                }}
              >
                {itemOfTheDay.name}
              </div>

              <div
                style={{
                  fontSize: "1.125rem",
                  color: "#7F8A9B"
                }}
              >
                Item ID: {itemOfTheDay.item_id}
              </div>

            </div>

            {/* 3. Current Price */}

            <div>

              <div
                style={{
                  fontSize: "1.2rem",
                  color: "#AEB8C7",
                  marginBottom: "0.4rem"
                }}
              >
                Current Price
              </div>

              <div
                style={{
                  fontSize: "1.65rem",
                  fontWeight: "700",
                  color: "#F5C76A"
                }}
              >
                {itemOfTheDay.average_buyout != null
                  ? formatCurrency(itemOfTheDay.average_buyout)
                  : "No market data"}
              </div>

            </div>

            {/* 4. Listing Count */}

            <div>

              <div
                style={{
                  fontSize: "1.2rem",
                  color: "#AEB8C7",
                  marginBottom: "0.4rem"
                }}
              >
                Listings
              </div>

              <div
                style={{
                  fontSize: "1.65rem",
                  fontWeight: "600",
                  color: "#E5E7EB"
                }}
              >
                {itemOfTheDay.listing_count ?? "Unknown"}
              </div>

            </div>

            {/* 5. Featured Item */}

            <div>

              <div
                style={{
                  fontSize: "1.2rem",
                  color: "#AEB8C7",
                  marginBottom: "0.4rem"
                }}
              >
                Featured
              </div>

              <div
                style={{
                  fontSize: "1.3rem",
                  fontWeight: "700",
                  color: "#F5C76A"
                }}
              >
                Daily Pick
              </div>

            </div>

            {/* 6. View Market Data */}

            <button
              onClick={() =>
                navigate(
                  `/auction/${itemOfTheDay.item_id}`
                )
              }
              style={{
                width: "100%",
                padding: "1.1rem 1.25rem",
                fontSize: "1.1rem",
                fontWeight: "700",
                minHeight: "58px"
              }}
            >
              View Market Data
            </button>

          </div>

        </section>

      )}

      {/* ----------------------------------------
          Global Search Results
      ---------------------------------------- */}

      {globalSearchTerm.trim() && (

        <div
          style={{
            marginTop: "2rem"
          }}
        >

          <h2
            style={{
              marginBottom: "1.5rem"
            }}
          >
            Search Results for "{globalSearchTerm}"
          </h2>

          {/* Loading State */}

          {isSearching && (

            <p>
              Searching Blizzard items...
            </p>

          )}

          {/* Error State */}

          {!isSearching && searchError && (

            <p
              style={{
                color: "#F28B82"
              }}
            >
              {searchError}
            </p>

          )}

          {/* Empty State */}

          {!isSearching &&
            !searchError &&
            blizzardResults.length === 0 && (

              <p>
                No matching items found.
              </p>

            )}

          {/* ------------------------------------
              Search Result Cards
          ------------------------------------ */}

          {!isSearching &&
            !searchError &&
            blizzardResults.map((item) => {

              const qualityColor = getQualityColor(
                item.quality
              );

              return (

                <div
                  key={item.id}
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "110px minmax(220px, 2fr) minmax(180px, 1fr) minmax(150px, 1fr) minmax(120px, 0.7fr) 170px",
                    alignItems: "center",
                    gap: "1.5rem",
                    padding: "1.25rem",
                    marginBottom: "1rem",
                    background:
                      "linear-gradient(135deg, #141D29, #1B2635)",
                    border: "1px solid #344052",
                    borderRadius: "12px",
                    boxShadow:
                      "0 5px 18px rgba(0,0,0,0.25)"
                  }}
                >

                  {/* 1. Item Icon */}

                  <div>

                    {item.icon && (

                      <img
                        src={item.icon}
                        alt={item.name}
                        style={{
                          width: "96px",
                          height: "96px",
                          borderRadius: "10px",
                          border: `3px solid ${qualityColor}`,
                          boxShadow:
                            `0 0 12px ${qualityColor}33`
                        }}
                      />

                    )}

                  </div>

                  {/* 2. Item Name */}

                  <div>

                    <div
                      style={{
                        fontSize: "1.875rem",
                        fontWeight: "700",
                        color: qualityColor,
                        marginBottom: "0.5rem"
                      }}
                    >
                      {item.name}
                    </div>

                    <div
                      style={{
                        fontSize: "0.75rem",
                        color: "#7F8A9B"
                      }}
                    >
                      Item ID: {item.id}
                    </div>

                  </div>

                  {/* 3. Current Price */}

                  <div>

                    <div
                      style={{
                        fontSize: "1.2rem",
                        color: "#AEB8C7",
                        marginBottom: "0.4rem"
                      }}
                    >
                      Current Price
                    </div>

                    <div
                      style={{
                        fontSize: "1.65rem",
                        fontWeight: "700",
                        color: "#F5C76A"
                      }}
                    >
                      {item.current_price !== null &&
                        item.current_price !== undefined
                        ? formatCurrency(item.current_price)
                        : "No market data"}
                    </div>

                  </div>

                  {/* 4. Item Quality */}

                  <div>

                    <div
                      style={{
                        fontSize: "1.2rem",
                        color: "#AEB8C7",
                        marginBottom: "0.4rem"
                      }}
                    >
                      Quality
                    </div>

                    <span
                      style={{
                        display: "inline-block",
                        padding: "0.35rem 0.65rem",
                        borderRadius: "6px",
                        background: `${qualityColor}18`,
                        border: `1px solid ${qualityColor}66`,
                        color: qualityColor,
                        fontWeight: "700",
                        fontSize: "1.275rem"
                      }}
                    >
                      {item.quality || "Unknown"}
                    </span>

                  </div>

                  {/* 5. Item Level */}

                  <div>

                    <div
                      style={{
                        fontSize: "1.2rem",
                        color: "#AEB8C7",
                        marginBottom: "0.4rem"
                      }}
                    >
                      Level
                    </div>

                    <div
                      style={{
                        fontSize: "1.65rem",
                        fontWeight: "600",
                        color: "#E5E7EB"
                      }}
                    >
                      {item.level ?? "Unknown"}
                    </div>

                  </div>

                  {/* 6. View Market Data */}

                  <button
                    onClick={() =>
                      navigate(
                        `/auction/${item.id}`
                      )
                    }
                    style={{
                      width: "100%",
                      padding: "1.1rem 1.25rem",
                      fontSize: "1.1rem",
                      fontWeight: "700",
                      minHeight: "58px"
                    }}
                  >
                    View Market Data
                  </button>

                </div>

              );

            })}

        </div>

      )}

    </div>

  );

}

export default App;