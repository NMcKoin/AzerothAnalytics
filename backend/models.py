from sqlalchemy import Column, Float, Integer, BigInteger, String, DateTime
from database import Base
from datetime import datetime



#Stores raw auction records collected directly from blizzard auction house data, 1 record = single auction listing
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


# Stores market analytics for a specifc item at a specific point in time ie; Lowest, Highest, Average price and Listing Volume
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

class ItemMetadata(Base):

    __tablename__ = "item_metadata"

    item_id = Column(
        Integer,
        primary_key=True
        )

    item_name = Column(
        String
    )

    item_icon = Column(
        String
    )

    item_class_id = Column(
        Integer,
        nullable=True
    )
    item_class_name = Column(
        String,
        nullable=True
    )

    item_subclass_id = Column( 
        Integer, 
        nullable=True
    )
    item_subclass_name = Column(
        String,
        nullable=True
    )
    last_external_lookup = Column(
         DateTime,
         nullable=True
    )