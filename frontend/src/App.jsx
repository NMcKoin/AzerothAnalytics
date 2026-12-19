import { useState, useEffect } from "react";
import axios from "axios";

import {
  useNavigate,
  useSearchParams
} from "react-router-dom";

import { formatCurrency } from "./utility";

// --------------------------------------------------
// Azeroth Analytics Home Page
//
// Purpose:
// Displays the Item of the Day and Blizzard
// search results from the global navigation.
//
// Features:
// - Item of the Day
// - Global keyword search results
// - Item icons and information
// - Market Analysis navigation
// - Search loading and empty states
// --------------------------------------------------

function App() {

  const navigate = useNavigate();

  // ----------------------------------------------
  // Global Search Keyword
  //
  // Purpose:
  // Reads the keyword submitted through
  // the navigation bar.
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
  // Load Item of the Day
  //
  // Purpose:
  // Retrieves the featured item from the
  // backend when the Home page loads.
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
  // Automatically retrieves matching items
  // whenever the global keyword changes.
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

      <h1>
        Azeroth Analytics
      </h1>

      {/* ----------------------------------------
          Item of the Day
      ---------------------------------------- */}

      {itemOfTheDay && (

        <div
          style={{
            border: "2px solid gold",
            borderRadius: "12px",
            padding: "1rem",
            marginTop: "2rem",
            marginBottom: "2rem",
            background: "#1f1f1f"
          }}
        >

          <h2>
            ⭐ Item of the Day
          </h2>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "1rem"
            }}
          >

            {itemOfTheDay.icon && (

              <img
                src={itemOfTheDay.icon}
                alt={itemOfTheDay.name}
                style={{
                  width: "50px",
                  height: "50px"
                }}
              />

            )}

            <div>

              <strong>
                {itemOfTheDay.name}
              </strong>

              <div>
                Average Price:{" "}
                {formatCurrency(
                  itemOfTheDay.average_buyout
                )}
              </div>

              <div>
                Listings:{" "}
                {itemOfTheDay.listing_count}
              </div>

            </div>

          </div>

          <button
            style={{
              marginTop: "1rem"
            }}
            onClick={() =>
              navigate(
                `/auction/${itemOfTheDay.item_id}`
              )
            }
          >
            View Analysis
          </button>

        </div>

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

          <h2>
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

          {/* Search Results */}

          {!isSearching &&
            !searchError &&
            blizzardResults.map((item) => (

              <div
                key={item.id}
                style={{
                  border: "1px solid gray",
                  padding: "1rem",
                  marginBottom: "1rem",
                  borderRadius: "8px"
                }}
              >

                {item.icon && (

                  <img
                    src={item.icon}
                    alt={item.name}
                    style={{
                      width: "40px",
                      height: "40px",
                      marginBottom: "0.5rem"
                    }}
                  />

                )}

                <h3>
                  {item.name}
                </h3>

                <p>
                  ID: {item.id}
                </p>

                <p>
                  Level: {item.level}
                </p>

                <p>
                  Quality: {item.quality}
                </p>

                <button
                  onClick={() =>
                    navigate(
                      `/auction/${item.id}`
                    )
                  }
                >
                  View Market Data
                </button>

              </div>

            ))}

        </div>

      )}

    </div>

  );

}

export default App;