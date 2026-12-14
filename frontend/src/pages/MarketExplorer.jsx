import { useEffect, useState }
  from "react";

import { useNavigate }
  from "react-router-dom";

import axios
  from "axios";

import { formatCurrency } from "../utility"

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
// - Average Market Prices
// - Listing Volume
// - Market Analysis Navigation
// --------------------------------------------------
function MarketExplorer() {

  const navigate =
    useNavigate();

  const [items,
    setItems] =
    useState([]);

  const [page,
    setPage] =
    useState(1);

  const PAGE_SIZE = 25;

  const [sortBy, setSortBy] = useState("name");

  const [minimumListings, setMinimumListings] = useState(0);

  useEffect(() => {

    loadMarkets(
      page
    );

  }, [page, minimumListings]);

  // --------------------------------------------------
  // Load Market Data
  //
  // Purpose:
  // Retrieves paginated market records from
  // the backend.
  //
  // Returns:
  // - Item Name
  // - Item Icon
  // - Average Price
  // - Listing Volume
  //
  // Supports:
  // Frontend pagination
  // --------------------------------------------------
  const loadMarkets =
    async (
      currentPage
    ) => {

      try {

        console.time(
          "market-load"
        );

        const response =
          await axios.get(
            `http://127.0.0.1:8000/market-explorer?skip=${(currentPage - 1)
            * PAGE_SIZE
            }&limit=${PAGE_SIZE}&minimum_listings=${minimumListings}`
          );

        console.timeEnd(
          "market-load"
        );

        setItems(
          response.data
        );

      } catch (error) {

        console.error(
          error
        );

      }

    };



  // --------------------------------------------------
  // Sorted Market Data
  //
  // Purpose:
  // Applies frontend sorting to the
  // filtered market data.
  // --------------------------------------------------
  const sortedItems =
    [...items];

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

  return (

    <div
      style={{
        padding: "2rem"
      }}
    >

      <h1>
        Market Explorer
      </h1>

      <div
        style={{
          marginBottom: "1rem"
        }}
      >

        <label>

          Sort By:

          {" "}

          <select
            value={sortBy}
            onChange={(event) =>
              setSortBy(
                event.target.value
              )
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

      </div>

      <div
        style={{
          marginBottom: "1rem"
        }}
      >

        <label>

          Minimum Listings:

          {" "}

          <input
            type="number"
            min="0"

            value={
              minimumListings
            }

            onChange={(event) => {
              setMinimumListings(
                Number(
                  event.target.value
                )
              );

              setPage(1);
            }}

            style={{
              width: "100px"
            }}
          />

        </label>

      </div>

      <button
        onClick={() =>
          navigate("/")
        }
        style={{
          marginBottom: "1rem"
        }}
      >
        ← Back to Search
      </button>

      {sortedItems.map(
        item => (

          <div
            key={
              item.item_id
            }
            style={{
              border:
                "1px solid gray",

              padding:
                "1rem",

              marginBottom:
                "0.5rem",

              display:
                "flex",

              justifyContent:
                "space-between"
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
                  Average:
                  {" "}
                  {
                    formatCurrency(
                      item.average_buyout
                    )
                  }
                </div>

                <div>
                  Listings:
                  {" "}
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

      <div
        style={{
          marginTop:
            "2rem",

          display:
            "flex",

          gap:
            "1rem",

          alignItems:
            "center"
        }}
      >

        <button
          disabled={
            page === 1
          }
          onClick={() =>
            setPage(
              page - 1
            )
          }
        >
          Previous
        </button>

        <span>
          Page {page}
        </span>

        <button
          onClick={() =>
            setPage(
              page + 1
            )
          }
        >
          Next
        </button>

      </div>

    </div>

  );

}

export default
  MarketExplorer;