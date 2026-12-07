import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import "../App.css";
import "../index.css";
import axios from "axios";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from "recharts";

function CommodityAnalysis() {
  console.log(
    "CommodityAnalysis Loaded"
  );

  const { itemId } = useParams();

  const navigate = useNavigate();

  const [forecast, setForecast] = useState([]);

  const [itemImage, setItemImage] = useState(null);


  console.log(
    "Item ID:",
    itemId
  );
  const [commodityHistory,
    setCommodityHistory] =
    useState([]);

  const [commodityInfo,
    setCommodityInfo] =
    useState(null);

  // Converts WoW copper into
  // Gold Silver Copper format
  const formatCurrency = (
    copper
  ) => {

    const gold =
      Math.floor(
        copper / 10000
      );

    const silver =
      Math.floor(
        (copper % 10000) / 100
      );

    const copperRemaining =
      copper % 100;

    return (
      `${gold}g `
      + `${silver}s `
      + `${copperRemaining}c`
    );

  };
  useEffect(() => {

    loadCommodityData();

  }, []);

  const loadCommodityData =
    async () => {

      try {
        // Fetch item media for the icon
        const mediaResponse =
          await axios.get(
            `http://127.0.0.1:8000/item-media/${itemId}`
          );

        const iconAsset =
          mediaResponse.data.assets.find(
            asset => asset.key === "icon"
          );

        setItemImage(
          iconAsset.value
        );

        // Historical market data
        const historyResponse =
          await axios.get(
            `http://127.0.0.1:8000/commodity/${itemId}`
          );

        setCommodityHistory(
          historyResponse.data
        );

        // Item details
        const infoResponse =
          await axios.get(
            `http://127.0.0.1:8000/item-name/${itemId}`
          );

        setCommodityInfo(
          infoResponse.data
        );

        const forecastResponse =
          await axios.get(
            `http://127.0.0.1:8000/commodity-prediction/${itemId}`
          );

        setForecast(
          forecastResponse.data.forecast
        );

      } catch (error) {

        console.error(error);

      }

    };

  const chartData = [];

  // Historical data
  commodityHistory.forEach(
    (record, index) => {

      chartData.push({

        sample: index + 1,

        history:
          record.price / 10000,

        forecast: null

      });

    }
  );

  // Forecast data
  forecast.forEach(
    (record) => {

      chartData.push({

        sample:
          record.sample,

        history: null,

        forecast:
          record.price / 10000

      });

    }
  );

  // Get the current price from the last historical record
  const currentPrice =
    commodityHistory.length > 0
      ? commodityHistory[
        commodityHistory.length - 1
      ].price
      : null;

  // Find the highest forecasted price
  const highestForecast =
    forecast.length > 0
      ? Math.max(
        ...forecast.map(
          item => item.price
        )
      )
      : null;

  const expectedGain =
    currentPrice &&
      highestForecast
      ? (
        (
          highestForecast -
          currentPrice
        ) /
        currentPrice *
        100
      ).toFixed(2)
      : null;

  const recommendation =
    expectedGain > 5
      ? "BUY"
      : expectedGain < -5
        ? "SELL"
        : "HOLD";

  const recommendationColor =
    recommendation === "BUY"
      ? "#22C55E"
      : recommendation === "SELL"
        ? "#EF4444"
        : "#FACC15";




  console.log("Commodity History:", commodityHistory);
  console.log("Chart Data:", chartData);
  return (

    <div
      style={{
        padding: "2rem"
      }}
    >

      <h1>
        Commodity Analysis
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

      {/* Item Information Card */}

      {commodityInfo && (

        <div
          style={{
            border: "1px solid gray",
            padding: "1rem",
            marginBottom: "2rem"
          }}
        >

          {/* Item Header Section */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "1rem"
            }}
          >

            {/* Item Icon */}
            {itemImage && (

              <img
                src={itemImage}
                alt={commodityInfo.name}
                style={{
                  width: "64px",
                  height: "64px"
                }}
              />

            )}

            {/* Item Name & Details */}
            <div>

              <h2>
                {commodityInfo.name}
              </h2>

              <p>
                Item ID:
                {" "}
                {commodityInfo.id}
              </p>

            </div>

          </div>

        </div>

      )}

      <div
        style={{
          display: "flex",
          gap: "1rem",
          marginBottom: "2rem"
        }}
      >

        <div
          style={{
            border: "1px solid gray",
            padding: "1rem",
            borderRadius: "8px",
            minWidth: "200px"
          }}
        >

          <h3>
            Current Price
          </h3>

          <p>
            {currentPrice
              ? formatCurrency(
                currentPrice
              )
              : "Loading..."}
          </p>

        </div>

        <div
          style={{
            border: "1px solid gray",
            padding: "1rem",
            borderRadius: "8px",
            minWidth: "200px"
          }}
        >

          <h3>
            Highest Forecast
          </h3>

          <p>
            {highestForecast
              ? formatCurrency(
                highestForecast
              )
              : "Loading..."}
          </p>

        </div>
        <div
          style={{
            border: "1px solid gray",
            padding: "1rem",
            borderRadius: "8px",
            minWidth: "200px"
          }}
        >

          <h3>
            Expected Gain
          </h3>

          <p>
            {expectedGain
              ? `${expectedGain}%`
              : "Loading..."}
          </p>

        </div>

      </div>

      <div
        style={{
          marginTop: "2rem"
        }}
      >

        <h2>
          Price Charting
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
            dataKey="sample"
          />

          <YAxis />

          <Tooltip />

          <Line
            type="monotone"
            dataKey="history"
            stroke="#22C55E"
            name="Historical Price"
          />

          <Line
            type="monotone"
            dataKey="forecast"
            stroke="#3B82F6"
            strokeDasharray="8 6"
            name="Forecasted Price"
          />

        </LineChart>

      </div>
      <div
        style={{
          border: `2px solid ${recommendationColor}`,
          padding: "1rem",
          borderRadius: "8px",
          minWidth: "200px"
        }}
      >
        <h3>
          Recommendation
        </h3>

        <p>
          {recommendation}
        </p>
      </div>

    </div>

  );

}

export default CommodityAnalysis;