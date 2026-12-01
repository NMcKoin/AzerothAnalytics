import { useEffect, useState } from "react";
import axios from "axios";

function App() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    axios
      .get("http://127.0.0.1:8000/items")
      .then((response) => {
        setItems(response.data);
      })
      .catch((error) => {
        console.error(error);
      });
  }, []);

  return (
    <div style={{ padding: "2rem" }}>
      <h1>Azeroth Analytics</h1>

      <h2>Stored Items</h2>

      {items.map((item) => (
        <div
          key={item.id}
          style={{
            border: "1px solid gray",
            padding: "1rem",
            marginBottom: "1rem",
          }}
        >
          <h3>{item.name}</h3>
          <p>Current Price: {item.current_price}g</p>
        </div>
      ))}
    </div>
  );
}

export default App;
