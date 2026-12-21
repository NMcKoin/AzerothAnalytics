# Initialize FastAPI app = uvicorn main:app --reload
# Initialize React app = npm run dev
from fastapi import FastAPI
from sqlalchemy.orm import Session
from fastapi.middleware.cors import CORSMiddleware
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor
from sklearn.neural_network import MLPRegressor
from sklearn.metrics import mean_absolute_percentage_error
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.compose import TransformedTargetRegressor
import numpy as np
import random
from datetime import datetime
from collections import defaultdict
import requests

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

from metadata import populate_metadata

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

    # Debugging statement to verify search requests.
    print(f"Request received: {search_term}")

    # ----------------------------------------------
    # Retrieve Blizzard Search Results
    # ----------------------------------------------

    results = search_items(search_term)

    if not isinstance(results, list):
        return results

    db = SessionLocal()

    try:

        # ------------------------------------------
        # Add Market Pricing to Search Results
        # ------------------------------------------

        for item in results:

            item_id = item.get("id")

            if item_id is None:
                item["current_price"] = None
                continue

            # --------------------------------------
            # Retrieve Latest Market Snapshot
            # --------------------------------------

            latest_snapshot = (
                db.query(MarketSnapshot)
                .filter(
                    MarketSnapshot.item_id == item_id
                )
                .order_by(
                    MarketSnapshot.timestamp.desc()
                )
                .first()
            )

            # --------------------------------------
            # Use Lowest Buyout Price
            # --------------------------------------

            if latest_snapshot:

                item["current_price"] = (
                    latest_snapshot.lowest_buyout
                )

            else:

                item["current_price"] = None

        return results

    finally:

        db.close()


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
# - Lowest Buyout Price
# - Listing Count
# - Item Class and Subclass
#
# Supports:
# - Frontend pagination
# - Minimum listing filtering
# - Item class filtering
# - Item subclass filtering
#
# Used By:
# Market Explorer page.
@app.get("/market-explorer")
def market_explorer(
    skip: int = 0,
    limit: int = 25,
    minimum_listings: int = 0,
    item_class_id: int | None = None,
    item_subclass_id: int | None = None
):

    db = SessionLocal()

    try:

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

        # ----------------------------------------
        # Keep Latest Snapshot Per Item
        # ----------------------------------------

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
        # Apply Listing Filter
        # ----------------------------------------

        unique_markets = [
            market
            for market in unique_markets
            if market.listing_count >= minimum_listings
        ]

        # ----------------------------------------
        # Apply Item Classification Filters
        #
        # Purpose:
        # Filter markets using cached item
        # classifications before pagination.
        # ----------------------------------------

        if (
            item_class_id is not None
            or item_subclass_id is not None
        ):

            filtered_markets = []

            for market in unique_markets:

                metadata = (
                    db.query(ItemMetadata)
                    .filter(
                        ItemMetadata.item_id
                        == market.item_id
                    )
                    .first()
                )

                if metadata is None:
                    continue

                # --------------------------------
                # Filter Item Class
                # --------------------------------

                if (
                    item_class_id is not None
                    and metadata.item_class_id
                    != item_class_id
                ):
                    continue

                # --------------------------------
                # Filter Item Subclass
                # --------------------------------

                if (
                    item_subclass_id is not None
                    and metadata.item_subclass_id
                    != item_subclass_id
                ):
                    continue

                filtered_markets.append(
                    market
                )

            unique_markets = filtered_markets

        # ----------------------------------------
        # Apply Pagination After Filtering
        # ----------------------------------------

        paged_markets = unique_markets[
            skip:
            skip + limit
        ]

        results = []

        # ----------------------------------------
        # Build Market Explorer Results
        # ----------------------------------------

        for market in paged_markets:

            metadata = (
                db.query(ItemMetadata)
                .filter(
                    ItemMetadata.item_id
                    == market.item_id
                )
                .first()
            )

            # ------------------------------------
            # Create Missing Metadata
            # ------------------------------------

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

                except Exception:
                    pass

                try:

                    media_data = get_item_media(
                        market.item_id
                    )

                    for asset in media_data.get(
                        "assets",
                        []
                    ):

                        if asset.get("key") == "icon":

                            icon = asset.get(
                                "value"
                            )

                            break

                except Exception:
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

            # ------------------------------------
            # Add Market Result
            # ------------------------------------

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
                    market.listing_count,

                "item_class_id":
                    metadata.item_class_id,

                "item_class_name":
                    metadata.item_class_name,

                "item_subclass_id":
                    metadata.item_subclass_id,

                "item_subclass_name":
                    metadata.item_subclass_name

            })

        return results

    finally:
        db.close()


