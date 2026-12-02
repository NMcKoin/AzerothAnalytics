from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

#SQLite database URL
DATABASE_URL = "sqlite:///./items.db"

# Create the SQLAlchemy engine and sessionmaker, it manages communication with the database
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})

# Create a session factory used to perform database reads and writes.
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base class for all database models.
Base = declarative_base()