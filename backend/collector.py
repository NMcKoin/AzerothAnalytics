# --------------------------------------------------
# Auction Collector Scheduler
#
# Purpose:
# Runs the auction collection process on a
# recurring schedule.
#
# Workflow:
# 1. Perform an initial collection on startup
# 2. Collect new auction snapshots every 6 hours
# 3. Collect Missing MetaData (Icons and Names) every 30 minutes
# 4. Store results in the database/cache
# --------------------------------------------------


from apscheduler.schedulers.blocking import (
    BlockingScheduler
)

from main import (
    collect_auctions,
    populate_metadata
)

# Create scheduler
scheduler = BlockingScheduler()

print(
    "Initial auction collection started..."
)

collect_auctions()

print(
    "Initial auction collection completed."
)

print(
    "Initial metadata population started..."
)

populate_metadata()

print(
    "Initial metadata population completed."
)

# Auctions every 6 hours
scheduler.add_job(
    collect_auctions,
    "interval",
    hours=6
)

# Metadata every 30 minutes
scheduler.add_job(
    populate_metadata,
    "interval",
    minutes=30
)

print(
    "Scheduler started."
)

scheduler.start()