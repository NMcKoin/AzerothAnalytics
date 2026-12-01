from fastapi import FastAPI
from sqlalchemy.orm import Session
from fastapi.middleware.cors import CORSMiddleware

from database import SessionLocal, engine, Base
from models import Item

Base.metadata.create_all(bind=engine)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)



@app.get("/")
def root():
    return {"status": "Azeroth Analytics Running"}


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