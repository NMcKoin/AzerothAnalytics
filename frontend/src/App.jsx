import { useState } from "react";
import axios from "axios";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from "recharts";

function App() {
  const [searchTerm, setSearchTerm] = useState("");
  const [item, setItem] = useState(null);
  const [message, setMessage] = useState("");
  const [history, setHistory] = useState([]);

  const handleSearch = async () => {
    try {
      const response = await axios.get(
        `http://127.0.0.1:8000/search/${searchTerm}`
      );

      if (response.data.message) {
        setMessage(response.data.message);
        setItem(null);
      } else {
        setItem(response.data);
        setMessage("");

        const historyResponse = await axios.get(
          `http://127.0.0.1:8000/history/${searchTerm}`
        );

        setHistory(historyResponse.data);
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

      <input
        type="text"
        placeholder="Search Item"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
      />

      <button onClick={handleSearch}>
        Search
      </button>

      {message && (
        <p>{message}</p>
      )}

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
    </div>
  );
}

export default App;
