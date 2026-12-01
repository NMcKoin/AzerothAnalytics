from database import SessionLocal, engine
from models import Item
from database import Base

Base.metadata.create_all(bind=engine)

db = SessionLocal()

items = [
    Item(name="Stalwart Helmet", current_price=120),
    Item(name="Titan Ore", current_price=80),
    Item(name="Storm Dust", current_price=35)
]

for item in items:
    existing = db.query(Item).filter(Item.name == item.name).first()

    if not existing:
        db.add(item)

db.commit()

print("Database populated.")