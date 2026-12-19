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
// - Item Icons
// - Lowest Market Prices
// - Listing Volume
// - Market Analysis Navigation
// - Item Class Filtering
// - Item Subclass Filtering
// - Dynamic Classification Dropdowns
// --------------------------------------------------

function MarketExplorer() {

  const navigate = useNavigate();

  const [items, setItems] = useState([]);

  const [page, setPage] = useState(1);

  const PAGE_SIZE = 25;

  const [sortBy, setSortBy] = useState("name");

  const [minimumListings, setMinimumListings] = useState(0);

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

        setClassifications(response.data);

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

    loadMarkets(page);

  }, [
    page,
    minimumListings,
    selectedClass,
    selectedSubclass
  ]);

  const loadMarkets = async (currentPage) => {

    try {

      console.time("market-load");

      const params = {
        skip: (currentPage - 1) * PAGE_SIZE,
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

      console.timeEnd("market-load");

      setItems(response.data);

    } catch (error) {

      console.error(
        "Failed to load markets:",
        error
      );

    }

  };

  // --------------------------------------------------
  // Available Subclasses
  //
  // Purpose:
  // Updates subclass options based on
  // the selected item class.
  // --------------------------------------------------

  const availableSubclasses = (
    classifications.find(
      (itemClass) =>
        itemClass.id === Number(selectedClass)
    )?.subclasses || []
  );

  // --------------------------------------------------
  // Handle Class Selection
  //
  // Purpose:
  // Reset subclass selection and pagination
  // whenever the item class changes.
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
  // Sorted Market Data
  //
  // Purpose:
  // Applies frontend sorting to the
  // filtered market data.
  // --------------------------------------------------

  const sortedItems = [...items];

  switch (sortBy) {

    case "price-low":

      sortedItems.sort(
        (a, b) =>
          a.average_buyout -
          b.average_buyout
      );

      break;

    case "price-high":

      sortedItems.sort(
        (a, b) =>
          b.average_buyout -
          a.average_buyout
      );

      break;

    case "listings-low":

      sortedItems.sort(
        (a, b) =>
          a.listing_count -
          b.listing_count
      );

      break;

    case "listings-high":

      sortedItems.sort(
        (a, b) =>
          b.listing_count -
          a.listing_count
      );

      break;

    default:

      sortedItems.sort(
        (a, b) =>
          a.name.localeCompare(
            b.name
          )
      );

  }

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

  return (

    <div
      style={{
        padding: "2rem"
      }}
    >

      <h1>
        Market Explorer
      </h1>

      {/* ----------------------------------------
          Market Filters
      ---------------------------------------- */}

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "1rem",
          marginBottom: "1rem",
          alignItems: "center"
        }}
      >

        {/* Sort By */}

        <label>

          Sort By:
          {" "}

          <select
            value={sortBy}
            onChange={(event) =>
              setSortBy(event.target.value)
            }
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

        <label>

          Minimum Listings:
          {" "}

          <input
            type="number"
            min="0"
            value={minimumListings}
            onChange={(event) => {

              setMinimumListings(
                Math.max(
                  0,
                  Number(event.target.value) || 0
                )
              );

              setPage(1);

            }}
            style={{
              width: "100px"
            }}
          />

        </label>

        {/* Item Class */}

        <label>

          Item Class:
          {" "}

          <select
            value={selectedClass}
            onChange={handleClassChange}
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

        <label>

          Item Subclass:
          {" "}

          <select
            value={selectedSubclass}
            onChange={handleSubclassChange}
            disabled={selectedClass === ""}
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

      {/* Back Navigation */}

      <button
        onClick={() => navigate("/")}
        style={{
          marginBottom: "1rem"
        }}
      >
        ← Back to Search
      </button>

      {/* ----------------------------------------
          Market Results
      ---------------------------------------- */}

      {sortedItems.map(
        (item) => (

          <div
            key={item.item_id}
            style={{
              border: "1px solid gray",
              padding: "1rem",
              marginBottom: "0.5rem",
              display: "flex",
              justifyContent: "space-between"
            }}
          >

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "1rem"
              }}
            >

              {/* Item Icon */}

              <img
                src={item.icon}
                alt={item.name}
                style={{
                  width: "40px",
                  height: "40px"
                }}
              />

              {/* Item Info */}

              <div>

                <strong>
                  {item.name}
                </strong>

                <div>
                  ID: {item.item_id}
                </div>

                <div>
                  Average:{" "}
                  {formatCurrency(
                    item.average_buyout
                  )}
                </div>

                <div>
                  Listings:{" "}
                  {item.listing_count}
                </div>

              </div>

            </div>

            <button
              onClick={() =>
                navigate(
                  `/auction/${item.item_id}`
                )
              }
            >
              View Market
            </button>

          </div>

        )
      )}

      {/* ----------------------------------------
          Pagination
      ---------------------------------------- */}

      <div
        style={{
          marginTop: "2rem",
          display: "flex",
          gap: "1rem",
          alignItems: "center"
        }}
      >

        <button
          disabled={page === 1}
          onClick={() =>
            setPage(page - 1)
          }
        >
          Previous
        </button>

        <span>
          Page {page}
        </span>

        <button
          onClick={() =>
            setPage(page + 1)
          }
        >
          Next
        </button>

      </div>

    </div>

  );

}

export default MarketExplorer;