# --------------------------------------------------
# Market Classifications
#
# Purpose:
# Return available item classes and subclasses
# for Market Explorer filtering.
#
# Features:
# - Retrieve classifications from cached metadata
# - Group subclasses under their item class
# - Remove duplicate classifications
# - Exclude missing classification IDs
# - Sort classes and subclasses alphabetically
# - Avoid external API requests
#
# Used By:
# Market Explorer classification dropdowns.
# --------------------------------------------------

@app.get("/market-classifications")
def market_classifications():

    db = SessionLocal()

    try:

        # ----------------------------------------
        # Retrieve Cached Classifications
        # ----------------------------------------

        classifications = (
            db.query(
                ItemMetadata.item_class_id,
                ItemMetadata.item_class_name,
                ItemMetadata.item_subclass_id,
                ItemMetadata.item_subclass_name
            )
            .filter(
                ItemMetadata.item_class_id.isnot(None),
                ItemMetadata.item_class_name.isnot(None)
            )
            .distinct()
            .all()
        )

        # ----------------------------------------
        # Group Subclasses Under Item Classes
        # ----------------------------------------

        classes = {}

        for classification in classifications:

            class_id = (
                classification.item_class_id
            )

            class_name = (
                classification.item_class_name
            )

            subclass_id = (
                classification.item_subclass_id
            )

            subclass_name = (
                classification.item_subclass_name
            )

            # ------------------------------------
            # Create Class Entry
            # ------------------------------------

            if class_id not in classes:

                classes[class_id] = {
                    "id": class_id,
                    "name": class_name,
                    "subclasses": {}
                }

            # ------------------------------------
            # Add Valid Subclasses
            # ------------------------------------

            if (
                subclass_id is not None
                and subclass_name
            ):

                classes[class_id][
                    "subclasses"
                ][subclass_id] = {
                    "id": subclass_id,
                    "name": subclass_name
                }

        # ----------------------------------------
        # Format and Sort Results
        # ----------------------------------------

        results = []

        for item_class in classes.values():

            subclasses = sorted(
                item_class["subclasses"].values(),
                key=lambda subclass: (
                    subclass["name"].lower()
                )
            )

            results.append({
                "id": item_class["id"],
                "name": item_class["name"],
                "subclasses": subclasses
            })

        results.sort(
            key=lambda item_class: (
                item_class["name"].lower()
            )
        )

        return results

    finally:

        db.close()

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

# ==================================================
# AZEROTH ANALYTICS
# FORECAST ACCURACY
#
# Features:
# - Linear Regression
# - Random Forest
# - Neural Network
# - Historical Backtesting
# - Mean Absolute Percentage Error (MAPE)
# - Historical Accuracy Scoring
# - Seven-Period Forecasting
#
# Pricing Source:
# MarketSnapshot.lowest_buyout
# ==================================================


# --------------------------------------------------
# Prediction Model Factory
#
# Purpose:
# Creates forecasting models.
#
# Neural Network:
# Scales input features and target prices
# to improve model training.
#
# Predictions are automatically converted
# back into their original copper values.
# --------------------------------------------------

