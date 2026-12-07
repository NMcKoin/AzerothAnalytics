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

  const loadAuctionData =
    async () => {

      try {

        const historyResponse =
          await axios.get(
            `http://127.0.0.1:8000/auction-history/${itemId}`
          );

        setAuctionHistory(
          historyResponse.data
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

        console.error(
          error
        );

      }

    };

  console.log("Auction History:", auctionHistory);
  const chartData =
    auctionHistory.map(
      (record, index) => ({

        sample:
          index + 1,

        buyout:
          record.buyout / 10000

      })
    );

  const currentPrice =
    auctionHistory.length > 0
      ? auctionHistory[
        auctionHistory.length - 1
      ].buyout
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
          dataKey="buyout"
          stroke="#3B82F6"
        />

      </LineChart>

    </div>

  );

}

export default AuctionAnalysis;