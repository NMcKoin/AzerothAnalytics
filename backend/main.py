
# Initialize FastAPI app = uvicorn main:app --reload
# Initialize React app = npm run dev
from fastapi import FastAPI
from sqlalchemy.orm import Session
from fastapi.middleware.cors import CORSMiddleware
from sklearn.linear_model import LinearRegression
import numpy as np

from database import SessionLocal, engine, Base
from models import Item, PriceHistory
from blizzard import get_item

# Create database tables if they don't exist
Base.metadata.create_all(bind=engine)
#initialize FastAPI app
app = FastAPI()

# CORS middleware configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Verify backend is running
@app.get("/")
def root():
    return {"status": "Azeroth Analytics Running"}

# Get all items currently in the database
@app.get("/items")
def get_items():

    db: Session = SessionLocal()

    items = db.query(Item).all()

    results = []

    for item in items:
        results.append(
            {
                "id": item.id,
                "name": item.name,
                "current_price": item.current_price
            }
        )

    db.close()

    return results

# Search for an item by name (case-insensitive)
@app.get("/search/{item_name}")
def search_item(item_name: str):

    db: Session = SessionLocal()

    item = (
        db.query(Item)
        .filter(Item.name.ilike(f"%{item_name}%"))
        .first()
    )

    db.close()

    if item:
        return {
            "id": item.id,
            "name": item.name,
            "current_price": item.current_price
        }

    return {"message": "Item not found"}

# Get the price history for a specific item by name
@app.get("/history/{item_name}")
def get_history(item_name: str):

    db = SessionLocal()

    history = (
        db.query(PriceHistory)
        .filter(
            PriceHistory.item_name.ilike(
                f"%{item_name}%"
            )
        )
        .all()
    )

    db.close()

    return [
        {
            "day": row.day,
            "price": row.price
        }
        for row in history
    ]

# Predict future prices for a specific item using linear regression
@app.get("/prediction/{item_name}")
def predict_price(item_name: str):

    db = SessionLocal()

    # Get the price history for the specified item
    history = (
        db.query(PriceHistory)
        .filter(
            PriceHistory.item_name.ilike(
                f"%{item_name}%"
            )
        )
        .order_by(PriceHistory.day)
        .all()
    )

    db.close()

    # Model requires at least 2 data points to make predictions
    if len(history) < 2:
        return {
            "message": "Not enough data"
        }

    # Day values become input features
    x = np.array(
        [row.day for row in history]
    ).reshape(-1, 1)

    # Price values become target outputs
    y = np.array(
        [row.price for row in history]
    )

    # Create and train linear regression model
    model = LinearRegression()

    model.fit(x, y)

    # Store future prediction results
    forecast = []

    # Determine the last available day in the dataset
    last_day = len(history)

    # Generate predictions for the next 7 days
    for day in range(
        last_day + 1,
        last_day + 8
    ):

        prediction = model.predict(
            np.array([[day]])
        )

        forecast.append(
            {
                "day": day,
                "price": round(
                    float(prediction[0]),
                    2
                )
            }
        )

    # Return forecasted prices to the frontend
    return {
        "forecast": forecast
    }

@app.get("/blizzard/{item_id}")
def blizzard_item(item_id: int):

    #debugging statement to check if the item data is being retrieved correctly
    print(f"Request received: {item_id}")
    return get_item(item_id)