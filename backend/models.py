from sqlalchemy import Column, Float, Integer, BigInteger, String, DateTime
from database import Base
from datetime import datetime




class AuctionListing(Base):

    __tablename__ = "auction_listings"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    auction_id = Column(
        BigInteger,
        unique=True,
        index=True,
        nullable=False
    )

    item_id = Column(
        Integer
    )

    buyout = Column(
        BigInteger,
        nullable=True
    )

    quantity = Column(
        Integer
    )

    timestamp = Column(
        DateTime
    )


# Stores current item info displayed in app
class Item(Base):
    __tablename__ = "items"

    id = Column(Integer, primary_key=True, index=True)

    name = Column(String, unique=True, index=True)

    current_price = Column(Integer)

# Stores historical pricing data used for charting and prediction
class PriceHistory(Base):
    __tablename__ = "price_history"

    id = Column(Integer, primary_key=True)

    item_name = Column(String)

    day = Column(Integer)

    price = Column(Integer)

# Stores commodity auction price snapshots collected
# from the Blizzard Auction House API
class CommodityPrice(Base):

    __tablename__ = "commodity_prices"

    id = Column(
        Integer,
        primary_key=True
    )

    item_id = Column(Integer)
    # date and time when the price snapshot was taken
    timestamp = Column(DateTime)
    # lowest or avg price of the commodity at the time of the snapshot
    price = Column(Integer)
    # quantity available at the time of the snapshot
    quantity = Column(Integer)

class MarketSnapshot(Base):

        __tablename__ = "market_snapshots"

        id = Column(
        Integer,
        primary_key=True
        )

        item_id = Column(
        Integer,
        index=True
        )

        timestamp = Column(
        DateTime
        )

        lowest_buyout = Column(
        Integer
        )

        average_buyout = Column(
        Float
        )

        highest_buyout = Column(
        Integer
        )

        listing_count = Column(
        Integer
        )