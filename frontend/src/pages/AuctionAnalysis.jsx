import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";

import "../App.css";
import "../index.css";

import { formatCurrency } from "../utility"

import axios from "axios";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from "recharts";


// --------------------------------------------------
// Auction Analysis Page
//
// Purpose:
// Displays market analytics for a selected item.
//
// Features:
// - Historical market data
// - Market statistics
// - Item icon display
// - Price forecasting
// - Market trend charts
// --------------------------------------------------
function AuctionAnalysis() {

  const { itemId } = useParams();

  const navigate = useNavigate();

  // Historical market snapshot data
  const [auctionHistory,
    setAuctionHistory] =
    useState([]);
  // Historical market snapshot data
  const [auctionInfo,
    setAuctionInfo] =
    useState(null);
  // Blizzard item icon URL
  const [itemImage,
    setItemImage] =
    useState(null);
  // Load all market data when the
  // analysis page is first opened.
  useEffect(() => {

    loadAuctionData();

  }, []);
  // Forecasted future market prices
  const [forecast,
    setForecast] =
    useState([]);



  const [linearModel,
    setLinearModel] =
    useState(null);

  const [forestModel,
    setForestModel] =
    useState(null);

  const [neuralModel,
    setNeuralModel] =
    useState(null);



  // --------------------------------------------------
  // Load Auction Data
  //
  // Purpose:
  // Retrieves all information required for the
  // analysis dashboard.
  //
  // Retrieves:
  // - Historical market snapshots
  // - Linear Regression forecast
  // - Random Forest forecast
  // - Neural Network forecast
  // - Item information
  // - Item icon
  // --------------------------------------------------
  const loadAuctionData =
    async () => {

      try {

        // Historical market snapshots
        const historyResponse =
          await axios.get(
            `http://127.0.0.1:8000/market-history/${itemId}`
          );

        setAuctionHistory(
          historyResponse.data
        );

        // Linear Regression
        const linearResponse =
          await axios.get(
            `http://127.0.0.1:8000/market-prediction/${itemId}`
          );

        setLinearModel(
          linearResponse.data
        );

        // Keep existing chart
        setForecast(
          linearResponse
            .data
            .forecast || []
        );

        // Random Forest
        const forestResponse =
          await axios.get(
            `http://127.0.0.1:8000/market-prediction-forest/${itemId}`
          );

        setForestModel(
          forestResponse.data
        );

        // Neural Network
        const neuralResponse =
          await axios.get(
            `http://127.0.0.1:8000/market-prediction-neural/${itemId}`
          );

        setNeuralModel(
          neuralResponse.data
        );

        // Item Metadata
        const infoResponse =
          await axios.get(
            `http://127.0.0.1:8000/item-name/${itemId}`
          );

        setAuctionInfo(
          infoResponse.data
        );

        // Item Icon
        const mediaResponse =
          await axios.get(
            `http://127.0.0.1:8000/item-media/${itemId}`
          );

        const icon =
          mediaResponse.data.assets.find(
            asset =>
              asset.key === "icon"
          );

        if (icon) {

          setItemImage(
            icon.value
          );

        }

      } catch (error) {

        console.error(
          error
        );

      }

    };


  // --------------------------------------------------
  // Chart Data Builder
  //
  // Purpose:
  // Combines historical market data and all
  // forecast model results into a single chart.
  //
  // Historical Data:
  // - Lowest Buyout
  //
  // Forecast Models:
  // - Linear Regression
  // - Random Forest
  // - Neural Network
  //
  // Used By:
  // Forecast Comparison Dashboard
  // --------------------------------------------------
  const chartData = [

    // Historical Market Data

    ...auctionHistory.map(
      (record) => ({

        date:
          new Date(
            record.timestamp
          ).toLocaleDateString(
            "en-US",
            {
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit"
            }
          ),

        historical:
          record.lowest_buyout
          / 10000,

        linear:
          null,

        forest:
          null,

        neural:
          null

      })
    ),

    // Forecast Periods

    ...Array.from({

      length: Math.max(

        linearModel?.forecast?.length || 0,

        forestModel?.forecast?.length || 0,

        neuralModel?.forecast?.length || 0

      )

    }).map((_, index) => ({

      date:
        `Forecast ${index + 1}`,

      historical:
        null,

      linear:
        linearModel?.forecast?.[
          index
        ]
          ?.predicted_buyout
        / 10000 || null,

      forest:
        forestModel?.forecast?.[
          index
        ]
          ?.predicted_buyout
        / 10000 || null,

      neural:
        neuralModel?.forecast?.[
          index
        ]
          ?.predicted_buyout
        / 10000 || null

    }))

  ];

  console.log(
    chartData.slice(-10)
  );
  console.log("Chart Data:", chartData);
  console.log("Forecast:", forecast);
  console.log(
    "Current itemImage:",
    itemImage
  );

  const currentPrice =
    auctionHistory.length > 0
      ? auctionHistory[
        auctionHistory.length - 1
      ].lowest_buyout
      : null;

  const nextForecast =
    forecast.length > 0
      ? forecast[0]
        .predicted_buyout
      : null;



  // First forecast from each model.
  const predictions = [

    linearModel?.forecast?.[0]
      ?.predicted_buyout,

    forestModel?.forecast?.[0]
      ?.predicted_buyout,

    neuralModel?.forecast?.[0]
      ?.predicted_buyout

  ].filter(Boolean);

  // Average prediction across all
  // available forecasting models.
  const averagePrediction =

    predictions.length > 0

      ? predictions.reduce(
        (a, b) => a + b,
        0
      ) /
      predictions.length

      : null;


  console.log(
    "Current Price:",
    currentPrice
  );

  console.log("Average Prediction:",
    averagePrediction
  );

  console.log(
    "Linear:",
    linearModel?.forecast?.[0]
      ?.predicted_buyout
  );

  console.log(
    "Forest:",
    forestModel?.forecast?.[0]
      ?.predicted_buyout
  );

  console.log(
    "Neural:",
    neuralModel?.forecast?.[0]
      ?.predicted_buyout
  );

  console.log(
    "Current Price:",
    currentPrice
  );

  console.log(
    "Model Predictions:",
    predictions
  );

  // Estimated profit based on the
  // average model prediction.
  const expectedProfit =

    averagePrediction
      ? averagePrediction -
      currentPrice

      : null;

  // Suggested market action.
  let recommendation = "HOLD";

  // Models predict a price increase
  // greater than 5%.
  if (

    averagePrediction &&
    averagePrediction >
    currentPrice * 1.05

  ) {

    recommendation = "BUY";

  }

  // Models predict a price decrease
  // greater than 5%.
  if (

    averagePrediction &&
    averagePrediction <
    currentPrice * 0.95

  ) {

    recommendation = "SELL";

  }

  return (

    <div
      style={{
        padding: "2rem"
      }}
    >

      <h1>
        Auction Analysis
      </h1>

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

      {auctionInfo && (

        <div
          style={{
            border:
              "1px solid gray",
            padding: "1rem",
            marginBottom:
              "2rem"
          }}
        >

          <div
            style={{
              display: "flex",
              alignItems:
                "center",
              gap: "1rem"
            }}
          >

            {itemImage && (

              <img
                src={itemImage}
                alt={
                  auctionInfo.name
                }
                style={{
                  width: "64px",
                  height: "64px"
                }}
              />

            )}

            <div>

              <h2>
                {auctionInfo.name}
              </h2>

              <p>
                Item ID:
                {" "}
                {auctionInfo.id}
              </p>

            </div>

          </div>

        </div>

      )}

      <div
        style={{
          display: "flex",
          gap: "1rem",
          marginBottom: "2rem",
          flexWrap: "wrap"
        }}
      >

        {/* Current Market Price */}

        <div
          style={{
            border: "1px solid gray",
            padding: "1rem",
            borderRadius: "8px",
            minWidth: "200px"
          }}
        >

          <h3>
            Current Buyout
          </h3>

          <p>

            {currentPrice

              ? formatCurrency(
                currentPrice
              )

              : "No Data"}

          </p>

        </div>

        {/* Expected Profit */}

        <div
          style={{
            border: "1px solid gray",
            padding: "1rem",
            borderRadius: "8px",
            minWidth: "200px"
          }}
        >

          <h3>
            Expected Profit
          </h3>

          <p
            style={{
              color:
                expectedProfit > 0
                  ? "#22C55E"
                  : expectedProfit < 0
                    ? "#EF4444"
                    : "#FFFFFF"
            }}
          >

            {expectedProfit !== null

              ? formatCurrency(
                Math.abs(
                  Math.round(
                    expectedProfit
                  )
                )
              )

              : "Unavailable"}

          </p>

        </div>

        {/* Market Recommendation */}

        <div
          style={{
            border: "1px solid gray",
            padding: "1rem",
            borderRadius: "8px",
            minWidth: "200px"
          }}
        >

          <h3>
            Recommendation
          </h3>

          <p
            style={{
              fontSize: "1.5rem",
              fontWeight: "bold",
              color:
                recommendation === "BUY"
                  ? "#22C55E"
                  : recommendation === "SELL"
                    ? "#EF4444"
                    : "#FACC15"
            }}
          >
            {recommendation}
          </p>

        </div>

      </div>

      <h2>
        Auction Price History
      </h2>

      <LineChart
        width={900}
        height={400}
        data={chartData}
      >

        <CartesianGrid
          strokeDasharray="3 3"
        />

        <XAxis
          dataKey="date"
          angle={-30}
          textAnchor="end"
          height={80}
        />

        <YAxis />

        <Tooltip
          content={({ active, payload, label }) => {

            if (
              !active ||
              !payload ||
              !payload.length
            ) {
              return null;
            }

            return (

              <div
                style={{
                  backgroundColor: "#1F2937",
                  border: "1px solid #4B5563",
                  padding: "0.75rem",
                  borderRadius: "8px"
                }}
              >

                <p>
                  <strong>
                    {label}
                  </strong>
                </p>

                {payload.map(
                  (entry, index) => (

                    <p key={index}>

                      {entry.name}

                      {": "}

                      {formatCurrency(
                        Math.round(
                          entry.value * 10000
                        )
                      )}

                    </p>

                  )
                )}

              </div>

            );

          }}
        />

        <Legend
          verticalAlign="top"
          height={36}
        />

        <Line
          type="monotone"
          dataKey="historical"
          stroke="#FFFFFF"
          strokeWidth={3}
          dot={true}
          activeDot={{ r: 8 }}
          name="Historical Lowest Buyout"
        />

        <Line
          type="monotone"
          dataKey="linear"
          stroke="#3B82F6"
          strokeWidth={2}
          dot={true}
          name="Linear Regression"
        />

        <Line
          type="monotone"
          dataKey="forest"
          stroke="#22C55E"
          strokeWidth={2}
          dot={true}
          name="Random Forest"
        />

        <Line
          type="monotone"
          dataKey="neural"
          stroke="#EF4444"
          strokeWidth={2}
          dot={true}
          name="Neural Network"
        />

      </LineChart>
      {neuralModel?.forecast?.length === 0 && (

        <div
          style={{
            marginTop: "1rem",
            padding: "0.75rem",
            border: "1px solid #4B5563",
            borderRadius: "8px",
            backgroundColor: "#1F2937"
          }}
        >

          Neural Network Forecast Unavailable

          <br />

          Requires at least 10 historical
          market snapshots.

          Current Samples:

          {" "}

          {neuralModel?.samples ?? 0}

        </div>

      )}

      {/* --------------------------------------
    Forecast Comparison Dashboard
      -------------------------------------- */}

      <h2
        style={{
          marginTop: "2rem"
        }}
      >
        Forecast Comparison
      </h2>

      <div
        style={{
          display: "flex",
          gap: "1rem",
          flexWrap: "wrap",
          marginTop: "1rem"
        }}
      >

        {/* Linear Regression */}

        <div
          style={{
            border: "1px solid gray",
            borderRadius: "8px",
            padding: "1rem",
            minWidth: "250px"
          }}
        >

          <h3>
            Linear Regression
          </h3>

          <p>
            Forecast:
            {" "}
            {linearModel?.forecast?.[0]

              ? formatCurrency(
                linearModel
                  .forecast[0]
                  .predicted_buyout
              )

              : "Unavailable"}
          </p>

          <p>
            Confidence:
            {" "}
            {linearModel?.confidence ?? 0}%
          </p>

          <p>
            Samples:
            {" "}
            {linearModel?.samples ?? 0}
          </p>

        </div>

        {/* Random Forest */}

        <div
          style={{
            border: "1px solid gray",
            borderRadius: "8px",
            padding: "1rem",
            minWidth: "250px"
          }}
        >

          <h3>
            Random Forest
          </h3>

          <p>
            Forecast:
            {" "}
            {forestModel?.forecast?.[0]

              ? formatCurrency(
                forestModel
                  .forecast[0]
                  .predicted_buyout
              )

              : "Unavailable"}
          </p>

          <p>
            Confidence:
            {" "}
            {forestModel?.confidence ?? 0}%
          </p>

          <p>
            Samples:
            {" "}
            {forestModel?.samples ?? 0}
          </p>

        </div>

        {/* Neural Network */}

        <div
          style={{
            border: "1px solid gray",
            borderRadius: "8px",
            padding: "1rem",
            minWidth: "250px"
          }}
        >

          <h3>
            Neural Network
          </h3>

          {neuralModel?.forecast?.length > 0 ? (

            <>

              <p>
                Forecast:
                {" "}
                {formatCurrency(
                  neuralModel
                    .forecast[0]
                    .predicted_buyout
                )}
              </p>

              <p>
                Confidence:
                {" "}
                {neuralModel?.confidence ?? 0}%
              </p>

              <p>
                Samples:
                {" "}
                {neuralModel?.samples ?? 0}
              </p>

            </>

          ) : (

            <>

              <p>
                Forecast:
                {" "}
                Unavailable
              </p>

              <p>
                Requires:
                {" "}
                10 Samples
              </p>

              <p>
                Current Samples:
                {" "}
                {neuralModel?.samples ?? 0}
              </p>

            </>

          )}

        </div>

      </div>

      {/* --------------------------------------
    Understanding Your Forecast
-------------------------------------- */}

      <h2 style={{ marginTop: "2rem" }}>
        Understanding Your Forecast
      </h2>

      <div
        style={{
          display: "flex",
          gap: "1rem",
          flexWrap: "wrap",
          marginTop: "1rem"
        }}
      >

        {/* Price Forecast Explanation */}

        <div
          style={{
            border: "1px solid gray",
            borderRadius: "8px",
            padding: "1rem",
            flex: "1 1 250px"
          }}
        >

          <h3>Price Forecasts</h3>

          <p>
            Price forecasts estimate future auction
            house prices using historical lowest
            buyout data.
          </p>

          <p>
            These predictions represent potential
            market trends and do not guarantee
            future prices.
          </p>

        </div>

        {/* Model Explanation */}

        <div
          style={{
            border: "1px solid gray",
            borderRadius: "8px",
            padding: "1rem",
            flex: "1 1 250px"
          }}
        >

          <h3>Forecasting Models</h3>

          <p>
            <strong>Linear Regression:</strong>
            {" "}
            Identifies linear trends in
            historical market prices.
          </p>

          <p>
            <strong>Random Forest:</strong>
            {" "}
            Uses multiple decision trees
            to estimate future prices.
          </p>

          <p>
            <strong>Neural Network:</strong>
            {" "}
            Uses learned patterns to
            estimate future market behavior.
          </p>

        </div>

        {/* Confidence Explanation */}

        <div
          style={{
            border: "1px solid gray",
            borderRadius: "8px",
            padding: "1rem",
            flex: "1 1 250px"
          }}
        >

          <h3>Confidence Levels</h3>

          <p>
            Confidence represents the amount
            of historical market data available
            for a prediction.
          </p>

          <p>
            Each historical snapshot contributes
            5% toward the confidence score,
            up to a maximum of 100%.
          </p>

          <p>
            <strong>Important:</strong>
            {" "}
            Confidence reflects data availability,
            not guaranteed prediction accuracy.
          </p>

        </div>

      </div>

    </div>



  );

}

export default AuctionAnalysis;