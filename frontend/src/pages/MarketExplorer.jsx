import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

import { formatCurrency } from "../utility";

// --------------------------------------------------
// Market Explorer Page
//
// Purpose:
// Displays tracked markets collected from
// Forever auction data.
//
// Features:
// - Market Pagination
// - Large Item Icons
// - Lowest Buyout Prices
// - Listing Volume
// - Market Analysis Navigation
// - Item Class Filtering
// - Item Subclass Filtering
// - Dynamic Classification Dropdowns
// - Market Sorting
// - Responsive Market Cards
// --------------------------------------------------

function MarketExplorer() {

  const navigate = useNavigate();

  // --------------------------------------------------
  // Market State
  // --------------------------------------------------

  const [items, setItems] = useState([]);

  const [page, setPage] = useState(1);

  const PAGE_SIZE = 25;

  const [sortBy, setSortBy] = useState("name");

  const [minimumListings, setMinimumListings] = useState(0);

  const [isLoading, setIsLoading] = useState(true);

  const [loadError, setLoadError] = useState("");

  // --------------------------------------------------
  // Classification Filter State
  // --------------------------------------------------

  const [classifications, setClassifications] = useState([]);

  const [selectedClass, setSelectedClass] = useState("");

  const [selectedSubclass, setSelectedSubclass] = useState("");

  // --------------------------------------------------
  // Load Classification Options
  //
  // Purpose:
  // Retrieves available classes and subclasses
  // from cached backend metadata.
  // --------------------------------------------------

  useEffect(() => {

    const loadClassifications = async () => {

      try {

        const response = await axios.get(
          "http://127.0.0.1:8000/market-classifications"
        );

        setClassifications(
          Array.isArray(response.data)
            ? response.data
            : []
        );

      } catch (error) {

        console.error(
          "Failed to load market classifications:",
          error
        );

      }

    };

    loadClassifications();

  }, []);

  // --------------------------------------------------
  // Load Market Data
  //
  // Purpose:
  // Retrieves paginated market records from
  // the backend using the selected filters.
  // --------------------------------------------------

  useEffect(() => {

    let cancelled = false;

    const loadMarkets = async () => {

      setIsLoading(true);
      setLoadError("");

      try {

        const params = {
          skip: (page - 1) * PAGE_SIZE,
          limit: PAGE_SIZE,
          minimum_listings: minimumListings
        };

        // ----------------------------------------------
        // Apply Class Filter
        // ----------------------------------------------

        if (selectedClass !== "") {

          params.item_class_id = Number(selectedClass);

        }

        // ----------------------------------------------
        // Apply Subclass Filter
        // ----------------------------------------------

        if (selectedSubclass !== "") {

          params.item_subclass_id = Number(selectedSubclass);

        }

        const response = await axios.get(
          "http://127.0.0.1:8000/market-explorer",
          { params }
        );

        if (!cancelled) {

          setItems(
            Array.isArray(response.data)
              ? response.data
              : []
          );

        }

      } catch (error) {

        if (!cancelled) {

          console.error(
            "Failed to load markets:",
            error
          );

          setLoadError(
            "Unable to retrieve market data."
          );

          setItems([]);

        }

      } finally {

        if (!cancelled) {
          setIsLoading(false);
        }

      }

    };

    loadMarkets();

    return () => {
      cancelled = true;
    };

  }, [
    page,
    minimumListings,
    selectedClass,
    selectedSubclass
  ]);

  // --------------------------------------------------
  // Available Subclasses
  //
  // Purpose:
  // Updates subclass options based on
  // the selected item class.
  // --------------------------------------------------

  const availableSubclasses = (
    selectedClass === ""
      ? []
      : classifications.find(
        (itemClass) =>
          itemClass.id === Number(selectedClass)
      )?.subclasses || []
  );

  // --------------------------------------------------
  // Format Weapon Subclass Labels
  //
  // Purpose:
  // Display clearer names for two-handed weapons
  // without changing stored classification data.
  // --------------------------------------------------

  const formatSubclassName = (subclass) => {

    if (selectedClass === "2") {

      const weaponLabels = {
        1: "2h Axe",
        5: "2h Mace",
        8: "2h Sword"
      };

      return weaponLabels[subclass.id] || subclass.name;

    }

    return subclass.name;

  };

  // --------------------------------------------------
  // Handle Class Selection
  // --------------------------------------------------

  const handleClassChange = (event) => {

    setSelectedClass(event.target.value);

    setSelectedSubclass("");

    setPage(1);

  };

  // --------------------------------------------------
  // Handle Subclass Selection
  // --------------------------------------------------

  const handleSubclassChange = (event) => {

    setSelectedSubclass(event.target.value);

    setPage(1);

  };

  // --------------------------------------------------
  // Handle Minimum Listings
  // --------------------------------------------------

  const handleMinimumListingsChange = (event) => {

    const value = Number(event.target.value);

    setMinimumListings(
      Number.isFinite(value)
        ? Math.max(0, Math.floor(value))
        : 0
    );

    setPage(1);

  };

  // --------------------------------------------------
  // Sorted Market Data
  //
  // Purpose:
  // Applies frontend sorting to the
  // current page of filtered market data.
  // --------------------------------------------------

  const sortedItems = [...items];

  switch (sortBy) {

    case "price-low":

      sortedItems.sort(
        (a, b) =>
          a.average_buyout - b.average_buyout
      );

      break;

    case "price-high":

      sortedItems.sort(
        (a, b) =>
          b.average_buyout - a.average_buyout
      );

      break;

    case "listings-low":

      sortedItems.sort(
        (a, b) =>
          a.listing_count - b.listing_count
      );

      break;

    case "listings-high":

      sortedItems.sort(
        (a, b) =>
          b.listing_count - a.listing_count
      );

      break;

    default:

      sortedItems.sort(
        (a, b) =>
          (a.name || "").localeCompare(
            b.name || ""
          )
      );

  }

  // --------------------------------------------------
  // Pagination State
  // --------------------------------------------------

  const hasPreviousPage = page > 1;

  const hasNextPage = items.length === PAGE_SIZE;

  // --------------------------------------------------
  // Shared Filter Styling
  // --------------------------------------------------

  const filterLabelStyle = {
    display: "flex",
    flexDirection: "column",
    gap: "0.6rem",
    color: "#D6B779",
    fontSize: "1rem",
    fontWeight: "600",
    flex: "1 1 190px"
  };

  const filterInputStyle = {
    width: "100%",
    minHeight: "46px",
    padding: "0.7rem 0.85rem",
    background: "#0C121B",
    border: "1px solid #465267",
    borderRadius: "8px",
    color: "#F4E7C8",
    fontSize: "1rem"
  };

  // --------------------------------------------------
  // Market Card Styling
  // --------------------------------------------------

  const marketCardStyle = {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: "1.5rem",
    padding: "1.5rem",
    marginBottom: "1rem",
    background:
      "linear-gradient(135deg, #141D29, #1B2635)",
    border: "1px solid #344052",
    borderRadius: "12px",
    boxShadow:
      "0 5px 18px rgba(0, 0, 0, 0.25)"
  };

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

      <div
        style={{
          marginBottom: "2rem"
        }}
      >

        <h1
          style={{
            marginBottom: "0.5rem"
          }}
        >
          Market Explorer
        </h1>

        <p
          style={{
            fontSize: "1.15rem",
            color: "#AEB8C7"
          }}
        >
          Explore WoW Forever auction markets,
          compare prices, and discover trading
          opportunities.
        </p>

      </div>

      {/* ----------------------------------------
          Market Filters Panel
      ---------------------------------------- */}

      <section
        style={{
          padding: "1.5rem",
          marginBottom: "2rem",
          background:
            "linear-gradient(135deg, #141D29, #1B2635)",
          border: "1px solid #A77B35",
          borderRadius: "12px",
          boxShadow:
            "0 6px 20px rgba(0, 0, 0, 0.25)"
        }}
      >

        <h2
          style={{
            marginBottom: "1.5rem",
            fontSize: "1.5rem"
          }}
        >
          Market Filters
        </h2>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "1.25rem",
            alignItems: "flex-end"
          }}
        >

          {/* Sort By */}

          <label style={filterLabelStyle}>

            Sort By

            <select
              value={sortBy}
              onChange={(event) =>
                setSortBy(event.target.value)
              }
              style={filterInputStyle}
            >

              <option value="name">
                Item Name
              </option>

              <option value="price-low">
                Price: Low to High
              </option>

              <option value="price-high">
                Price: High to Low
              </option>

              <option value="listings-low">
                Listings: Low to High
              </option>

              <option value="listings-high">
                Listings: High to Low
              </option>

            </select>

          </label>

          {/* Minimum Listings */}

          <label style={filterLabelStyle}>

            Minimum Listings

            <input
              type="number"
              min="0"
              step="1"
              value={minimumListings}
              onChange={handleMinimumListingsChange}
              style={filterInputStyle}
            />

          </label>

          {/* Item Class */}

          <label style={filterLabelStyle}>

            Item Class

            <select
              value={selectedClass}
              onChange={handleClassChange}
              style={filterInputStyle}
            >

              <option value="">
                All Classes
              </option>

              {classifications.map(
                (itemClass) => (

                  <option
                    key={itemClass.id}
                    value={itemClass.id}
                  >
                    {itemClass.name}
                  </option>

                )
              )}

            </select>

          </label>

          {/* Item Subclass */}

          <label style={filterLabelStyle}>

            Item Subclass

            <select
              value={selectedSubclass}
              onChange={handleSubclassChange}
              disabled={selectedClass === ""}
              style={{
                ...filterInputStyle,
                opacity: selectedClass === ""
                  ? 0.5
                  : 1
              }}
            >

              <option value="">
                All Subclasses
              </option>

              {availableSubclasses.map(
                (subclass) => (

                  <option
                    key={subclass.id}
                    value={subclass.id}
                  >
                    {formatSubclassName(subclass)}
                  </option>

                )
              )}

            </select>

          </label>

        </div>

      </section>

      {/* ----------------------------------------
          Market Results Heading
      ---------------------------------------- */}

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1rem",
          marginBottom: "1.5rem"
        }}
      >

        <h2
          style={{
            margin: 0,
            fontSize: "1.6rem"
          }}
        >
          Available Markets
        </h2>

        <span
          style={{
            color: "#AEB8C7",
            fontSize: "1rem"
          }}
        >
          Page {page}
        </span>

      </div>

      {/* ----------------------------------------
          Loading State
      ---------------------------------------- */}

      {isLoading && (

        <p>
          Loading market data...
        </p>

      )}

      {/* ----------------------------------------
          Error State
      ---------------------------------------- */}

      {!isLoading && loadError && (

        <p
          style={{
            color: "#F28B82"
          }}
        >
          {loadError}
        </p>

      )}

      {/* ----------------------------------------
          Empty Results
      ---------------------------------------- */}

      {!isLoading &&
        !loadError &&
        sortedItems.length === 0 && (

          <div
            style={{
              padding: "2rem",
              textAlign: "center",
              background: "#141D29",
              border: "1px solid #344052",
              borderRadius: "12px"
            }}
          >

            <h3>
              No Markets Found
            </h3>

            <p>
              Try adjusting your filters to
              find more items.
            </p>

          </div>

        )}

      {/* ----------------------------------------
          Market Result Cards
      ---------------------------------------- */}

      {!isLoading &&
        !loadError &&
        sortedItems.map((item) => (

          <div
            key={item.item_id}
            style={marketCardStyle}
          >

            {/* ------------------------------------
                Item Information
            ------------------------------------ */}

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "1.5rem",
                flex: "2 1 300px",
                minWidth: 0
              }}
            >

              {/* Item Icon */}

              {item.icon ? (

                <img
                  src={item.icon}
                  alt={item.name}
                  style={{
                    width: "96px",
                    height: "96px",
                    flexShrink: 0,
                    objectFit: "cover",
                    borderRadius: "10px",
                    border: "2px solid #A77B35",
                    boxShadow:
                      "0 0 12px rgba(245, 199, 106, 0.12)"
                  }}
                />

              ) : (

                <div
                  style={{
                    width: "96px",
                    height: "96px",
                    flexShrink: 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: "#0C121B",
                    border: "2px solid #465267",
                    borderRadius: "10px",
                    color: "#7F8A9B",
                    fontSize: "0.85rem"
                  }}
                >
                  No Icon
                </div>

              )}

              {/* Item Name and ID */}

              <div
                style={{
                  minWidth: 0
                }}
              >

                <div
                  style={{
                    fontSize: "1.65rem",
                    fontWeight: "700",
                    color: "#F4E7C8",
                    marginBottom: "0.5rem",
                    overflowWrap: "anywhere"
                  }}
                >
                  {item.name || `Item ${item.item_id}`}
                </div>

                <div
                  style={{
                    fontSize: "0.9rem",
                    color: "#7F8A9B"
                  }}
                >
                  Item ID: {item.item_id}
                </div>

                {item.item_class_name && (

                  <div
                    style={{
                      marginTop: "0.4rem",
                      fontSize: "0.9rem",
                      color: "#D6B779"
                    }}
                  >

                    {item.item_class_name}

                    {item.item_subclass_name &&
                      ` / ${item.item_subclass_name}`}

                  </div>

                )}

              </div>

            </div>

            {/* ------------------------------------
                Current Price
            ------------------------------------ */}

            <div
              style={{
                flex: "1 1 170px"
              }}
            >

              <div
                style={{
                  fontSize: "1.1rem",
                  color: "#AEB8C7",
                  marginBottom: "0.5rem"
                }}
              >
                Current Price
              </div>

              <div
                style={{
                  fontSize: "1.6rem",
                  fontWeight: "700",
                  color: "#F5C76A"
                }}
              >

                {item.average_buyout != null
                  ? formatCurrency(item.average_buyout)
                  : "No market data"}

              </div>

            </div>

            {/* ------------------------------------
                Listing Volume
            ------------------------------------ */}

            <div
              style={{
                flex: "0.7 1 130px"
              }}
            >

              <div
                style={{
                  fontSize: "1.1rem",
                  color: "#AEB8C7",
                  marginBottom: "0.5rem"
                }}
              >
                Listings
              </div>

              <div
                style={{
                  fontSize: "1.6rem",
                  fontWeight: "600",
                  color: "#E5E7EB"
                }}
              >
                {item.listing_count ?? 0}
              </div>

            </div>

            {/* ------------------------------------
                Market Navigation
            ------------------------------------ */}

            <button
              type="button"
              onClick={() =>
                navigate(
                  `/auction/${item.item_id}`
                )
              }
              style={{
                flex: "0 1 200px",
                minHeight: "58px",
                padding: "1rem 1.25rem",
                fontSize: "1.1rem",
                fontWeight: "700"
              }}
            >
              View Market
            </button>

          </div>

        ))}

      {/* ----------------------------------------
          Pagination
      ---------------------------------------- */}

      {!loadError && (

        <div
          style={{
            marginTop: "2.5rem",
            marginBottom: "2rem",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "1.5rem"
          }}
        >

          <button
            type="button"
            disabled={
              isLoading || !hasPreviousPage
            }
            onClick={() =>
              setPage((currentPage) =>
                Math.max(1, currentPage - 1)
              )
            }
            style={{
              minWidth: "130px",
              padding: "0.85rem 1rem"
            }}
          >
            ← Previous
          </button>

          <span
            style={{
              color: "#F5C76A",
              fontSize: "1.2rem",
              fontWeight: "700"
            }}
          >
            Page {page}
          </span>

          <button
            type="button"
            disabled={
              isLoading || !hasNextPage
            }
            onClick={() =>
              setPage((currentPage) =>
                currentPage + 1
              )
            }
            style={{
              minWidth: "130px",
              padding: "0.85rem 1rem"
            }}
          >
            Next →
          </button>

        </div>

      )}

    </div>

  );

}

export default MarketExplorer;