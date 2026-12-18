# ==================================================
# Azeroth Analytics
# Automated Auction & Metadata Collector
#
# Purpose:
# Automate auction house snapshots and
# item metadata population.
#
# Schedule:
# - Auction snapshots every 6 hours
# - Metadata population every 15 minutes
# - Up to 100 metadata items per batch
#
# Features:
# - Persistent metadata cursor
# - Automatic pagination
# - Resume after restart
# - Independent scheduled jobs
# - Error handling
# - Overlapping job protection
# ==================================================


# --------------------------------------------------
# Imports
# --------------------------------------------------

import json
import threading

from pathlib import Path

from apscheduler.schedulers.blocking import BlockingScheduler

from main import (
    collect_auctions,
    populate_metadata
)


# --------------------------------------------------
# Configuration
# --------------------------------------------------

AUCTION_INTERVAL_HOURS = 6

METADATA_INTERVAL_MINUTES = 15

METADATA_BATCH_SIZE = 100


# --------------------------------------------------
# Metadata Cursor Storage
# --------------------------------------------------

METADATA_CURSOR_FILE = (
    Path(__file__).resolve().parent
    / "metadata_cursor.json"
)


# --------------------------------------------------
# Collection Lock
#
# Prevent auction and metadata jobs from
# running simultaneously in this process.
# --------------------------------------------------

collection_lock = threading.Lock()


# ==================================================
# Automated Auction Collection
# ==================================================

def automated_auction_collection():

    # Prevent overlapping database operations.

    if not collection_lock.acquire(blocking=False):

        print(
            "Auction collection delayed: "
            "another collection job is running."
        )

        return

    try:

        print(
            "\n====================================="
        )

        print(
            "Auction collection started..."
        )

        print(
            "====================================="
        )

        collect_auctions()

        print(
            "Auction collection completed."
        )

    except Exception as e:

        print(
            f"Auction collection failed: {e}"
        )

    finally:

        collection_lock.release()


# ==================================================
# Automated Metadata Population
# ==================================================

def automated_metadata_population():

    # ----------------------------------------------
    # Prevent Overlapping Collection Jobs
    # ----------------------------------------------

    if not collection_lock.acquire(blocking=False):

        print(
            "Metadata population skipped: "
            "another collection job is running."
        )

        return

    try:

        # ------------------------------------------
        # Load Previous Cursor
        # ------------------------------------------

        cursor = 0

        if METADATA_CURSOR_FILE.exists():

            try:

                with open(
                    METADATA_CURSOR_FILE,
                    "r"
                ) as file:

                    state = json.load(file)

                    cursor = max(
                        0,
                        int(
                            state.get(
                                "last_item_id",
                                0
                            )
                        )
                    )

            except (
                OSError,
                ValueError,
                TypeError
            ) as e:

                print(
                    f"Unable to read metadata cursor: {e}"
                )

                return

        # ------------------------------------------
        # Begin Metadata Population
        # ------------------------------------------

        print(
            "\n====================================="
        )

        print(
            "Metadata population started..."
        )

        print(
            f"Starting after item ID: {cursor}"
        )

        print(
            f"Maximum items: {METADATA_BATCH_SIZE}"
        )

        print(
            "====================================="
        )

        # ------------------------------------------
        # Execute Metadata Batch
        # ------------------------------------------

        try:

            result = populate_metadata(
                after_item_id=cursor
            )

        except Exception as e:

            print(
                f"Metadata population failed: {e}"
            )

            return

        # ------------------------------------------
        # Validate Response
        # ------------------------------------------

        if not isinstance(result, dict):

            print(
                "Invalid metadata population response."
            )

            return

        print(
            "\nMetadata batch results:"
        )

        print(
            f"Created: "
            f"{result.get('created', 0)}"
        )

        print(
            f"Updated: "
            f"{result.get('updated', 0)}"
        )

        print(
            f"Skipped: "
            f"{result.get('already_cached', 0)}"
        )

        print(
            f"Processed: "
            f"{result.get('processed', 0)}"
        )

        print(
            f"Not Found: "
            f"{result.get('not_found', 0)}"
        )

        print(
            f"Errors: "
            f"{result.get('errors', 0)}"
        )

        # ------------------------------------------
        # Check API Availability
        # ------------------------------------------

        if result.get("stopped_early"):

            print(
                "Metadata population stopped early."
            )

            print(
                "Cursor preserved for retry."
            )

            return

        # ------------------------------------------
        # Determine Next Cursor
        # ------------------------------------------

        if (
            "next_after_item_id" not in result
            or "scan_complete" not in result
        ):

            print(
                "Missing pagination fields. "
                "Cursor not updated."
            )

            return

        try:

            next_cursor = int(
                result["next_after_item_id"]
            )

            if next_cursor < cursor:

                raise ValueError(
                    "Metadata cursor moved backwards."
                )

        except (TypeError, ValueError) as e:

            print(
                f"Invalid metadata cursor: {e}"
            )

            return

        # ------------------------------------------
        # Handle Completed Scan
        # ------------------------------------------

        if result.get("scan_complete"):

            next_cursor = 0

            print(
                "Metadata scan completed."
            )

            print(
                "Cursor reset for future updates."
            )

        # ------------------------------------------
        # Save Cursor
        # ------------------------------------------

        temporary_file = (
            METADATA_CURSOR_FILE.with_suffix(
                ".tmp"
            )
        )

        try:

            with open(
                temporary_file,
                "w"
            ) as file:

                json.dump(
                    {
                        "last_item_id": next_cursor
                    },
                    file
                )

            temporary_file.replace(
                METADATA_CURSOR_FILE
            )

        except OSError as e:

            print(
                f"Unable to save metadata cursor: {e}"
            )

            return

        print(
            f"Metadata cursor saved: {next_cursor}"
        )

        print(
            "Metadata population completed."
        )

    finally:

        collection_lock.release()


