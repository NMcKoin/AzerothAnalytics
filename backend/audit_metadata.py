# --------------------------------------------------
# Azeroth Analytics Metadata Audit
#
# Purpose:
# Identify missing or incomplete item metadata.
#
# Features:
# - Read-only database inspection
# - Missing metadata records
# - Missing item names
# - Missing item icons
# - Missing item classifications
# - Metadata completion statistics
# --------------------------------------------------

import sqlite3
import re
from pathlib import Path

from models import MarketSnapshot


DATABASE_PATH = (
    Path(__file__).resolve().parent / "items.db"
)


# --------------------------------------------------
# Audit Metadata
#
# Purpose:
# Inspect all cached metadata and identify
# items that require additional information.
# --------------------------------------------------

def audit_metadata():

    if not DATABASE_PATH.is_file():
        print("Database not found:", DATABASE_PATH)
        return

    # Open the database in read-only mode.
    database_uri = DATABASE_PATH.as_uri() + "?mode=ro"

    db = sqlite3.connect(
        database_uri,
        uri=True
    )

    try:

        snapshot_table = MarketSnapshot.__tablename__

        # Validate the table identifier before
        # inserting it into SQL statements.

        if not re.fullmatch(
            r"[A-Za-z_][A-Za-z0-9_]*",
            snapshot_table
        ):
            raise ValueError("Invalid snapshot table name")

        print("\n====================================")
        print("AZEROTH ANALYTICS METADATA AUDIT")
        print("====================================")

        # --------------------------------------
        # Total Metadata Records
        # --------------------------------------

        total_metadata = db.execute(
            """
            SELECT COUNT(*)
            FROM item_metadata
            """
        ).fetchone()[0]

        print(
            f"\nTotal Metadata Records: "
            f"{total_metadata}"
        )

        # --------------------------------------
        # Missing Item Names
        # --------------------------------------

        missing_names = db.execute(
            """
            SELECT COUNT(*)
            FROM item_metadata
            WHERE item_name IS NULL
               OR TRIM(item_name) = ''
               OR item_name = 'Item ' || item_id
            """
        ).fetchone()[0]

        # --------------------------------------
        # Missing Item Icons
        # --------------------------------------

        missing_icons = db.execute(
            """
            SELECT COUNT(*)
            FROM item_metadata
            WHERE item_icon IS NULL
               OR TRIM(item_icon) = ''
            """
        ).fetchone()[0]

        # --------------------------------------
        # Missing Item Classes
        # --------------------------------------

        missing_classes = db.execute(
            """
            SELECT COUNT(*)
            FROM item_metadata
            WHERE item_class_id IS NULL
               OR item_class_name IS NULL
               OR TRIM(item_class_name) = ''
            """
        ).fetchone()[0]

        # --------------------------------------
        # Missing Item Subclasses
        # --------------------------------------

        missing_subclasses = db.execute(
            """
            SELECT COUNT(*)
            FROM item_metadata
            WHERE item_subclass_id IS NULL
               OR item_subclass_name IS NULL
               OR TRIM(item_subclass_name) = ''
            """
        ).fetchone()[0]

        # --------------------------------------
        # Complete Metadata Records
        # --------------------------------------

        complete_metadata = db.execute(
            """
            SELECT COUNT(*)
            FROM item_metadata
            WHERE item_name IS NOT NULL
              AND TRIM(item_name) != ''
              AND item_name != 'Item ' || item_id
              AND item_icon IS NOT NULL
              AND TRIM(item_icon) != ''
              AND item_class_id IS NOT NULL
              AND item_class_name IS NOT NULL
              AND TRIM(item_class_name) != ''
              AND item_subclass_id IS NOT NULL
              AND item_subclass_name IS NOT NULL
              AND TRIM(item_subclass_name) != ''
            """
        ).fetchone()[0]

        print("\n------------------------------------")
        print("METADATA STATUS")
        print("------------------------------------")

        print(f"Complete Records: {complete_metadata}")
        print(f"Missing Names: {missing_names}")
        print(f"Missing Icons: {missing_icons}")
        print(f"Missing Classes: {missing_classes}")
        print(f"Missing Subclasses: {missing_subclasses}")

        # --------------------------------------
        # Find Items With Snapshots But
        # No Metadata Record
        # --------------------------------------

        missing_record_query = f"""
            SELECT DISTINCT s.item_id
            FROM "{snapshot_table}" AS s
            WHERE NOT EXISTS (
                SELECT 1
                FROM item_metadata AS m
                WHERE m.item_id = s.item_id
            )
        """

        missing_record_count = db.execute(
            f"""
            SELECT COUNT(*)
            FROM ({missing_record_query})
            """
        ).fetchone()[0]

        print("\n------------------------------------")
        print("MISSING METADATA RECORDS")
        print("------------------------------------")

        print(
            f"Items With Snapshots But No Metadata: "
            f"{missing_record_count}"
        )

        # --------------------------------------
        # Display Sample Missing Records
        # --------------------------------------

        missing_records = db.execute(
            missing_record_query +
            " ORDER BY s.item_id LIMIT 20"
        ).fetchall()

        if missing_records:

            print("\nFirst 20 Missing Item IDs:")

            for item in missing_records:
                print(f"Item ID: {item[0]}")

        # --------------------------------------
        # Completion Percentage
        # --------------------------------------

        completion = (
            complete_metadata / total_metadata * 100
            if total_metadata > 0
            else 0
        )

        print("\n------------------------------------")
        print("METADATA COMPLETION")
        print("------------------------------------")

        print(
            f"Completion: {completion:.2f}%"
        )

        print("\nAudit completed successfully.")

    finally:

        db.close()


# --------------------------------------------------
# Run Audit
# --------------------------------------------------

if __name__ == "__main__":

    audit_metadata()