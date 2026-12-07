from apscheduler.schedulers.blocking import BlockingScheduler
from main import collect_commodities

scheduler = BlockingScheduler()

scheduler.add_job(
    collect_commodities,
    "interval",
    hours=1
)

scheduler.start()