# ==================================================
# Scheduler
# ==================================================

def start_scheduler():

    scheduler = BlockingScheduler()

    # ----------------------------------------------
    # Initial Auction Collection
    # ----------------------------------------------

    print(
        "\n====================================="
    )

    print(
        "Azeroth Analytics Collector Starting"
    )

    print(
        "====================================="
    )

    automated_auction_collection()

    # ----------------------------------------------
    # Initial Metadata Population
    # ----------------------------------------------

    automated_metadata_population()

    # ----------------------------------------------
    # Auction Collection Schedule
    #
    # Every 6 Hours
    # ----------------------------------------------

    scheduler.add_job(
        automated_auction_collection,
        trigger="interval",
        hours=AUCTION_INTERVAL_HOURS,
        id="auction_collection",
        max_instances=1,
        coalesce=True,
        replace_existing=True
    )

    # ----------------------------------------------
    # Metadata Population Schedule
    #
    # Every 15 Minutes
    # ----------------------------------------------

    scheduler.add_job(
        automated_metadata_population,
        trigger="interval",
        minutes=METADATA_INTERVAL_MINUTES,
        id="metadata_population",
        max_instances=1,
        coalesce=True,
        replace_existing=True
    )

    # ----------------------------------------------
    # Scheduler Status
    # ----------------------------------------------

    print(
        "\n====================================="
    )

    print(
        "Azeroth Analytics Scheduler Active"
    )

    print(
        "====================================="
    )

    print(
        f"Auction snapshots: "
        f"every {AUCTION_INTERVAL_HOURS} hours"
    )

    print(
        f"Metadata population: "
        f"every {METADATA_INTERVAL_MINUTES} minutes"
    )

    print(
        f"Metadata batch size: "
        f"{METADATA_BATCH_SIZE} items"
    )

    print(
        "Metadata pagination: enabled"
    )

    print(
        "Persistent cursor: enabled"
    )

    print(
        "Collection lock: enabled"
    )

    # ----------------------------------------------
    # Start Scheduler
    # ----------------------------------------------

    try:

        scheduler.start()

    except (KeyboardInterrupt, SystemExit):

        print(
            "\nAzeroth Analytics scheduler stopped."
        )


# ==================================================
# Application Entry Point
# ==================================================

if __name__ == "__main__":

    start_scheduler()