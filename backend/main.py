
# Initialize FastAPI app = uvicorn main:app --reload
# Initialize React app = npm run dev
from fastapi import FastAPI
from sqlalchemy.orm import Session
from fastapi.middleware.cors import CORSMiddleware
from sklearn.linear_model import LinearRegression
import numpy as np
from datetime import datetime
from collections import defaultdict

from database import SessionLocal, engine, Base
from models import Item, PriceHistory, CommodityPrice, AuctionListing, MarketSnapshot
from blizzard import (
get_item,
search_items,
get_item_name,
get_item_media,
get_rulesets,
get_forever_pvp,
get_forever_auctions,
get_forever_auction_house,
get_all_forever_auctions
)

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

@app.get("/blizzard/search/{search_term}")
def blizzard_search(search_term: str):

    #debugging statement to check if the search data is being retrieved correctly
    print(f"Request received: {search_term}")
    return search_items(search_term)



@app.get("/collect-commodities")
def collect_commodities():
    db = SessionLocal()

    auctions = get_commodities()
    count = 0
    print(
    f"[{datetime.utcnow()}] Starting commodity collection..."
    )

    
    for auction in auctions["auctions"]:

        snapshot = CommodityPrice(

            item_id=auction["item"]["id"],

            timestamp=datetime.utcnow(),

            price=auction["unit_price"],

            quantity=auction["quantity"]
        )

        db.add(snapshot)

        count += 1

    db.commit()
    print(
    f"[{datetime.utcnow()}] Saved {count} commodity records"
        )
    db.close()

    return {
        "message": "Commodity snapshot collected",
        "records_saved": count
    }

@app.get("/commodity-count")
def commodity_count():
    db = SessionLocal()
    count = db.query(
        CommodityPrice
    ).count()
    db.close()
    return {
        "records": count
    }

@app.get("/auction-count")
def auction_count():
    db = SessionLocal()
    count = (
        db.query(
            AuctionListing
        )
        .count()
    )
    db.close()
    return {
        "records": count
    }

@app.get("/latest-commodities")
def latest_commodities():

    db = SessionLocal()

    records = (
        db.query(CommodityPrice)
        .limit(20)
        .all()
    )

    db.close()

    return [
        {
            "item_id": r.item_id,
            "price": r.price,
            "quantity": r.quantity,
            "timestamp": r.timestamp
        }
        for r in records
    ]

@app.get("/commodity/{item_id}")
def get_commodity_history(item_id: int):

    db = SessionLocal()

    records = (
        db.query(CommodityPrice)
        .filter(
            CommodityPrice.item_id == item_id
        )
        .order_by(
            CommodityPrice.timestamp
        )
        .all()
    )

    db.close()

    return [
        {
            "timestamp": r.timestamp,
            "price": r.price,
            "quantity": r.quantity
        }
        for r in records
    ]

@app.get("/latest-auctions")
def latest_auctions():

    db = SessionLocal()

    records = (
        db.query(
            AuctionListing
        )
        .limit(20)
        .all()
    )

    db.close()

    return [
        {
            "auction_id":
                r.auction_id,

            "item_id":
                r.item_id,

            "buyout":
                r.buyout,

            "quantity":
                r.quantity
        }
        for r in records
    ]




@app.get("/collect-auctions")
def collect_auctions():

    db = SessionLocal()

    db.query(
        AuctionListing
    ).delete()

    db.commit()

    auctions = get_all_forever_auctions()

    market_data = defaultdict(list)

    count = 0

    for auction in auctions["auctions"]:

        try:

            listing = AuctionListing(
                auction_id=auction["id"],
                item_id=auction["item"]["id"],
                buyout=auction.get("buyout"),
                quantity=auction.get(
                    "quantity",
                    1
                ),
                timestamp=datetime.utcnow()
            )

            db.add(listing)

            if auction.get("buyout"):

                market_data[
                    auction["item"]["id"]
                ].append(
                    auction["buyout"]
                )

            count += 1

        except Exception as e:

            print(
                f"Auction Error: {e}"
            )

    # SNAPSHOTS GO HERE
    for item_id, prices in market_data.items():

        snapshot = MarketSnapshot(

            item_id=item_id,

            timestamp=datetime.utcnow(),

            lowest_buyout=min(prices),

            average_buyout=
                sum(prices)
                / len(prices),

            highest_buyout=max(prices),

            listing_count=len(prices)

        )

        db.add(snapshot)

    db.commit()

    db.close()

    return {
        "message":
            "Forever PvP auction snapshot collected",

        "records_saved":
            count,

        "snapshots_created":
            len(market_data)
    }

# Debugging endpoint to sample commodity records
@app.get("/sample-commodities")
def sample_commodities():

    db = SessionLocal()

    records = (
        db.query(CommodityPrice)
        .limit(20)
        .all()
    )

    db.close()

    return [
        {
            "item_id": r.item_id,
            "price": r.price,
            "quantity": r.quantity
        }
        for r in records
    ]

@app.get("/item-name/{item_id}")
def item_name(item_id: int):

    data = get_item_name(item_id)

    return {
        "id": data["id"],
        "name": data["name"]
    }
    

@app.get("/commodity-info/{item_id}")
def commodity_info(item_id: int):

    data = get_item_name(item_id)

    return {
        "id": data["id"],
        "name": data["name"],
        "quality": data["quality"]["name"],
        "level": data["level"],
        "item_class": data["item_class"]["name"]
    }

@app.get("/tracked-commodities")
def tracked_commodities():

    db = SessionLocal()

    ids = (
        db.query(
            CommodityPrice.item_id
        )
        .distinct()
        .limit(50)
        .all()
    )

    db.close()

    results = []

    for item in ids:

        try:

            item_data = get_item_name(
                item.item_id
            )

            results.append(
                {
                    "id": item.item_id,
                    "name": item_data["name"]
                }
            )

        except:

            pass

    return results

