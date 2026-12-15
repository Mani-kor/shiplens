"""Generate synthetic events; nothing here comes from a real retailer."""
import csv, random
from pathlib import Path
from datetime import datetime, timedelta

def generate(path=Path("data/demo.csv"), seed=71, count=3600):
    rng = random.Random(seed)
    cities = ["Hyderabad", "Visakhapatnam", "Vijayawada", "Bengaluru", "Chennai", "Pune"]
    modes = ["Standard", "Express"]
    start = datetime(2025, 1, 1)
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8") as handle:
        out = csv.writer(handle, lineterminator="\n")
        out.writerow(["order_id","city","delivery_type","order_status","order_date","expected_delivery_date","actual_delivery_date"])
        for i in range(count):
            city = rng.choice(cities)
            mode = rng.choice(modes)
            created = start + timedelta(days=i*180//count, minutes=rng.randrange(800))
            promised = created + timedelta(hours=24 if mode == "Express" else 48)
            chance = .09 + cities.index(city)*.022 + (.06 if mode == "Express" else 0) + (.07 if created.month >= 5 else 0)
            status = "Cancelled" if rng.random() < .055 else "Delivered"
            hours = rng.randint(1,23) if rng.random() < chance else -rng.randint(0,18)
            actual = (promised + timedelta(hours=hours)).isoformat() if status == "Delivered" and i % 97 != 0 else ""
            row = [f"SL-{i+1:05d}",city,mode,status,created.isoformat(),promised.isoformat(),actual]
            out.writerow(row)
            if i % 193 == 0:
                out.writerow(row)

if __name__ == "__main__":
    generate()
