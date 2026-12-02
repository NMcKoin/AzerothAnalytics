from database import SessionLocal, engine, Base
from models import Item, PriceHistory

# Create the database tables if they don't exist
Base.metadata.create_all(bind=engine)

# Create a new database session
db = SessionLocal()

# Item 1

db.add(
    Item(
        name="Stalwart Helmet",
        current_price=120
    )
)

stalwart_history = [
    90,
    95,
    98,
    102,
    108,
    112,
    120
]

for day, price in enumerate(stalwart_history, start=1):
    db.add(
        PriceHistory(
            item_name="Stalwart Helmet",
            day=day,
            price=price
        )
    )


# Item 2

db.add(
    Item(
        name="Titan Bangle",
        current_price=260
    )
)

titan_history = [
    210,
    220,
    225,
    235,
    240,
    250,
    260
]

for day, price in enumerate(titan_history, start=1):
    db.add(
        PriceHistory(
            item_name="Titan Bangle",
            day=day,
            price=price
        )
    )


# commit all records to SQLite database
db.commit()

print("Database populated.")