#!/usr/bin/env python3
"""Generate fake SLURM accounting data for the sacct shims.

Writes (next to this script, under data/):
  jobs.csv    one row per job: user,submit,start,end,planned,nnodes,ncpus,ntasks,nodelist,partition,totalcpu,reqmem,maxrss
  logins.txt  `last -F`-style login lines (users with still-logged-in at the end)

Regenerate any time: python3 ~/sacct-fake/gen.py
"""
import csv
import datetime
import os
import pathlib
import random

HERE = pathlib.Path(__file__).resolve().parent
DATA = HERE / "data"
DATA.mkdir(exist_ok=True)

USERS = {
    "alces": 1.0,       # weight of job volume
    "staff": 0.35,
    "visitor": 0.15,
}
PARTITIONS = ["general"]
NODELISTS = ["login-01", "login-02", "login-[01-02]"]

now = datetime.datetime.now()
end = now


def iso(dt):
    return dt.strftime("%Y-%m-%dT%H:%M:%S")


def hmss(td):
    s = int(td.total_seconds())
    return f"{s//3600:02d}:{(s%3600)//60:02d}:{s%60:02d}"


rows = []
rid = 1000050
for name, weight in USERS.items():
    n_jobs = max(2, int(60 * weight))
    for _ in range(n_jobs):
        rid += random.randint(1, 6)
        # 90-day spread, recent-heavy
        age = int(abs(random.random() - random.random()) * 90)
        submitted = now - datetime.timedelta(days=age, hours=random.randint(0, 12), minutes=random.randint(0, 59))
        queue = datetime.timedelta(minutes=random.randint(0, 40), seconds=random.randint(0, 59))
        start = submitted + queue
        run = datetime.timedelta(hours=random.randint(0, 6), minutes=random.randint(1, 55), seconds=random.randint(0, 59))
        running = submitted > now - datetime.timedelta(hours=6) and random.random() < 0.4
        end = "Unknown" if running else iso(start + run)
        nodes = random.choices([1, 1, 1, 2], weights=[70, 15, 10, 5])[0]
        cpus = random.choices([1, 4, 8, 16], weights=[40, 30, 20, 10])[0]
        ntasks = cpus * random.choice([1, 1, 2])
        nodelist = NODELISTS[0] if nodes == 1 else NODELISTS[2]
        totalcpu = f"{run.days}-{run.seconds//3600:02d}:{(run.seconds%3600)//60:02d}:{run.seconds%60:02d}"
        reqmem = f"{random.choice([1, 2, 4, 8])}G"
        maxrss = f"{random.uniform(0.1, REQ_MEM_GIB) if (REQ_MEM_GIB := int(reqmem[:-1])) > 0 else 0:.2f}G"
        rows.append({
            "user": name,
            "submit": iso(submitted),
            "start": iso(start),
            "end": end,
            "planned": hmss(queue),
            "nnodes": nodes,
            "ncpus": cpus,
            "ntasks": ntasks,
            "nodelist": nodelist,
            "partition": random.choice(PARTITIONS),
            "totalcpu": totalcpu,
            "reqmem": reqmem,
            "maxrss": maxrss,
        })

with (DATA / "jobs.csv").open("w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
    w.writeheader()
    w.writerows(rows)

# logins: alces active right now; staff logged in this morning; visitor last week
day = lambda n: (now - datetime.timedelta(days=n)).strftime("%a %b %d %H:%M:%S %Y")
nowish = now.strftime("%a %b %d %H:%M:%S %Y")
logins = [
    f"alces console alcess-imac {day(0)} still logged in",
    f"alces ttys001 alcess-imac {day(3)} - {day(2)} (1+06:12:44)",
    f"staff ttys002 10.150.0.42 {day(1)} - {day(1)} (02:11:03)",
    f"visitor sshd 10.150.0.51 {day(9)} - {day(9)} (00:22:41)",
    "wtmp begins {0}".format(day(120)),
]
(DATA / "logins.txt").write_text("\n".join(logins) + "\n")

print(f"jobs.csv: {len(rows)} rows | logins.txt: {len(logins)} lines -> {DATA}")
