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
  Tooltip
} from "recharts";

function AuctionAnalysis() {

  const { itemId } = useParams();

  const navigate = useNavigate();

  const [auctionHistory,
    setAuctionHistory] =
    useState([]);

  const [auctionInfo,
    setAuctionInfo] =
    useState(null);

  const [itemImage,
    setItemImage] =
    useState(null);

  useEffect(() => {

    loadAuctionData();

  }, []);

  const [forecast,
    setForecast] =
    useState([]);



  const loadAuctionData =
    async () => {

      try {

        const historyResponse =
          await axios.get(
            `http://127.0.0.1:8000/market-history/${itemId}`
          );

        setAuctionHistory(
          historyResponse.data
        );

        const forecastResponse =
          await axios.get(
            `http://127.0.0.1:8000/market-prediction/${itemId}`
          );

        setForecast(
          forecastResponse.data.forecast || []
        );

        const infoResponse =
          await axios.get(
            `http://127.0.0.1:8000/item-name/${itemId}`
          );

        setAuctionInfo(
          infoResponse.data
        );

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

        console.error(error);

      }

    };

  const chartData = [

    ...auctionHistory.map(
      (record, index) => ({
        sample: index + 1,
        average: record.average_buyout / 10000,
        lowest: record.lowest_buyout / 10000,
        highest: record.highest_buyout / 10000,
        forecast: null
      })
    ),

    ...forecast.map(
      (record, index) => ({
        sample:
          auctionHistory.length +
          index + 1,

        average: null,
        lowest: null,
        highest: null,

        forecast:
          record.predicted_buyout / 10000
      })
    )

  ];

  console.log(
    chartData.slice(-10)
  );
  console.log("Chart Data:", chartData);
  console.log("Forecast:", forecast);

  const currentPrice =
    auctionHistory.length > 0
      ? auctionHistory[
        auctionHistory.length - 1
      ].average_buyout
      : null;

  const nextForecast =
    forecast.length > 0
      ? forecast[0]
        .predicted_buyout
      : null;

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
          marginBottom:
            "2rem"
        }}
      >

        <div
          style={{
            border:
              "1px solid gray",
            padding: "1rem",
            borderRadius:
              "8px",
            minWidth:
              "200px"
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

        <div
          style={{
            border: "1px solid gray",
            padding: "1rem",
            borderRadius: "8px",
            minWidth: "200px"
          }}
        >
          <h3>
            Next Forecast
          </h3>

          <p>
            {nextForecast
              ? formatCurrency(
                nextForecast
              )
              : "Not Available"}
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
          dataKey="sample"
        />

        <YAxis />

        <Tooltip
          formatter={(value) =>
            formatCurrency(
              Math.round(
                value * 10000
              )
            )
          }
        />

        <Line
          type="monotone"
          dataKey="lowest"
          stroke="#EF4444"
          name="Lowest"
        />


        <Line
          type="monotone"
          dataKey="average"
          stroke="#3B82F6"
          name="Average"
        />


        <Line
          type="monotone"
          dataKey="forecast"
          stroke="#F59E0B"
          strokeWidth={3}
          dot={true}
          name="Forecast"
        />

      </LineChart>

    </div>

  );

}

export default AuctionAnalysis;