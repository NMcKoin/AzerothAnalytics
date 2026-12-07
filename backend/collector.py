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