import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import "../App.css";
import "../index.css";

import { formatCurrency } from "../utility";

import axios from "axios";

import {
  ResponsiveContainer,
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
// - Large item icon display
// - Price forecasting
// - Market trend charts
// - Forecast model comparisons
// - Historical accuracy and MAPE
// - Forecast methodology explanations
// - Responsive dashboard layout
// --------------------------------------------------

function AuctionAnalysis() {

  const { itemId } = useParams();

  // --------------------------------------------------
  // Auction Data State
  // --------------------------------------------------

  // Historical market snapshot data
  const [auctionHistory, setAuctionHistory] = useState([]);

  // Item information
  const [auctionInfo, setAuctionInfo] = useState(null);

  // Blizzard item icon URL
  const [itemImage, setItemImage] = useState(null);

  // Forecasted future market prices
  const [forecast, setForecast] = useState([]);

  const [linearModel, setLinearModel] = useState(null);

  const [forestModel, setForestModel] = useState(null);

  const [neuralModel, setNeuralModel] = useState(null);

  const [isLoading, setIsLoading] = useState(true);

  const [loadError, setLoadError] = useState("");

  // --------------------------------------------------
  // Dashboard Styling
  // --------------------------------------------------

  const panelStyle = {
    background:
      "linear-gradient(135deg, #141D29, #1B2635)",
    border: "1px solid #344052",
    borderRadius: "12px",
    padding: "1.5rem",
    boxShadow:
      "0 6px 20px rgba(0, 0, 0, 0.25)"
  };

  const sectionTitleStyle = {
    fontSize: "1.8rem",
    color: "#F5C76A",
    marginBottom: "1.5rem"
  };

  const metricLabelStyle = {
    fontSize: "1.1rem",
    color: "#AEB8C7",
    marginBottom: "0.75rem"
  };

  const explanationTextStyle = {
    fontSize: "1.05rem",
    lineHeight: "1.8",
    color: "#C8CDD6",
    marginBottom: "1rem"
  };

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
  //
  // Reloads when the selected item changes.
  // --------------------------------------------------

  useEffect(() => {

    let cancelled = false;

    const loadAuctionData = async () => {

      setIsLoading(true);
      setLoadError("");

      // Clear the previous item's data.
      setAuctionHistory([]);
      setAuctionInfo(null);
      setItemImage(null);
      setForecast([]);

      setLinearModel(null);
      setForestModel(null);
      setNeuralModel(null);

      try {

        // ------------------------------------------
        // Historical Market Snapshots
        // ------------------------------------------

        const historyResponse = await axios.get(
          `http://127.0.0.1:8000/market-history/${itemId}`
        );

        if (cancelled) return;

        setAuctionHistory(
          Array.isArray(historyResponse.data)
            ? historyResponse.data
            : []
        );

        // ------------------------------------------
        // Linear Regression
        // ------------------------------------------

        const linearResponse = await axios.get(
          `http://127.0.0.1:8000/market-prediction/${itemId}`
        );

        if (cancelled) return;

        setLinearModel(linearResponse.data);

        // Keep existing chart forecast data.
        setForecast(
          linearResponse.data?.forecast || []
        );

        // ------------------------------------------
        // Random Forest
        // ------------------------------------------

        const forestResponse = await axios.get(
          `http://127.0.0.1:8000/market-prediction-forest/${itemId}`
        );

        if (cancelled) return;

        setForestModel(forestResponse.data);

        // ------------------------------------------
        // Neural Network
        // ------------------------------------------

        const neuralResponse = await axios.get(
          `http://127.0.0.1:8000/market-prediction-neural/${itemId}`
        );

        if (cancelled) return;

        setNeuralModel(neuralResponse.data);

        // ------------------------------------------
        // Item Metadata
        // ------------------------------------------

        const infoResponse = await axios.get(
          `http://127.0.0.1:8000/item-name/${itemId}`
        );

        if (cancelled) return;

        setAuctionInfo(infoResponse.data);

        // ------------------------------------------
        // Item Icon
        // ------------------------------------------

        const mediaResponse = await axios.get(
          `http://127.0.0.1:8000/item-media/${itemId}`
        );

        if (cancelled) return;

        const icon = mediaResponse.data?.assets?.find(
          (asset) => asset.key === "icon"
        );

        if (icon) {
          setItemImage(icon.value);
        }

      } catch (error) {

        if (!cancelled) {

          console.error(
            "Failed to load auction analysis:",
            error
          );

          setLoadError(
            "Some auction analysis data could not be loaded."
          );

        }

      } finally {

        if (!cancelled) {
          setIsLoading(false);
        }

      }

    };

    loadAuctionData();

    return () => {
      cancelled = true;
    };

  }, [itemId]);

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
    ...auctionHistory.map((record) => ({

      date: new Date(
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
        record.lowest_buyout != null
          ? record.lowest_buyout / 10000
          : null,

      linear: null,
      forest: null,
      neural: null

    })),

    // Forecast Periods
    ...Array.from({

      length: Math.max(
        linearModel?.forecast?.length || 0,
        forestModel?.forecast?.length || 0,
        neuralModel?.forecast?.length || 0
      )

    }).map((_, index) => ({

      date: `Forecast ${index + 1}`,

      historical: null,

      linear:
        linearModel?.forecast?.[index]
          ?.predicted_buyout != null
          ? linearModel.forecast[index]
            .predicted_buyout / 10000
          : null,

      forest:
        forestModel?.forecast?.[index]
          ?.predicted_buyout != null
          ? forestModel.forecast[index]
            .predicted_buyout / 10000
          : null,

      neural:
        neuralModel?.forecast?.[index]
          ?.predicted_buyout != null
          ? neuralModel.forecast[index]
            .predicted_buyout / 10000
          : null

    }))

  ];

  // --------------------------------------------------
  // Current Market Price
  //
  // Purpose:
  // Retrieve the most recent historical
  // lowest buyout price.
  // --------------------------------------------------

  const currentPrice =
    auctionHistory.length > 0
      ? auctionHistory[
        auctionHistory.length - 1
      ].lowest_buyout
      : null;

  // --------------------------------------------------
  // Next Forecast
  // --------------------------------------------------

  const nextForecast =
    forecast.length > 0
      ? forecast[0]?.predicted_buyout
      : null;

  // --------------------------------------------------
  // Model Predictions
  //
  // Purpose:
  // Collect the first forecast from each
  // available forecasting model.
  // --------------------------------------------------

  const predictions = [

    linearModel?.forecast?.[0]
      ?.predicted_buyout,

    forestModel?.forecast?.[0]
      ?.predicted_buyout,

    neuralModel?.forecast?.[0]
      ?.predicted_buyout

  ].filter(
    (value) => Number.isFinite(value)
  );

  // --------------------------------------------------
  // Average Model Prediction
  // --------------------------------------------------

  const averagePrediction =

    predictions.length > 0

      ? predictions.reduce(
        (a, b) => a + b,
        0
      ) / predictions.length

      : null;

  // --------------------------------------------------
  // Expected Profit
  //
  // Purpose:
  // Calculate the difference between the
  // current lowest buyout and the average
  // next-period model prediction.
  // --------------------------------------------------

  const expectedProfit =

    averagePrediction !== null &&
      currentPrice !== null &&
      currentPrice !== undefined

      ? averagePrediction - currentPrice

      : null;

  // --------------------------------------------------
  // Market Recommendation
  //
  // Purpose:
  // Determine whether models predict a
  // price increase or decrease greater
  // than five percent.
  // --------------------------------------------------

  let recommendation = "HOLD";

  if (
    averagePrediction !== null &&
    currentPrice !== null &&
    currentPrice !== undefined
  ) {

    // Models predict a price increase
    // greater than 5%.
    if (
      averagePrediction >
      currentPrice * 1.05
    ) {

      recommendation = "BUY";

    }

    // Models predict a price decrease
    // greater than 5%.
    else if (
      averagePrediction <
      currentPrice * 0.95
    ) {

      recommendation = "SELL";

    }

  }

  const hasRecommendation =
    averagePrediction !== null &&
    currentPrice !== null &&
    currentPrice !== undefined;

  // --------------------------------------------------
  // Recommendation Color
  // --------------------------------------------------

  const recommendationColor =

    recommendation === "BUY"
      ? "#22C55E"

      : recommendation === "SELL"
        ? "#EF4444"

        : "#FACC15";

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

      testedSamples:
        data?.tested_samples ?? 0,

      hasForecast:
        (data?.forecast?.length ?? 0) > 0,

      hasAccuracy:
        Number.isFinite(accuracy),

      hasMAPE:
        Number.isFinite(mape),

      forecastPrice:
        data?.forecast?.[0]?.predicted_buyout,

      lowerBuyout:
        data?.forecast?.[0]?.lower_buyout,

      upperBuyout:
        data?.forecast?.[0]?.upper_buyout,

      hasPredictionInterval:
        Number.isFinite(
          data?.forecast?.[0]?.lower_buyout
        ) &&
        Number.isFinite(
          data?.forecast?.[0]?.upper_buyout
        ),

      enoughSamples:
        samples >= model.minimumSamples

    };

  });

  // --------------------------------------------------
  // Chart Tooltip
  //
  // Purpose:
  // Display historical and forecast prices
  // in gold, silver, and copper.
  // --------------------------------------------------

  const renderChartTooltip = ({
    active,
    payload,
    label
  }) => {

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
          background: "#101722",
          border: "1px solid #A77B35",
          padding: "1rem",
          borderRadius: "10px",
          boxShadow:
            "0 8px 25px rgba(0,0,0,0.45)"
        }}
      >

        <div
          style={{
            color: "#F5C76A",
            fontWeight: "700",
            marginBottom: "0.75rem"
          }}
        >
          {label}
        </div>

        {payload.map((entry, index) => (

          <div
            key={index}
            style={{
              color: entry.color,
              marginBottom: "0.4rem",
              fontSize: "0.95rem"
            }}
          >

            {entry.name}:{" "}

            {formatCurrency(
              Math.round(
                entry.value * 10000
              )
            )}

          </div>

        ))}

      </div>

    );

  };

  // --------------------------------------------------
  // Format Chart Axis Values
  //
  // Purpose:
  // Keep large gold values readable.
  // --------------------------------------------------

  const formatChartAxis = (value) => {

    if (!Number.isFinite(value)) {
      return "";
    }

    return `${value.toLocaleString()}g`;

  };

  // --------------------------------------------------
  // Dashboard Content
  // --------------------------------------------------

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
          Auction Analysis
        </h1>

        <p
          style={{
            fontSize: "1.15rem",
            color: "#AEB8C7"
          }}
        >
          Analyze historical market prices,
          compare forecasting models, and
          evaluate potential trading opportunities.
        </p>

      </div>

      {/* ----------------------------------------
          Loading State
      ---------------------------------------- */}

      {isLoading && (

        <div style={panelStyle}>

          <p>
            Loading auction analysis...
          </p>

        </div>

      )}

      {/* ----------------------------------------
          Error State
      ---------------------------------------- */}

      {!isLoading && loadError && (

        <div
          style={{
            ...panelStyle,
            marginBottom: "2rem",
            borderColor: "#EF4444"
          }}
        >

          <p
            style={{
              color: "#F28B82"
            }}
          >
            {loadError}
          </p>

        </div>

      )}

      {!isLoading && (

        <>

          {/* ----------------------------------------
              Item Header

              Purpose:
              Display the selected item using
              the same horizontal card style
              as the Home page.
          ---------------------------------------- */}

          <section
            style={{
              ...panelStyle,
              border: "1px solid #A77B35",
              marginBottom: "2rem"
            }}
          >

            <div
              style={{
                display: "flex",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "2rem"
              }}
            >

              {/* Item Icon */}

              {itemImage ? (

                <img
                  src={itemImage}
                  alt={auctionInfo?.name || "Item"}
                  style={{
                    width: "112px",
                    height: "112px",
                    objectFit: "cover",
                    borderRadius: "12px",
                    border: "3px solid #A77B35",
                    boxShadow:
                      "0 0 18px rgba(245,199,106,0.2)"
                  }}
                />

              ) : (

                <div
                  style={{
                    width: "112px",
                    height: "112px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: "#0C121B",
                    border: "2px solid #465267",
                    borderRadius: "12px",
                    color: "#AEB8C7"
                  }}
                >
                  No Icon
                </div>

              )}

              {/* Item Information */}

              <div
                style={{
                  flex: "2 1 300px",
                  minWidth: 0
                }}
              >

                <h2
                  style={{
                    fontSize: "2rem",
                    color: "#F5C76A",
                    marginBottom: "0.75rem",
                    overflowWrap: "anywhere"
                  }}
                >
                  {auctionInfo?.name || `Item ${itemId}`}
                </h2>

                <div
                  style={{
                    fontSize: "1rem",
                    color: "#7F8A9B"
                  }}
                >
                  Item ID: {auctionInfo?.id || itemId}
                </div>

              </div>

              {/* Current Lowest Buyout */}

              <div
                style={{
                  flex: "1 1 220px"
                }}
              >

                <div style={metricLabelStyle}>
                  Current Lowest Buyout
                </div>

                <div
                  style={{
                    fontSize: "1.8rem",
                    fontWeight: "700",
                    color: "#F5C76A"
                  }}
                >

                  {currentPrice != null
                    ? formatCurrency(currentPrice)
                    : "No market data"}

                </div>

              </div>

            </div>

          </section>

          {/* ----------------------------------------
              Market Overview
          ---------------------------------------- */}

          <section
            style={{
              marginBottom: "2.5rem"
            }}
          >

            <h2 style={sectionTitleStyle}>
              Market Overview
            </h2>

            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(min(100%, 260px), 1fr))",
                gap: "1.25rem"
              }}
            >

              {/* Current Market Price */}

              <div style={panelStyle}>

                <h3 style={metricLabelStyle}>
                  Current Buyout
                </h3>

                <div
                  style={{
                    fontSize: "1.8rem",
                    fontWeight: "700",
                    color: "#F5C76A"
                  }}
                >

                  {currentPrice != null
                    ? formatCurrency(currentPrice)
                    : "No Data"}

                </div>

              </div>

              {/* Expected Profit */}

              <div style={panelStyle}>

                <h3 style={metricLabelStyle}>
                  Expected Profit
                </h3>

                <div
                  style={{
                    fontSize: "1.8rem",
                    fontWeight: "700",
                    color:
                      expectedProfit > 0
                        ? "#22C55E"
                        : expectedProfit < 0
                          ? "#EF4444"
                          : "#F5C76A"
                  }}
                >

                  {expectedProfit !== null
                    ? formatCurrency(
                      Math.abs(
                        Math.round(expectedProfit)
                      )
                    )
                    : "Unavailable"}

                </div>

                {expectedProfit !== null && (

                  <div
                    style={{
                      marginTop: "0.5rem",
                      color: "#AEB8C7",
                      fontSize: "0.95rem"
                    }}
                  >

                    {expectedProfit > 0
                      ? "Potential increase"
                      : expectedProfit < 0
                        ? "Potential decrease"
                        : "No predicted change"}

                  </div>

                )}

              </div>

              {/* Market Recommendation */}

              <div style={panelStyle}>

                <h3 style={metricLabelStyle}>
                  Recommendation
                </h3>

                <div
                  style={{
                    fontSize: "2rem",
                    fontWeight: "800",
                    color: recommendationColor
                  }}
                >

                  {hasRecommendation
                    ? recommendation
                    : "Unavailable"}

                </div>

                <div
                  style={{
                    marginTop: "0.5rem",
                    color: "#AEB8C7",
                    fontSize: "0.95rem"
                  }}
                >

                  Based on available model forecasts.

                </div>

              </div>

            </div>

          </section>

          {/* ----------------------------------------
              Auction Price History
          ---------------------------------------- */}

          <section
            style={{
              ...panelStyle,
              marginBottom: "2.5rem"
            }}
          >

            <h2 style={sectionTitleStyle}>
              Auction Price History & Forecasts
            </h2>

            <p
              style={{
                marginBottom: "1.5rem",
                fontSize: "1.05rem"
              }}
            >
              Historical lowest buyout prices and
              predictions from the three forecasting
              models.
            </p>

            {/* Responsive Forecast Chart */}

            {chartData.length > 0 ? (

              <div
                style={{
                  width: "100%",
                  height: "450px",
                  minWidth: 0
                }}
              >

                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >

                  <LineChart
                    data={chartData}
                    margin={{
                      top: 20,
                      right: 30,
                      left: 15,
                      bottom: 30
                    }}
                  >

                    <CartesianGrid
                      stroke="#344052"
                      strokeDasharray="3 3"
                    />

                    <XAxis
                      dataKey="date"
                      stroke="#AEB8C7"
                      tick={{
                        fill: "#AEB8C7",
                        fontSize: 12
                      }}
                      angle={-25}
                      textAnchor="end"
                      height={80}
                      interval="preserveStartEnd"
                    />

                    <YAxis
                      stroke="#AEB8C7"
                      tick={{
                        fill: "#AEB8C7",
                        fontSize: 12
                      }}
                      tickFormatter={formatChartAxis}
                      width={85}
                    />

                    <Tooltip
                      content={renderChartTooltip}
                    />

                    <Legend
                      verticalAlign="top"
                      height={65}
                      iconSize={18}
                      wrapperStyle={{
                        color: "#E5E7EB",
                        fontSize: "1.15rem",
                        fontWeight: "600",
                        paddingBottom: "1rem"
                      }}
                    />

                    {/* Historical Lowest Buyout */}

                    <Line
                      type="monotone"
                      dataKey="historical"
                      stroke="#FFFFFF"
                      strokeWidth={3}
                      dot={true}
                      activeDot={{ r: 8 }}
                      name="Historical Lowest Buyout"
                      connectNulls={false}
                    />

                    {/* Linear Regression */}

                    <Line
                      type="monotone"
                      dataKey="linear"
                      stroke="#3B82F6"
                      strokeWidth={2}
                      dot={true}
                      name="Linear Regression"
                      connectNulls={false}
                    />

                    {/* Random Forest */}

                    <Line
                      type="monotone"
                      dataKey="forest"
                      stroke="#22C55E"
                      strokeWidth={2}
                      dot={true}
                      name="Random Forest"
                      connectNulls={false}
                    />

                    {/* Neural Network */}

                    <Line
                      type="monotone"
                      dataKey="neural"
                      stroke="#EF4444"
                      strokeWidth={2}
                      dot={true}
                      name="Neural Network"
                      connectNulls={false}
                    />

                  </LineChart>

                </ResponsiveContainer>

              </div>

            ) : (

              <p>
                No historical or forecast data available.
              </p>

            )}

            {/* Neural Network Availability */}

            {neuralModel?.forecast?.length === 0 && (

              <div
                style={{
                  marginTop: "1.5rem",
                  padding: "1rem",
                  border: "1px solid #A77B35",
                  borderRadius: "8px",
                  background: "#101722",
                  color: "#F5C76A"
                }}
              >

                <strong>
                  Neural Network Forecast Unavailable
                </strong>

                <p
                  style={{
                    marginTop: "0.5rem"
                  }}
                >
                  Requires at least 10 historical
                  market snapshots.
                </p>

                <p>
                  Current Samples:{" "}
                  {neuralModel?.samples ?? 0}
                </p>

              </div>

            )}

          </section>

          {/* --------------------------------------
              Forecast Comparison Dashboard

              Phase 1:
              Historical Accuracy and MAPE
          -------------------------------------- */}

          <section
            style={{
              marginBottom: "2.5rem"
            }}
          >

            <h2 style={sectionTitleStyle}>
              Forecast Comparison
            </h2>

            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(min(100%, 300px), 1fr))",
                gap: "1.25rem"
              }}
            >

              {modelComparisons.map((model) => (

                <div
                  key={model.name}
                  style={{
                    ...panelStyle,
                    borderTop:
                      `4px solid ${model.color}`
                  }}
                >

                  <h3
                    style={{
                      color: model.color,
                      fontSize: "1.5rem",
                      marginBottom: "1.5rem"
                    }}
                  >
                    {model.name}
                  </h3>

                  {model.hasForecast ? (

                    <>

                      {/* Forecast Price */}

                      <div
                        style={{
                          marginBottom: "1.5rem"
                        }}
                      >

                        <div style={metricLabelStyle}>
                          Next Forecast
                        </div>
                        {/* --------------------------------------
    Prediction Interval

    Purpose:
    Display the estimated price range
    for the next forecast period.
-------------------------------------- */}

                        <div
                          style={{
                            marginBottom: "1.5rem"
                          }}
                        >

                          <div style={metricLabelStyle}>
                            90% Prediction Interval
                          </div>

                          {model.hasPredictionInterval ? (

                            <div
                              style={{
                                fontSize: "1.4rem",
                                fontWeight: "700",
                                color: model.color
                              }}
                            >
                              {formatCurrency(model.lowerBuyout)}
                              {" - "}
                              {formatCurrency(model.upperBuyout)}
                            </div>

                          ) : (

                            <div
                              style={{
                                color: "#FACC15"
                              }}
                            >
                              Insufficient calibration data
                            </div>

                          )}

                        </div>
                        <div
                          style={{
                            fontSize: "1.6rem",
                            fontWeight: "700",
                            color: "#F5C76A"
                          }}
                        >
                          {formatCurrency(
                            model.forecastPrice
                          )}
                        </div>

                      </div>

                      {/* Historical Accuracy */}

                      <div
                        style={{
                          marginBottom: "1.5rem"
                        }}
                      >

                        <div style={metricLabelStyle}>
                          Historical Accuracy
                        </div>

                        <div
                          style={{
                            fontSize: "2rem",
                            fontWeight: "800",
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

                        </div>

                      </div>

                      {/* Average Prediction Error */}

                      <div
                        style={{
                          marginBottom: "1rem"
                        }}
                      >

                        <strong>
                          Average Prediction Error:
                        </strong>

                        <div
                          style={{
                            marginTop: "0.4rem",
                            color: "#C8CDD6"
                          }}
                        >

                          {model.hasMAPE
                            ? `${model.mape.toFixed(2)}%`
                            : "Unavailable"}

                        </div>

                      </div>

                      {/* Historical Snapshots */}

                      <p style={explanationTextStyle}>

                        <strong>
                          Historical Snapshots:
                        </strong>

                        {" "}
                        {model.samples}

                      </p>

                      {/* Evaluated Snapshots */}

                      <p style={explanationTextStyle}>

                        <strong>
                          Evaluated Snapshots:
                        </strong>

                        {" "}
                        {model.testedSamples}

                      </p>

                      {/* Not Enough Data for Accuracy */}

                      {!model.hasAccuracy && (

                        <p
                          style={{
                            color: "#FACC15",
                            fontSize: "0.95rem"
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

                      <p style={explanationTextStyle}>

                        <strong>
                          Forecast:
                        </strong>

                        {" "}
                        Unavailable

                      </p>

                      <p
                        style={{
                          color: "#FACC15",
                          marginBottom: "1.5rem"
                        }}
                      >

                        {model.enoughSamples
                          ? (
                            model.data?.message ||
                            "Forecast could not be generated."
                          )
                          : "Insufficient historical market data."}

                      </p>

                      {/* Required Snapshots */}

                      <p style={explanationTextStyle}>

                        <strong>
                          Required Snapshots:
                        </strong>

                        {" "}
                        {model.minimumSamples}

                      </p>

                      {/* Current Snapshots */}

                      <p style={explanationTextStyle}>

                        <strong>
                          Current Snapshots:
                        </strong>

                        {" "}
                        {model.samples}

                      </p>

                      <p style={explanationTextStyle}>

                        <strong>
                          Historical Accuracy:
                        </strong>

                        {" "}
                        Unavailable

                      </p>

                    </>

                  )}

                </div>

              ))}

            </div>

          </section>

          {/* --------------------------------------
              Understanding Your Forecast

              Purpose:
              Explain forecasting methodology,
              model behavior, and historical
              prediction accuracy.
          -------------------------------------- */}

          <section
            style={{
              marginBottom: "2rem"
            }}
          >

            <h2 style={sectionTitleStyle}>
              Understanding Your Forecast
            </h2>

            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(min(100%, 300px), 1fr))",
                gap: "1.25rem"
              }}
            >

              {/* --------------------------------------
                  Price Forecast Explanation
              -------------------------------------- */}

              <div style={panelStyle}>

                <h3
                  style={{
                    color: "#FACC15",
                    fontSize: "1.4rem",
                    marginBottom: "1.25rem"
                  }}
                >
                  Price Forecasts
                </h3>

                <p style={explanationTextStyle}>
                  Azeroth Analytics predicts future
                  auction house prices using historical
                  lowest buyout data.
                </p>

                <p style={explanationTextStyle}>
                  Each forecasting model generates
                  seven future price estimates based
                  on previously collected market snapshots.
                </p>

                <p style={explanationTextStyle}>
                  These predictions represent potential
                  market trends rather than guaranteed
                  future prices.
                </p>

                <p style={explanationTextStyle}>
                  <strong>Expected Profit:</strong>
                  {" "}
                  Represents the difference between
                  the current lowest buyout and the
                  average next-period prediction
                  across available models.
                </p>

                <p style={explanationTextStyle}>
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

              <div style={panelStyle}>

                <h3
                  style={{
                    color: "#3B82F6",
                    fontSize: "1.4rem",
                    marginBottom: "1.25rem"
                  }}
                >
                  Forecasting Models
                </h3>

                <p style={explanationTextStyle}>
                  Azeroth Analytics uses three
                  forecasting models to analyze
                  historical market prices.
                </p>

                <p style={explanationTextStyle}>

                  <strong
                    style={{
                      color: "#3B82F6"
                    }}
                  >
                    Linear Regression:
                  </strong>

                  {" "}
                  Identifies linear price trends
                  and projects them into future periods.

                </p>

                <p style={explanationTextStyle}>

                  <strong
                    style={{
                      color: "#22C55E"
                    }}
                  >
                    Random Forest:
                  </strong>

                  {" "}
                  Uses multiple decision trees
                  to estimate prices based on
                  historical market observations.

                </p>

                <p style={explanationTextStyle}>

                  <strong
                    style={{
                      color: "#EF4444"
                    }}
                  >
                    Neural Network:
                  </strong>

                  {" "}
                  Learns patterns from historical
                  prices using interconnected
                  computational layers.

                </p>

                <p style={explanationTextStyle}>
                  The Neural Network requires at least
                  10 historical snapshots to generate
                  predictions.
                </p>

                <p style={explanationTextStyle}>
                  Its training data is normalized
                  to improve numerical stability,
                  while forecast results are returned
                  in their original copper values.
                </p>

                <p style={explanationTextStyle}>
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

              <div style={panelStyle}>

                <h3
                  style={{
                    color: "#22C55E",
                    fontSize: "1.4rem",
                    marginBottom: "1.25rem"
                  }}
                >
                  Historical Accuracy
                </h3>

                <p style={explanationTextStyle}>
                  Historical Accuracy measures how
                  closely a forecasting model
                  predicted previously observed
                  market prices.
                </p>

                <p style={explanationTextStyle}>
                  Models are trained using earlier
                  historical snapshots and evaluated
                  against more recent snapshots
                  excluded from their training data.
                </p>

                <p style={explanationTextStyle}>

                  <strong>
                    Mean Absolute Percentage Error (MAPE):
                  </strong>

                  {" "}
                  Measures the average percentage
                  difference between predicted
                  and actual market prices.

                </p>

                <p style={explanationTextStyle}>
                  <strong>
                    90% Prediction Interval:
                  </strong>
                  {" "}
                  Represents an estimated range of future
                  lowest buyout prices based on historical
                  forecasting errors.
                </p>

                <p style={explanationTextStyle}>
                  A properly calibrated 90% prediction
                  interval aims to contain the actual
                  future price approximately 90% of the
                  time across repeated predictions.
                  It does not guarantee that any single
                  prediction will fall within the range.
                </p>

                <p style={explanationTextStyle}>
                  <strong>
                    Understanding Uncertainty:
                  </strong>
                  {" "}
                  Wider prediction intervals indicate
                  greater uncertainty, while narrower
                  intervals indicate more precise
                  predictions. Intervals may be unavailable
                  when insufficient historical data exists.
                </p>

                <p style={explanationTextStyle}>
                  <strong>
                    Historical Accuracy Formula:
                  </strong>
                </p>

                <p
                  style={{
                    fontSize: "1.2rem",
                    fontWeight: "700",
                    color: "#22C55E",
                    marginBottom: "1rem"
                  }}
                >
                  Accuracy = max(0, 100% - MAPE)
                </p>

                <p style={explanationTextStyle}>
                  Lower prediction errors produce
                  higher historical accuracy scores.
                </p>

                <p style={explanationTextStyle}>

                  <strong>
                    Evaluated Snapshots:
                  </strong>

                  {" "}
                  Represents the number of historical
                  prices used to evaluate model
                  performance.

                </p>

                <p style={explanationTextStyle}>
                  Actual prices of zero are excluded
                  from percentage-error calculations.
                  Accuracy may be unavailable when
                  insufficient evaluation data exists.
                </p>

                <p style={explanationTextStyle}>
                  <strong>Important:</strong>
                  {" "}
                  Historical Accuracy is a
                  retrospective performance score,
                  not a statistical confidence level
                  or guarantee of future accuracy.
                </p>

              </div>

            </div>

          </section>

        </>

      )}

    </div>

  );

}

export default AuctionAnalysis;