@app.get("/commodity-prediction/{item_id}")
def commodity_prediction(item_id: int):

    db = SessionLocal()

    records = (
        db.query(CommodityPrice)
        .filter(
            CommodityPrice.item_id == item_id
        )
        .order_by(
            CommodityPrice.timestamp
        )
        .all()
    )

    db.close()

    if len(records) < 2:
        return {
            "forecast": []
        }

    x = np.array(
        range(len(records))
    ).reshape(-1, 1)

    y = np.array([
        record.price
        for record in records
    ])

    model = LinearRegression()

    model.fit(x, y)

    future_days = np.array(
        range(
            len(records),
            len(records) + 7
        )
    ).reshape(-1, 1)

    predictions = model.predict(
        future_days
    )

    forecast = []

    for i, price in enumerate(predictions):

        forecast.append(
            {
                "sample":
                    len(records)
                    + i + 1,

                "price":
                    round(float(price), 2)
            }
        )

    return {
        "forecast": forecast
    }

@app.get("/auction-history/{item_id}")
def auction_history(
    item_id: int
):

    db = SessionLocal()

    records = (
        db.query(
            AuctionListing
        )
        .filter(
            AuctionListing.item_id
            == item_id
        )
        .order_by(
            AuctionListing.timestamp
        )
        .all()
    )

    db.close()

    return [
        {
            "buyout":
                r.buyout,

            "quantity":
                r.quantity,

            "timestamp":
                r.timestamp
        }
        for r in records
    ]

@app.get("/auction-market/{item_id}")
def auction_market(item_id: int):

    db = SessionLocal()

    records = (
        db.query(AuctionListing)
        .filter(
            AuctionListing.item_id
            == item_id
        )
        .all()
    )

    db.close()

    if not records:

        return {
            "message":
                "No auction data"
        }

    prices = [
        r.buyout
        for r in records
        if r.buyout
    ]

    return {

        "lowest_buyout":
            min(prices),

        "average_buyout":
            sum(prices)
            / len(prices),

        "highest_buyout":
            max(prices),

        "listing_count":
            len(prices)

    }

@app.get("/tracked-auctions")
def tracked_auctions():

    db = SessionLocal()

    ids = (
        db.query(
            AuctionListing.item_id
        )
        .distinct()
        .limit(50)
        .all()
    )

    db.close()

    results = []

    for item in ids:

        try:

            item_data = get_item_name(
                    item.item_id
                )

            results.append({

                "id":
                    item.item_id,

                "name":
                    item_data["name"]

            })

        except:

            pass

    return results

@app.get("/collector-status")
def collector_status():

    db = SessionLocal()

    latest = (
        db.query(CommodityPrice)
        .order_by(
            CommodityPrice.timestamp.desc()
        )
        .first()
    )

    db.close()

    if latest is None:
        return {
            "status": "No data collected"
        }

    return {
        "last_collection":
            latest.timestamp,
        "item_id":
            latest.item_id
    }

@app.get("/item-media/{item_id}")
def item_media(item_id: int):

    return get_item_media(
        item_id
    )


# Determine if an item is a commodity or an auction listing
@app.get("/item-market-type/{item_id}")
def item_market_type(
    item_id: int
):

    db = SessionLocal()

    commodity_exists = (
        db.query(
            CommodityPrice
        )
        .filter(
            CommodityPrice.item_id
            == item_id
        )
        .first()
    )

    if commodity_exists:

        db.close()

        return {
            "type":
                "commodity"
        }

    auction_exists = (
        db.query(
            AuctionListing
        )
        .filter(
            AuctionListing.item_id
            == item_id
        )
        .first()
    )

    db.close()

    if auction_exists:

        return {
            "type":
                "auction"
        }

    return {
        "type":
            "unknown"
    }

@app.get("/clear-auctions")
def clear_auctions():

    db = SessionLocal()

    db.query(
        AuctionListing
    ).delete()

    db.commit()

    db.close()

    return {
        "message":
            "Auction table cleared"
    }

@app.get("/rulesets")
def rulesets():

    return get_rulesets()

@app.get("/forever-pvp")
def forever_pvp():

    return get_forever_pvp()

@app.get("/forever-auctions")
def forever_auctions():

    data = get_forever_auctions()

    return data

@app.get(
    "/forever-auction-house/{auction_house_id}"
)
def forever_auction_house(
    auction_house_id: int
):

    return get_forever_auction_house(
        auction_house_id
    )

@app.get("/forever-count")
def forever_count():

    auctions = get_forever_auction_house(
        110
    )

    return {
        "records":
            len(
                auctions["auctions"]
            )
    }

@app.get("/snapshot-count")
def snapshot_count():

    db = SessionLocal()

    count = (
        db.query(
            MarketSnapshot
        ).count()
    )

    db.close()

    return {
        "records": count
    }

@app.get("/market-history/{item_id}")
def market_history(item_id: int):

    db = SessionLocal()

    data = (
        db.query(MarketSnapshot)
        .filter(
            MarketSnapshot.item_id
            == item_id
        )
        .all()
    )

    db.close()

    return [
        {
            "timestamp":
                row.timestamp,

            "average_buyout":
                row.average_buyout,

            "lowest_buyout":
                row.lowest_buyout,

            "highest_buyout":
                row.highest_buyout,

            "listing_count":
                row.listing_count
        }
        for row in data
    ]

@app.get("/clear-snapshots")
def clear_snapshots():

    db = SessionLocal()

    db.query(
        MarketSnapshot
    ).delete()

    db.commit()

    db.close()

    return {
        "message":
            "Snapshots cleared"
    }