def create_prediction_model(model_type):

    # ----------------------------------------------
    # Linear Regression
    # ----------------------------------------------

    if model_type == "linear":

        return LinearRegression()

    # ----------------------------------------------
    # Random Forest
    # ----------------------------------------------

    elif model_type == "forest":

        return RandomForestRegressor(
            n_estimators=100,
            random_state=42
        )

    # ----------------------------------------------
    # Neural Network
    # ----------------------------------------------

    elif model_type == "neural":

        neural_pipeline = make_pipeline(

            # Normalize snapshot indices.
            StandardScaler(),

            # Neural Network model.
            MLPRegressor(
                hidden_layer_sizes=(20,),
                activation="relu",
                solver="lbfgs",
                max_iter=1000,
                random_state=42
            )
        )

        # Normalize auction prices during training.
        #
        # Predictions are automatically converted
        # back into their original price scale.

        return TransformedTargetRegressor(
            regressor=neural_pipeline,
            transformer=StandardScaler()
        )

    raise ValueError(
        f"Unknown prediction model: {model_type}"
    )

# --------------------------------------------------
# Historical Accuracy
#
# Purpose:
# Evaluate a model against historical prices
# that were excluded from its training data.
#
# Method:
# Chronological holdout backtesting.
#
# Metric:
# Mean Absolute Percentage Error (MAPE)
# --------------------------------------------------

def calculate_prediction_accuracy(
    prices,
    model_type
):

    minimum_training = (
        10 if model_type == "neural" else 2
    )

    total_samples = len(prices)

    # At least one observation must be reserved
    # for evaluation.

    if total_samples <= minimum_training:

        return {
            "mape": None,
            "accuracy": None,
            "tested_samples": 0
        }

    # Reserve up to seven recent observations.
    # Keep the minimum training history intact.

    test_size = min(
        7,
        total_samples - minimum_training
    )

    training_size = total_samples - test_size

    x = np.arange(
        total_samples
    ).reshape(-1, 1)

    x_train = x[:training_size]

    x_test = x[training_size:]

    y_train = prices[:training_size]

    y_test = prices[training_size:]

    model = create_prediction_model(
        model_type
    )

    model.fit(
        x_train,
        y_train
    )

    predictions = model.predict(
        x_test
    )

    # Auction prices cannot be negative.

    predictions = np.maximum(
        predictions,
        0
    )

    # Avoid MAPE division problems
    # when actual buyout prices are zero.

    valid_mask = (
        np.isfinite(y_test)
        & np.isfinite(predictions)
        & (y_test > 0)
    )

    valid_actual = y_test[valid_mask]

    valid_predictions = predictions[valid_mask]

    tested_samples = len(valid_actual)

    if tested_samples == 0:

        return {
            "mape": None,
            "accuracy": None,
            "tested_samples": 0
        }

    mape = (
        mean_absolute_percentage_error(
            valid_actual,
            valid_predictions
        ) * 100
    )

    accuracy = max(
        0,
        100 - mape
    )

    return {
        "mape": round(float(mape), 2),
        "accuracy": round(float(accuracy), 2),
        "tested_samples": tested_samples
    }

# --------------------------------------------------
# Prediction Intervals
#
# Purpose:
# Estimate uncertainty using historical
# out-of-sample prediction errors.
#
# Method:
# Expanding-window backtesting.
#
# Each model is trained once per historical
# window instead of once per forecast horizon.
# --------------------------------------------------

