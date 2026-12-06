from sqlalchemy import Column, Integer, String, DateTime
from database import Base
from datetime import datetime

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