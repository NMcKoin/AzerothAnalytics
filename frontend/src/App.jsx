// React state management
import { useState, useEffect } from "react";

// Handles HTTP requests to the backend
import axios from "axios";

// React Router for navigation and routing
import { useNavigate } from "react-router-dom";

import { formatCurrency } from "./utility"

function App() {

  // React Router's navigation hook for programmatic navigation
  const navigate =
    useNavigate();

  // Stores user input for item search
  const [searchTerm,
    setSearchTerm] =
    useState("");

  // Stores Blizzard API search results
  const [blizzardResults,
    setBlizzardResults] =
    useState([]);

  const [itemOfTheDay, setItemOfTheDay] = useState(null);
  useEffect(() => {

    const loadItemOfTheDay =
      async () => {

        try {

          const response =
            await axios.get(
              "http://127.0.0.1:8000/item-of-the-day"
            );

          setItemOfTheDay(
            response.data
          );

        } catch (error) {

          console.error(
            error
          );

        }

      };

    loadItemOfTheDay();

  }, []);

  // Function to search for items using the Blizzard API
  const searchBlizzard =
    async () => {

      try {

        const response =
          await axios.get(
            `http://127.0.0.1:8000/blizzard/search/${searchTerm}`
          );

        setBlizzardResults(
          response.data
        );

      } catch (error) {

        console.error(
          error
        );

      }

    };

  return (

    <div
      style={{
        padding: "2rem"
      }}
    >

      <h1>
        Azeroth Analytics
      </h1>

      {/* User search controls */}

      <input
        type="text"
        placeholder="Search Item"
        value={searchTerm}
        onChange={(e) =>
          setSearchTerm(
            e.target.value
          )
        }
      />

      <button
        onClick={searchBlizzard}
      >
        Search
      </button>

      {/* Opens the market explorer page */}

      <button
        onClick={() =>
          navigate(
            "/markets"
          )
        }
        style={{
          marginLeft: "1rem"
        }}
      >
        Market Explorer
      </button>
      {itemOfTheDay && (

        <div
          style={{
            border:
              "2px solid gold",

            borderRadius:
              "12px",

            padding:
              "1rem",

            marginTop:
              "2rem",

            marginBottom:
              "2rem",

            background:
              "#1f1f1f"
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

                Average Price:

                {" "}

                {formatCurrency(
                  itemOfTheDay.average_buyout
                )}

              </div>

              <div>

                Listings:

                {" "}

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
      {blizzardResults.length > 0 && (

        <div
          style={{
            marginTop: "2rem"
          }}
        >

          <h2>
            Blizzard Results
          </h2>

          {blizzardResults.map(
            (item) => (

              <div
                key={item.id}
                style={{
                  border:
                    "1px solid gray",

                  padding:
                    "1rem",

                  marginBottom:
                    "1rem"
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
                  Quality:
                  {" "}
                  {item.quality}
                </p>

                <button
                  onClick={() => {

                    // Opens the unified market analysis page

                    navigate(
                      `/auction/${item.id}`
                    );

                  }}
                >
                  View Market Data
                </button>

              </div>

            )
          )}

        </div>

      )}

    </div>

  );

}

export default App;