def calculate_prediction_intervals(
    prices,
    model_type,
    future_predictions,
    coverage=0.90
):

    minimum_training = (
        10 if model_type == "neural" else 2
    )

    total_samples = len(prices)
    forecast_horizon = len(future_predictions)

    minimum_calibration = 10

    # Store errors separately for each
    # forecast horizon.
    errors_by_horizon = [
        [] for _ in range(forecast_horizon)
    ]

    # Train each historical window only once.
    for training_size in range(
        minimum_training,
        total_samples
    ):

        x_train = np.arange(
            training_size
        ).reshape(-1, 1)

        y_train = prices[:training_size]

        model = create_prediction_model(
            model_type
        )

        model.fit(
            x_train,
            y_train
        )

        # Predict every available future
        # historical observation at once.
        available_horizons = min(
            forecast_horizon,
            total_samples - training_size
        )

        future_indices = np.arange(
            training_size,
            training_size + available_horizons
        ).reshape(-1, 1)

        predictions = model.predict(
            future_indices
        )

        predictions = np.maximum(
            predictions,
            0
        )

        for horizon_index, predicted in enumerate(
            predictions
        ):

            actual = prices[
                training_size + horizon_index
            ]

            if (
                np.isfinite(predicted)
                and np.isfinite(actual)
                and actual >= 0
            ):

                errors_by_horizon[
                    horizon_index
                ].append(
                    abs(actual - predicted)
                )

    intervals = []

    # Calculate an interval for each
    # future forecast period.
    for index, predicted_price in enumerate(
        future_predictions
    ):

        errors = np.sort(
            np.asarray(
                errors_by_horizon[index],
                dtype=float
            )
        )

        if (
            len(errors) < minimum_calibration
            or not np.isfinite(predicted_price)
        ):

            intervals.append(None)
            continue

        quantile_rank = int(
            np.ceil(
                (len(errors) + 1) * coverage
            )
        )

        if quantile_rank > len(errors):
            intervals.append(None)
            continue

        error_margin = errors[
            quantile_rank - 1
        ]

        intervals.append({
            "lower_buyout": max(
                0,
                int(
                    np.floor(
                        predicted_price - error_margin
                    )
                )
            ),
            "upper_buyout": int(
                np.ceil(
                    predicted_price + error_margin
                )
            )
        })

    return intervals


# --------------------------------------------------
# Shared Forecast Engine
#
# Purpose:
# Generate future predictions and evaluate
# the selected forecasting model.
# --------------------------------------------------

def generate_market_forecast(
    item_id,
    model_type,
    model_name
):

    db = SessionLocal()

    try:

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

        # Read historical values before
        # closing the database session.

        prices = np.array(
            [
                snapshot.lowest_buyout
                for snapshot in snapshots
            ],
            dtype=float
        )

    finally:

        db.close()

    samples = len(prices)

    minimum_samples = (
        10 if model_type == "neural" else 2
    )

    if samples < minimum_samples:

        return {
            "item_id": item_id,
            "samples": samples,
            "forecast": [],
            "model": model_name,
            "confidence": None,
            "accuracy": None,
            "mape": None,
            "tested_samples": 0,
            "message": "Not enough snapshot data"
        }

    # Only train on finite, nonnegative
    # historical price values.

    if not np.all(np.isfinite(prices)) or np.any(
        prices < 0
    ):

        return {
            "item_id": item_id,
            "samples": samples,
            "forecast": [],
            "model": model_name,
            "confidence": None,
            "accuracy": None,
            "mape": None,
            "tested_samples": 0,
            "message": "Invalid historical price data"
        }

    # --------------------------------------------------
    # Calculate Historical Accuracy
    # --------------------------------------------------

    evaluation = calculate_prediction_accuracy(
        prices,
        model_type
    )

    # --------------------------------------------------
    # Train Final Forecast Model
    # --------------------------------------------------

    x = np.arange(
        samples
    ).reshape(-1, 1)

    model = create_prediction_model(
        model_type
    )

    model.fit(
        x,
        prices
    )

    # --------------------------------------------------
    # Generate Seven Future Predictions
    # --------------------------------------------------

    future_points = np.arange(
        samples,
        samples + 7
    ).reshape(-1, 1)

    predictions = model.predict(
    future_points
)

    # Calculate 90% prediction intervals
    # from historical out-of-sample errors.
    prediction_intervals = calculate_prediction_intervals(
        prices,
        model_type,
        predictions,
        coverage=0.90
)

    forecast = []

    for i, price in enumerate(predictions):

        # Ensure valid, nonnegative forecasts.

        if not np.isfinite(price):

            continue

        predicted_price = max(
            0,
            int(round(price))
        )

        interval = prediction_intervals[i]

        forecast.append({
            "period": i + 1,
            "predicted_buyout": predicted_price,
            "lower_buyout": (
            interval["lower_buyout"]
            if interval is not None
        else None
        ),
        "upper_buyout": (
        interval["upper_buyout"]
        if interval is not None
        else None
        )
    })

    # --------------------------------------------------
    # API Response
    # --------------------------------------------------

    return {
        "item_id": item_id,
        "samples": samples,
        "forecast": forecast,
        "model": model_name,

        # Backward compatibility with existing UI.
        # This now represents measured accuracy,
        # not statistical confidence.

        "confidence": evaluation["accuracy"],

        # New Phase 1 metrics.

        "accuracy": evaluation["accuracy"],
        "mape": evaluation["mape"],
        "tested_samples": evaluation["tested_samples"]
    }


