// React state management
import { useState } from "react";
// Handles HTTP requests to the backend
import axios from "axios";
// Component library for rendering charts
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from "recharts";

function App() {
  // Stores user input for item search
  const [searchTerm, setSearchTerm] = useState("");
  // Stores selected item data retrieved from the backend
  const [item, setItem] = useState(null);
  // Stores search errors and status messages
  const [message, setMessage] = useState("");
  // Stores historical price data for charting
  const [history, setHistory] = useState([]);
  // Stores predicted price data for the searched item
  const [prediction, setPrediction] =
    useState(null);

  // Executes when the user clicks the search button
  const handleSearch = async () => {
    try {
      // Fetches item data from the backend based on the search term
      const response = await axios.get(
        `http://127.0.0.1:8000/search/${searchTerm}`
      );

      // Handle item not found or other messages from the backend
      if (response.data.message) {
        setMessage(response.data.message);
        setItem(null);
      }
      // If the item is found, update the state with the item data
      else {
        setItem(response.data);
        setMessage("");
        // Fetch historical price data for the item
        const historyResponse = await axios.get(
          `http://127.0.0.1:8000/history/${searchTerm}`
        );

        setHistory(historyResponse.data);

        // Fetch predicted price data for the item
        const predictionResponse = await axios.get(
          `http://127.0.0.1:8000/prediction/${searchTerm}`
        );

        setPrediction(predictionResponse.data);
      }
    } catch (error) {
      console.error(error);
      setMessage("Search failed");
      setItem(null);
    }
  };

  return (
    <div style={{ padding: "2rem" }}>
      <h1>Azeroth Analytics</h1>

      {/* User search controls */}
      <input
        type="text"
        placeholder="Search Item"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
      />

      <button onClick={handleSearch}>
        Search
      </button>

      {/* Status messages */}
      {message && (
        <p>{message}</p>
      )}

      {/* Selected item information */}
      {item && (
        <div
          style={{
            border: "1px solid gray",
            padding: "1rem",
            marginTop: "1rem",
            width: "300px"
          }}
        >
          <h2>{item.name}</h2>
          <p>Current Price: {item.current_price}g</p>
        </div>
      )}

      {/* Historical pricing visualization */}
      {history.length > 0 && (
        <div style={{ marginTop: "2rem" }}>
          <h2>Price History</h2>

          <LineChart
            width={600}
            height={300}
            data={history}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="day" />
            <YAxis />
            <Tooltip />
            <Line
              type="monotone"
              dataKey="price"
              stroke="#D4AF37"
            />
          </LineChart>
        </div>
      )}

      {/* generated price forecast */}
      {prediction && (
        <div style={{ marginTop: "2rem" }}>
          <h2>Predicted Price</h2>
          <p>{prediction.predicted_price}g</p>
        </div>
      )}
    </div>
  );
}

export default App;
