# Initialize FastAPI app = uvicorn main:app --reload
# Initialize React app = npm run dev
from fastapi import FastAPI
from sqlalchemy.orm import Session
from fastapi.middleware.cors import CORSMiddleware
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor
from sklearn.neural_network import MLPRegressor
import numpy as np
import random
from datetime import datetime
from collections import defaultdict

from database import SessionLocal, engine, Base
from models import (
    AuctionListing,
    MarketSnapshot,
    ItemMetadata
)
from blizzard import (
get_item,
search_items,
get_item_name,
get_item_media,
get_rulesets,
get_forever_pvp,
get_forever_auctions,
get_forever_auction_house,
get_all_forever_auctions,
get_forever_commodities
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


# Retrieves detailed item info from the blizzard API
@app.get("/blizzard/{item_id}")
def blizzard_item(item_id: int):

    #debugging statement to check if the item data is being retrieved correctly
    print(f"Request received: {item_id}")
    return get_item(item_id)

# Searches Blizzard item data using text query
@app.get("/blizzard/search/{search_term}")
def blizzard_search(search_term: str):

    #debugging statement to check if the search data is being retrieved correctly
    print(f"Request received: {search_term}")
    return search_items(search_term)


# Returns the total number of auction records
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


# Returns a sample of recently collected auction data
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



# Collect Auction Snapshot
# Purpose:
# Downloads all auction and commodity data from
# the Forever realm and stores it locally.
# Also generates market snapshots used for:
# - Market Explorer
# - Historical Charts
# - Price Forecasting
# Used By:
# Data collection process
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
    unit_price_count = 0
    buyout_count = 0
 
    # Prevent duplicate auction IDs
    seen_auctions = set()
 
    for auction in auctions["auctions"]:
 
        auction_id = auction["id"]
 
        if auction_id in seen_auctions:
            continue
 
        seen_auctions.add(
            auction_id
        )
 
        try:
 
            if auction.get("buyout"):
                buyout_count += 1
 
            if auction.get("unit_price"):
                unit_price_count += 1
 
            # Normalize auction and commodity pricing
            price = (
                auction.get("buyout")
                or auction.get("unit_price")
            )
 
            listing = AuctionListing(
 
                auction_id=auction_id,
 
                item_id=auction["item"]["id"],
 
                buyout=price,
 
                quantity=auction.get(
                    "quantity",
                    1
                ),
 
                timestamp=datetime.utcnow()
 
            )
 
            db.add(
                listing
            )
 
            if price:
 
                market_data[
                    auction["item"]["id"]
                ].append(
                    price
                )
 
            count += 1
 
        except Exception as e:
 
            print(
                f"Auction Error: {e}"
            )
 
    # Create market snapshots
 
    for item_id, prices in market_data.items():
 
        snapshot = MarketSnapshot(
 
            item_id=item_id,
 
            timestamp=datetime.utcnow(),
 
            lowest_buyout=min(
                prices
            ),
 
            average_buyout=
                sum(prices)
                / len(prices),
 
            highest_buyout=max(
                prices
            ),
 
            listing_count=len(
                prices
            )
 
        )
 
        db.add(
            snapshot
        )
 
    db.commit()
 
    db.close()
 
    return {
 
        "message":
            "Forever PvP auction snapshot collected",
 
        "records_saved":
            count,
 
        "snapshots_created":
            len(
                market_data
            ),
 
        "buyout_records":
            buyout_count,
 
        "unit_price_records":
            unit_price_count
 
    }

    

# Returns historical auction listings for a specific item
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

# Calculates the lowest, average, and highest price and listing volume for a specific item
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

# Returns a sample list of tracked auction items currently stored in the database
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

# Debugging endpoint to check the status of the collector
@app.get("/collector-status")
def collector_status():

    db = SessionLocal()

    latest = (
        db.query(MarketSnapshot)
        .order_by(
            MarketSnapshot.timestamp.desc()
        )
        .first()
    )

    db.close()

    if latest is None:

        return {
            "status":
                "No market snapshots collected"
        }

    return {

        "last_collection":
            latest.timestamp,

        "item_id":
            latest.item_id,

        "lowest_buyout":
            latest.lowest_buyout,

        "average_buyout":
            latest.average_buyout,

        "highest_buyout":
            latest.highest_buyout,

        "listing_count":
            latest.listing_count

    }

# Debugging endpoint to check system status
@app.get("/system-status")
def system_status():

    db = SessionLocal()

    auction_count = (
        db.query(
            AuctionListing
        ).count()
    )

    snapshot_count = (
        db.query(
            MarketSnapshot
        ).count()
    )

    latest = (
        db.query(
            MarketSnapshot
        )
        .order_by(
            MarketSnapshot.timestamp.desc()
        )
        .first()
    )

    db.close()

    return {

        "auction_records":
            auction_count,

        "snapshot_records":
            snapshot_count,

        "last_snapshot":
            latest.timestamp
            if latest
            else None

    }

# --------------------------------------------------
# Item Media Lookup
#
# Purpose:
# Returns cached item icon metadata.
#
# Used By:
# Auction Analysis
# Market Explorer
# --------------------------------------------------
@app.get("/item-media/{item_id}")
def item_media(item_id: int):

    db = SessionLocal()

    metadata = (
        db.query(ItemMetadata)
        .filter(
            ItemMetadata.item_id
            == item_id
        )
        .first()
    )

    db.close()

    if metadata and metadata.item_icon:

        return {

            "assets": [

                {

                    "key":
                        "icon",

                    "value":
                        metadata.item_icon

                }

            ]

        }

    return {

        "assets": []

    }

# --------------------------------------------------
# Item Name Lookup
#
# Purpose:
# Returns cached item metadata if available.
#
# Falls back to a generic placeholder when
# metadata has not been cached yet.
# --------------------------------------------------
@app.get("/item-name/{item_id}")
def item_name(item_id: int):

    db = SessionLocal()

    metadata = (
        db.query(ItemMetadata)
        .filter(
            ItemMetadata.item_id
            == item_id
        )
        .first()
    )

    db.close()

    if metadata:

        return {

            "id":
                metadata.item_id,

            "name":
                metadata.item_name

        }

    return {

        "id":
            item_id,

        "name":
            f"Item {item_id}"

    }

# Market Type Check, - This may be ready to be removed
@app.get("/item-market-type/{item_id}")
def item_market_type(item_id: int):

    db = SessionLocal()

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

# Clears ALL auction records from the database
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

# Returns FOREVER realm ruleset information - May be removed Used for Development and Validation
@app.get("/rulesets")
def rulesets():

    return get_rulesets()

@app.get("/forever-pvp")
def forever_pvp():

    return get_forever_pvp()

# Retrieve Raw Auction data from the Forever Realm
@app.get("/forever-auctions")
def forever_auctions():

    data = get_forever_auctions()

    return data

# Retrieves auction data for specific item - for testing blizzard endpoints
@app.get(
    "/forever-auction-house/{auction_house_id}"
)
def forever_auction_house(
    auction_house_id: int
):

    return get_forever_auction_house(
        auction_house_id
    )

# Returns the number of records available in forever auction house feed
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

# Returns the total number of market snapshots stored in DB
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

# Returns historical market snapshots for a specific item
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

# Market Explorer
#
# Purpose:
# Returns one unique market per item.
#
# Includes:
# - Item Name
# - Item Icon
# - Average Price
# - Listing Count
#
# Supports:
# Frontend pagination.
#
# Used By:
# Market Explorer page.
@app.get("/market-explorer")
def market_explorer(
    skip: int = 0,
    limit: int = 25,
    minimum_listings: int = 0
):

    db = SessionLocal()

    latest_snapshots = (
        db.query(
            MarketSnapshot
        )
        .order_by(
            MarketSnapshot.timestamp.desc()
        )
        .all()
    )

    seen = set()

    unique_markets = []

    for market in latest_snapshots:

        if market.item_id in seen:
            continue

        seen.add(
            market.item_id
        )

        unique_markets.append(
            market
        )

    # ----------------------------------------
    # Apply listing filter BEFORE pagination
    # ----------------------------------------
    unique_markets = [

        market

        for market in unique_markets

        if market.listing_count
        >= minimum_listings

    ]

    paged_markets = unique_markets[
        skip:
        skip + limit
    ]

    results = []

    for market in paged_markets:

        metadata = (
            db.query(
                ItemMetadata
            )
            .filter(
                ItemMetadata.item_id
                == market.item_id
            )
            .first()
        )

        if metadata is None:

            name = (
                f"Item {market.item_id}"
            )

            icon = None

            try:

                item_data = get_item_name(
                    market.item_id
                )

                name = item_data.get(
                    "name",
                    name
                )

            except:
                pass

            try:

                media_data = get_item_media(
                    market.item_id
                )

                for asset in media_data.get(
                    "assets",
                    []
                ):

                    if (
                        asset.get("key")
                        == "icon"
                    ):

                        icon = (
                            asset.get(
                                "value"
                            )
                        )

                        break

            except:
                pass

            metadata = ItemMetadata(

                item_id=market.item_id,

                item_name=name,

                item_icon=icon

            )

            db.add(
                metadata
            )

            db.commit()

        results.append({

            "item_id":
                market.item_id,

            "name":
                metadata.item_name,

            "icon":
                metadata.item_icon,

            "average_buyout":
                market.lowest_buyout,

            "listing_count":
                market.listing_count

        })

    db.close()

    return results

# Removes all snapshot data from the DB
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

# --------------------------------------------------
# Linear Regression Prediction
#
# Purpose:
# Uses a Linear Regression model to forecast
# future market prices.
#
# Forecast Horizon:
# 7 future periods.
#
# Confidence:
# Based on the number of historical
# market snapshots available.
#
# Used By:
# Forecast Comparison Dashboard
# --------------------------------------------------
@app.get("/market-prediction/{item_id}")
def market_prediction(item_id: int):
 
    db = SessionLocal()
 
    snapshots = (
        db.query(MarketSnapshot)
        .filter(
            MarketSnapshot.item_id == item_id
        )
        .order_by(
            MarketSnapshot.timestamp
        )
        .all()
    )
 
    db.close()
 
    if len(snapshots) < 2:
 
        return {
 
            "message":
                "Not enough snapshot data",
 
            "forecast":
                []
 
        }
 
    # Confidence increases as more
    # historical market data is collected.
    confidence = min(
        len(snapshots) * 5,
        100
    )
 
    x = np.array(
        range(len(snapshots))
    ).reshape(-1, 1)
 
    y = np.array(
        [
            snapshot.lowest_buyout
            for snapshot in snapshots
        ]
    )
 
    model = LinearRegression()
 
    model.fit(
        x,
        y
    )
 
    future_points = np.array(
        range(
            len(snapshots),
            len(snapshots) + 7
        )
    ).reshape(-1, 1)
 
    predictions = model.predict(
        future_points
    )
 
    forecast = []
 
    for i, price in enumerate(predictions):
 
        forecast.append(
 
            {
 
                "period":
                    i + 1,
 
                "predicted_buyout":
                    int(
                        round(price)
                    )
 
            }
 
        )
 
    return {
 
        "item_id":
            item_id,
 
        "samples":
            len(snapshots),
 
        "forecast":
            forecast,
 
        "model":
            "Linear Regression",
 
        "confidence":
            confidence
 
    }


# --------------------------------------------------
# Random Forest Prediction
#
# Purpose:
# Uses a Random Forest model to forecast
# future market prices.
#
# Forecast Horizon:
# 7 future periods.
#
# Confidence:
# Based on the number of historical
# market snapshots available.
#
# Used By:
# Forecast Comparison Dashboard
# --------------------------------------------------
@app.get(
    "/market-prediction-forest/{item_id}"
)
def market_prediction_forest(
    item_id: int
):

    db = SessionLocal()

    snapshots = (
        db.query(
            MarketSnapshot
        )
        .filter(
            MarketSnapshot.item_id
            == item_id
        )
        .order_by(
            MarketSnapshot.timestamp
        )
        .all()
    )

    db.close()

    if len(snapshots) < 2:

        return {

            "message":
                "Not enough snapshot data",

            "forecast":
                []

        }

    confidence = min(
        len(snapshots) * 5,
        100
    )

    x = np.array(
        range(len(snapshots))
    ).reshape(-1, 1)

    y = np.array(
        [
            snapshot.lowest_buyout
            for snapshot in snapshots
        ]
    )

    model = RandomForestRegressor(

        n_estimators=100,

        random_state=42

    )

    model.fit(
        x,
        y
    )

    future_points = np.array(
        range(
            len(snapshots),
            len(snapshots) + 7
        )
    ).reshape(-1, 1)

    predictions = model.predict(
        future_points
    )

    forecast = []

    for i, price in enumerate(
        predictions
    ):

        forecast.append(

            {

                "period":
                    i + 1,

                "predicted_buyout":
                    int(
                        round(price)
                    )

            }

        )

    return {

        "item_id":
            item_id,

        "samples":
            len(snapshots),

        "forecast":
            forecast,

        "model":
            "Random Forest",

        "confidence":
            confidence

    }

# --------------------------------------------------
# Neural Network Prediction
#
# Purpose:
# Uses a Neural Network model to forecast
# future market prices.
#
# Forecast Horizon:
# 7 future periods.
#
# Confidence:
# Based on the number of historical
# market snapshots available.
#
# Used By:
# Forecast Comparison Dashboard
# --------------------------------------------------
@app.get(
    "/market-prediction-neural/{item_id}"
)
def market_prediction_neural(
    item_id: int
):

    db = SessionLocal()

    snapshots = (
        db.query(
            MarketSnapshot
        )
        .filter(
            MarketSnapshot.item_id
            == item_id
        )
        .order_by(
            MarketSnapshot.timestamp
        )
        .all()
    )

    db.close()

    if len(snapshots) < 10:

        return {

            "message":
                "Not enough snapshot data for neural network",

            "samples":
                len(snapshots),

            "forecast":
                [],

            "model":
                "Neural Network",

            "confidence":
                0

        }

    confidence = min(
        len(snapshots) * 5,
        100
    )

    x = np.array(
        range(len(snapshots))
    ).reshape(-1, 1)

    y = np.array(
        [
            snapshot.lowest_buyout
            for snapshot in snapshots
        ]
    )

    model = MLPRegressor(

        hidden_layer_sizes=(20,),

        activation="relu",

        max_iter=1000,

        random_state=42

    )

    model.fit(
        x,
        y
    )

    future_points = np.array(
        range(
            len(snapshots),
            len(snapshots) + 7
        )
    ).reshape(-1, 1)

    predictions = model.predict(
        future_points
    )

    forecast = []

    for i, price in enumerate(
        predictions
    ):

        forecast.append(

            {

                "period":
                    i + 1,

                "predicted_buyout":
                    int(
                        round(price)
                    )

            }

        )

    return {

        "item_id":
            item_id,

        "samples":
            len(snapshots),

        "forecast":
            forecast,

        "model":
            "Neural Network",

        "confidence":
            confidence

    }

# Returns every stored auction record for a specific item
@app.get("/auction-item-count/{item_id}")
def auction_item_count(item_id: int):

    db = SessionLocal()

    count = (
        db.query(
            AuctionListing
        )
        .filter(
            AuctionListing.item_id == item_id
        )
        .count()
    )

    db.close()

    return {
        "item_id": item_id,
        "count": count
    }

@app.get("/sample-auction")
def sample_auction():

    auctions = get_forever_auction_house(110)

    return auctions["auctions"][:20]


@app.get("/sample-item-record/{item_id}")
def sample_item_record(item_id: int):

    db = SessionLocal()

    record = (
        db.query(AuctionListing)
        .filter(
            AuctionListing.item_id == item_id
        )
        .first()
    )

    db.close()

    if not record:
        return {"message": "not found"}

    return {
        "auction_id": record.auction_id,
        "item_id": record.item_id,
        "buyout": record.buyout,
        "quantity": record.quantity
    }

# Retrieves commodity data from the selected auction house
@app.get(
    "/forever-commodities/{auction_house_id}"
)
def forever_commodities(
    auction_house_id: int
):

    return get_forever_commodities(
        auction_house_id
    )

# Displays auction house metadata and checks whether auction and commodity feeds exist
@app.get("/debug-house/{auction_house_id}")
def debug_house(
    auction_house_id: int
):

    data = get_forever_auction_house(
        auction_house_id
    )

    return {
        "has_auctions":
            "auctions" in data,

        "has_commodities":
            "commodities" in data,

        "commodity_link":
            data.get(
                "commodities"
            )
    }

## TEMP
@app.get("/metadata-count")
def metadata_count():

    db = SessionLocal()

    count = (
        db.query(
            ItemMetadata
        )
        .count()
    )

    db.close()

    return {
        "records": count
    }

@app.get("/populate-metadata")
def populate_metadata():
 
    db = SessionLocal()
 
    item_ids = (
        db.query(
            MarketSnapshot.item_id
        )
        .distinct()
        .all()
    )
 
    created = 0
    skipped = 0
 
    for item in item_ids:
 
        item_id = item.item_id
 
        existing = (
            db.query(
                ItemMetadata
            )
            .filter(
                ItemMetadata.item_id
                == item_id
            )
            .first()
        )
 
        if existing:
 
            skipped += 1
 
            continue
 
        name = f"Item {item_id}"
 
        icon = None
 
        try:
 
            item_data = get_item_name(
                item_id
            )
 
            # Handles either a dict or a string
            if isinstance(
                item_data,
                dict
            ):
 
                name = item_data.get(
                    "name",
                    name
                )
 
            elif isinstance(
                item_data,
                str
            ):
 
                name = item_data
 
        except Exception as e:
 
            print(
                f"Name Error "
                f"{item_id}: {e}"
            )
 
        try:
 
            media_data = get_item_media(
                item_id
            )
 
            for asset in media_data.get(
                "assets",
                []
            ):
 
                if (
                    asset.get("key")
                    == "icon"
                ):
 
                    icon = asset.get(
                        "value"
                    )
 
                    break
 
        except Exception as e:
 
            print(
                f"Media Error "
                f"{item_id}: {e}"
            )
 
        # Double-check before insert
        existing = (
            db.query(
                ItemMetadata
            )
            .filter(
                ItemMetadata.item_id
                == item_id
            )
            .first()
        )
 
        if existing:
 
            skipped += 1
 
            continue
 
        try:
 
            metadata = ItemMetadata(
 
                item_id=item_id,
 
                item_name=name,
 
                item_icon=icon
 
            )
 
            db.add(
                metadata
            )
 
            db.commit()
 
            created += 1
 
        except Exception as e:
 
            db.rollback()
 
            print(
                f"Insert Error "
                f"{item_id}: {e}"
            )
 
        # Prevent massive Blizzard API runs
        if created >= 500:
 
            break
 
    db.close()
 
    return {
 
        "created":
            created,
 
        "already_cached":
            skipped,
 
        "message":
            "Metadata population complete"
 
    }

@app.get("/item-of-the-day")
def item_of_the_day():

    db = SessionLocal()

    latest_snapshots = (
        db.query(
            MarketSnapshot
        )
        .order_by(
            MarketSnapshot.timestamp.desc()
        )
        .all()
    )

    seen = set()

    unique_markets = []

    for market in latest_snapshots:

        if market.item_id in seen:
            continue

        seen.add(
            market.item_id
        )

        if market.listing_count < 100:
            continue

        unique_markets.append(
            market
        )

    if not unique_markets:

        db.close()

        return None

    best_item = max(

        unique_markets,

        key=lambda item:
            item.lowest_buyout

    )

    metadata = (
        db.query(
            ItemMetadata
        )
        .filter(
            ItemMetadata.item_id
            == best_item.item_id
        )
        .first()
    )

    # ----------------------------------------
    # Metadata missing
    # Pull from Blizzard and cache it
    # ----------------------------------------
    if metadata is None:

        name = (
            f"Item {best_item.item_id}"
        )

        icon = None

        try:

            item_data = get_item_name(
                best_item.item_id
            )

            name = item_data.get(
                "name",
                name
            )

        except Exception as error:

            print(
                f"Could not load item name "
                f"for {best_item.item_id}: "
                f"{error}"
            )

        try:

            media_data = get_item_media(
                best_item.item_id
            )

            for asset in media_data.get(
                "assets",
                []
            ):

                if (
                    asset.get("key")
                    == "icon"
                ):

                    icon = asset.get(
                        "value"
                    )

                    break

        except Exception as error:

            print(
                f"Could not load icon "
                f"for {best_item.item_id}: "
                f"{error}"
            )

        metadata = ItemMetadata(

            item_id=
                best_item.item_id,

            item_name=
                name,

            item_icon=
                icon

        )

        db.add(
            metadata
        )

        db.commit()

        db.refresh(
            metadata
        )

    result = {

        "item_id":
            best_item.item_id,

        "name":
            metadata.item_name,

        "icon":
            metadata.item_icon,

        "average_buyout":
            best_item.lowest_buyout,

        "listing_count":
            best_item.listing_count

    }

    db.close()

    return result