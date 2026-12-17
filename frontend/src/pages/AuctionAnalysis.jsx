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

  // --------------------------------------------------
  // Forecast Comparison Data
  //
  // Purpose:
  // Prepare model performance metrics
  // for the Forecast Comparison Dashboard.
  // --------------------------------------------------

  const modelComparisons = [
    {
      name: "Linear Regression",
      data: linearModel,
      color: "#3B82F6",
      minimumSamples: 2
    },
    {
      name: "Random Forest",
      data: forestModel,
      color: "#22C55E",
      minimumSamples: 2
    },
    {
      name: "Neural Network",
      data: neuralModel,
      color: "#EF4444",
      minimumSamples: 10
    }
  ].map((model) => {
    const data = model.data;
    const samples = data?.samples ?? 0;
    const accuracy = data?.accuracy;
    const mape = data?.mape;

    return {
      ...model,
      samples,
      accuracy,
      mape,
      testedSamples: data?.tested_samples ?? 0,
      hasForecast: (data?.forecast?.length ?? 0) > 0,
      hasAccuracy: Number.isFinite(accuracy),
      hasMAPE: Number.isFinite(mape),
      forecastPrice: data?.forecast?.[0]?.predicted_buyout,
      enoughSamples: samples >= model.minimumSamples
    };
  });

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

      {/* --------------------------------------
    Forecast Comparison Dashboard

    Phase 1:
    Historical Accuracy and MAPE
-------------------------------------- */}

      <h2 style={{ marginTop: "2rem" }}>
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
        {modelComparisons.map((model) => (

          <div
            key={model.name}
            style={{
              border: `1px solid ${model.color}`,
              borderRadius: "8px",
              padding: "1.25rem",
              flex: "1 1 250px",
              backgroundColor: "#1F2937"
            }}
          >

            <h3 style={{ color: model.color }}>
              {model.name}
            </h3>

            {model.hasForecast ? (

              <>

                {/* Forecast Price */}

                <p>
                  <strong>Forecast:</strong>
                  {" "}
                  {formatCurrency(model.forecastPrice)}
                </p>

                {/* Historical Accuracy */}

                <p>
                  <strong>Historical Accuracy:</strong>
                </p>

                <p
                  style={{
                    fontSize: "1.75rem",
                    fontWeight: "bold",
                    color: !model.hasAccuracy
                      ? "#9CA3AF"
                      : model.accuracy >= 80
                        ? "#22C55E"
                        : model.accuracy >= 60
                          ? "#FACC15"
                          : "#EF4444"
                  }}
                >
                  {model.hasAccuracy
                    ? `${model.accuracy.toFixed(2)}%`
                    : "Unavailable"}
                </p>

                {/* Average Prediction Error */}

                <p>
                  <strong>
                    Average Prediction Error:
                  </strong>
                  {" "}
                  {model.hasMAPE
                    ? `${model.mape.toFixed(2)}%`
                    : "Unavailable"}
                </p>

                {/* Historical Snapshots */}

                <p>
                  <strong>Historical Snapshots:</strong>
                  {" "}
                  {model.samples}
                </p>

                {/* Evaluated Snapshots */}

                <p>
                  <strong>Evaluated Snapshots:</strong>
                  {" "}
                  {model.testedSamples}
                </p>

                {/* Not Enough Data for Accuracy */}

                {!model.hasAccuracy && (

                  <p
                    style={{
                      color: "#FACC15",
                      fontSize: "0.9rem"
                    }}
                  >
                    Additional historical data is
                    required to evaluate accuracy.
                  </p>

                )}

              </>

            ) : (

              <>

                {/* Unavailable Forecast */}

                <p>
                  <strong>Forecast:</strong>
                  {" "}
                  Unavailable
                </p>

                <p style={{ color: "#FACC15" }}>
                  {model.enoughSamples
                    ? (
                      model.data?.message ||
                      "Forecast could not be generated."
                    )
                    : "Insufficient historical market data."}
                </p>

                {/* Required Snapshots */}

                <p>
                  <strong>Required Snapshots:</strong>
                  {" "}
                  {model.minimumSamples}
                </p>

                {/* Current Snapshots */}

                <p>
                  <strong>Current Snapshots:</strong>
                  {" "}
                  {model.samples}
                </p>

                <p>
                  <strong>Historical Accuracy:</strong>
                  {" "}
                  Unavailable
                </p>

              </>

            )}

          </div>

        ))}
      </div>

      {/* --------------------------------------
    Understanding Your Forecast

    Purpose:
    Explain forecasting methodology,
    model behavior, and historical
    prediction accuracy.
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

        {/* --------------------------------------
      Price Forecast Explanation
  -------------------------------------- */}

        <div
          style={{
            border: "1px solid gray",
            borderRadius: "8px",
            padding: "1.25rem",
            flex: "1 1 250px",
            backgroundColor: "#1F2937"
          }}
        >

          <h3 style={{ color: "#FACC15" }}>
            Price Forecasts
          </h3>

          <p>
            Azeroth Analytics predicts future
            auction house prices using historical
            lowest buyout data.
          </p>

          <p>
            Each forecasting model generates
            seven future price estimates based
            on previously collected market snapshots.
          </p>

          <p>
            These predictions represent potential
            market trends rather than guaranteed
            future prices.
          </p>

          <p>
            <strong>Expected Profit:</strong>
            {" "}
            Represents the difference between
            the current lowest buyout and the
            average next-period prediction
            across available models.
          </p>

          <p>
            <strong>Market Recommendation:</strong>
            {" "}
            BUY indicates a predicted price increase
            greater than 5%, SELL indicates a
            predicted decrease greater than 5%,
            and HOLD indicates neither threshold
            has been reached.
          </p>

        </div>


        {/* --------------------------------------
      Forecasting Model Explanation
  -------------------------------------- */}

        <div
          style={{
            border: "1px solid gray",
            borderRadius: "8px",
            padding: "1.25rem",
            flex: "1 1 250px",
            backgroundColor: "#1F2937"
          }}
        >

          <h3 style={{ color: "#3B82F6" }}>
            Forecasting Models
          </h3>

          <p>
            Azeroth Analytics uses three
            forecasting models to analyze
            historical market prices.
          </p>

          <p>
            <strong style={{ color: "#3B82F6" }}>
              Linear Regression:
            </strong>
            {" "}
            Identifies linear price trends
            and projects them into future periods.
          </p>

          <p>
            <strong style={{ color: "#22C55E" }}>
              Random Forest:
            </strong>
            {" "}
            Uses multiple decision trees
            to estimate prices based on
            historical market observations.
          </p>

          <p>
            <strong style={{ color: "#EF4444" }}>
              Neural Network:
            </strong>
            {" "}
            Learns patterns from historical
            prices using interconnected
            computational layers.
          </p>

          <p>
            The Neural Network requires at least
            10 historical snapshots to generate
            predictions.
          </p>

          <p>
            Its training data is normalized
            to improve numerical stability,
            while forecast results are returned
            in their original copper values.
          </p>

          <p>
            <strong>Important:</strong>
            {" "}
            Different models may produce
            different predictions because
            they analyze historical pricing
            patterns differently.
          </p>

        </div>


        {/* --------------------------------------
      Historical Accuracy Explanation
  -------------------------------------- */}

        <div
          style={{
            border: "1px solid gray",
            borderRadius: "8px",
            padding: "1.25rem",
            flex: "1 1 250px",
            backgroundColor: "#1F2937"
          }}
        >

          <h3 style={{ color: "#22C55E" }}>
            Historical Accuracy
          </h3>

          <p>
            Historical Accuracy measures how
            closely a forecasting model
            predicted previously observed
            market prices.
          </p>

          <p>
            Models are trained using earlier
            historical snapshots and evaluated
            against more recent snapshots
            excluded from their training data.
          </p>

          <p>
            <strong>
              Mean Absolute Percentage Error (MAPE):
            </strong>
            {" "}
            Measures the average percentage
            difference between predicted
            and actual market prices.
          </p>

          <p>
            <strong>
              Historical Accuracy Formula:
            </strong>
          </p>

          <p
            style={{
              fontSize: "1.1rem",
              fontWeight: "bold",
              color: "#22C55E"
            }}
          >
            Accuracy = max(0, 100% - MAPE)
          </p>

          <p>
            Lower prediction errors produce
            higher historical accuracy scores.
          </p>

          <p>
            <strong>
              Evaluated Snapshots:
            </strong>
            {" "}
            Represents the number of historical
            prices used to evaluate model
            performance.
          </p>

          <p>
            Actual prices of zero are excluded
            from percentage-error calculations.
            Accuracy may be unavailable when
            insufficient evaluation data exists.
          </p>

          <p>
            <strong>Important:</strong>
            {" "}
            Historical Accuracy is a
            retrospective performance score,
            not a statistical confidence level
            or guarantee of future accuracy.
          </p>

        </div>

      </div>

    </div>



  );

}

export default AuctionAnalysis;