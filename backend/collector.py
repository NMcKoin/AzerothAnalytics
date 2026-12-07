from apscheduler.schedulers.blocking import BlockingScheduler
from main import collect_commodities

scheduler = BlockingScheduler()

print("Initial Commodity Collection started...")
collect_commodities()
print("Initial Commodity Collection completed.")

scheduler.add_job(
    collect_commodities,
    "interval",
    hours=1
)

print("Scheduler started. Collecting commodities every hour.")
scheduler.start()