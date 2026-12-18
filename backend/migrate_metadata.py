# --------------------------------------------------
# Azeroth Analytics
# Phase 2: Metadata Database Migration
#
# Purpose:
# Add item classification columns without
# removing existing database records.
# --------------------------------------------------

import sqlite3
import sys
from pathlib import Path


def migrate_metadata():

    if len(sys.argv) != 2:
        print("Usage: python migrate_metadata.py DATABASE_FILE")
        return

    db_path = Path(sys.argv[1]).resolve()

    if not db_path.is_file():
        print(f"Database not found: {db_path}")
        return

    backup_path = db_path.with_name(
        db_path.stem + "_backup_before_phase2" + db_path.suffix
    )

    if backup_path.exists():
        print(f"Backup already exists: {backup_path}")
        print("Migration canceled to protect the backup.")
        return

    columns = {
        "item_class_id": "INTEGER",
        "item_class_name": "TEXT",
        "item_subclass_id": "INTEGER",
        "item_subclass_name": "TEXT"
    }

    with sqlite3.connect(str(db_path)) as db:

        # Confirm this is the expected database.

        tables = {
            row[0]
            for row in db.execute(
                "SELECT name FROM sqlite_master WHERE type = 'table'"
            )
        }

        if "item_metadata" not in tables:
            print("No item_metadata table found. Migration canceled.")
            return

        # Create an SQLite-aware backup.

        with sqlite3.connect(str(backup_path)) as backup:
            db.backup(backup)

        print(f"Backup created: {backup_path}")

        existing_columns = {
            row[1]
            for row in db.execute(
                "PRAGMA table_info(item_metadata)"
            )
        }

        # Add only missing columns.

        for column, data_type in columns.items():

            if column in existing_columns:
                print(f"Already exists: {column}")
                continue

            db.execute(
                f"ALTER TABLE item_metadata "
                f"ADD COLUMN {column} {data_type}"
            )

            print(f"Added: {column}")

        db.commit()

        # Verify the final table structure.

        final_columns = {
            row[1]
            for row in db.execute(
                "PRAGMA table_info(item_metadata)"
            )
        }

        for column in columns:
            assert column in final_columns

        print("\nMigration completed successfully!")
        print("All four classification columns are present.")


if __name__ == "__main__":
    migrate_metadata()