# ==================================================
# MODEL 1: LINEAR REGRESSION
# ==================================================

@app.get("/market-prediction/{item_id}")
def market_prediction(item_id: int):

    return generate_market_forecast(
        item_id=item_id,
        model_type="linear",
        model_name="Linear Regression"
    )


# ==================================================
# MODEL 2: RANDOM FOREST
# ==================================================

@app.get("/market-prediction-forest/{item_id}")
def market_prediction_forest(item_id: int):

    return generate_market_forecast(
        item_id=item_id,
        model_type="forest",
        model_name="Random Forest"
    )


# ==================================================
# MODEL 3: NEURAL NETWORK
# ==================================================

@app.get("/market-prediction-neural/{item_id}")
def market_prediction_neural(item_id: int):

    return generate_market_forecast(
        item_id=item_id,
        model_type="neural",
        model_name="Neural Network"
    )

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

# --------------------------------------------------
# Extract Item Classification
#
# Purpose:
# Retrieve item class and subclass IDs
# and names from Blizzard item metadata.
# --------------------------------------------------

def extract_item_classification(item_data):

    item_class = (
        item_data.get("item_class") or {}
    )

    item_subclass = (
        item_data.get("item_subclass") or {}
    )

    return {
        "item_class_id":
            item_class.get("id"),

        "item_class_name":
            item_class.get("name"),

        "item_subclass_id":
            item_subclass.get("id"),

        "item_subclass_name":
            item_subclass.get("name")
    }

# --------------------------------------------------
# Populate Item Metadata
#
# Purpose:
# Cache item names, icons, and classifications.
#
# Features:
# - Create missing metadata
# - Update incomplete metadata
# - Preserve existing cached information
# - Retrieve item classes and subclasses
# - Blizzard API as primary metadata source
# - TheWoWDB fallback for unavailable items
# - Verify external item IDs
# - Resolve classification IDs from cached records
# - Handle API errors and rate limits
# - Skip unavailable items
# - Process small batches
# - Support resumable pagination
# --------------------------------------------------

@app.get("/populate-metadata")
def populate_metadata_endpoint(after_item_id: int = 0):

    return populate_metadata(
        after_item_id=after_item_id
    )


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

# --------------------------------------------------
# Test Item Classification
#
# Purpose:
# Inspect classification information returned
# by Blizzard for a specific item.
# --------------------------------------------------

@app.get("/test-item-classification/{item_id}")
def test_item_classification(item_id: int):

    item_data = get_item_name(item_id)

    return {
        "item_id": item_id,
        "name": item_data.get("name"),
        "item_class": item_data.get("item_class"),
        "item_subclass": item_data.get("item_subclass")
    }