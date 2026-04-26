from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from app.config import settings

engine = create_engine(
    settings.database_url,
    connect_args={"check_same_thread": False} if "sqlite" in settings.database_url else {}
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def run_migrations():
    """Add columns introduced after initial schema creation."""
    with engine.connect() as conn:
        existing = [row[1] for row in conn.execute(
            __import__('sqlalchemy').text("PRAGMA table_info(documents)")
        )]
        if "is_enabled" not in existing:
            conn.execute(__import__('sqlalchemy').text(
                "ALTER TABLE documents ADD COLUMN is_enabled INTEGER NOT NULL DEFAULT 1"
            ))
            conn.commit()
