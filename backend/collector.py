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
# 3. Store results in the database
# --------------------------------------------------


from apscheduler.schedulers.blocking import (
    BlockingScheduler
)

from main import (
    collect_auctions
)

scheduler = BlockingScheduler()

print(
    "Initial Forever auction collection started..."
)

collect_auctions()

print(
    "Initial Forever auction collection completed."
)

scheduler.add_job(
    collect_auctions,
    "interval",
    hours=6
)

print(
    "Scheduler started. Collecting Forever PvP market snapshots every 6 hours."
)

scheduler.start()