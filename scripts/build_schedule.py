#!/usr/bin/env python3
"""Build data/schedule.json from Fanny's private bsport calendar links.

Runs on GitHub Actions (see .github/workflows/schedule.yml), about once an hour.
The bsport links are PRIVATE: they are read from the GitHub secret
BSPORT_ICS_URLS (one link per line, one per studio) and never stored in the site.

Only group classes reach the website: an event is kept when its description
names one of the known studios below. Anything else (for example a private
appointment) is left out. Mysore Living Room dates come from data/mysore.json,
kids yoga (Peuteryoga / Kleuteryoga) dates from data/kids.json.
Classes that bsport does not sync (yet) are added by hand in
data/manual-classes.json; a bsport class at the same time and studio wins.
"""
import json, os, re, sys, urllib.request
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

AMS = ZoneInfo("Europe/Amsterdam")
STUDIOS = ["De Flow Studio", "Yogapoint", "Yoga Moves"]   # names as written in bsport descriptions
STYLES = [("mysore", "Ashtanga"), ("ashtanga", "Ashtanga"), ("vinyasa", "Vinyasa"),
          ("slow flow", "Slow Flow"), ("yin", "Yin")]
DAYS_AHEAD = 60
MYSORE_MINUTES = 90      # Mysore Living Room: 07:30-09:00
DEFAULT_MINUTES = 75     # used when a class has no end time
KEEP_AFTER_END = timedelta(hours=1)  # a class leaves the site 1 hour after it ends
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def unfold(text):
    return re.sub(r"\r?\n[ \t]", "", text).splitlines()


def unescape(v):
    return v.replace("\\n", "\n").replace("\\N", "\n").replace("\\,", ",").replace("\\;", ";").replace("\\\\", "\\")


def parse_dt(params, value):
    if "VALUE=DATE" in params and "T" not in value:
        return None  # all-day item, not a class
    if value.endswith("Z"):
        return datetime.strptime(value, "%Y%m%dT%H%M%SZ").replace(tzinfo=timezone.utc).astimezone(AMS)
    m = re.search(r"TZID=([^;:]+)", params)
    tz = ZoneInfo(m.group(1)) if m else AMS
    return datetime.strptime(value[:15], "%Y%m%dT%H%M%S").replace(tzinfo=tz).astimezone(AMS)


def events(ics):
    ev = None
    for line in unfold(ics):
        if line == "BEGIN:VEVENT":
            ev = {}
        elif line == "END:VEVENT":
            if ev is not None:
                yield ev
            ev = None
        elif ev is not None and ":" in line:
            key, value = line.split(":", 1)
            name, _, params = key.partition(";")
            ev[name.upper()] = (params, value)


def to_class(ev):
    if "DTSTART" not in ev or "STATUS" in ev and ev["STATUS"][1].upper() == "CANCELLED":
        return None
    start = parse_dt(*ev["DTSTART"])
    if start is None:
        return None
    title = unescape(ev.get("SUMMARY", ("", ""))[1]).strip()
    desc = unescape(ev.get("DESCRIPTION", ("", ""))[1])
    studio = next((s for s in STUDIOS if s.lower() in desc.lower() or s.lower() in title.lower()), None)
    if not studio:
        return None  # not a studio group class: keep it off the site
    low = title.lower()
    style = next((nice for key, nice in STYLES if key in low), re.sub(r"\s*\(.*?\)\s*", " ", title).replace(" Yoga", "").strip())
    lang = re.search(r"\((ENG|EN|NL|FR|PT)\)", title, re.I)
    end = parse_dt(*ev["DTEND"]) if "DTEND" in ev else None
    if end is None or end <= start:
        end = start + timedelta(minutes=DEFAULT_MINUTES)
    return {"start": start.isoformat(), "end": end.isoformat(), "style": style, "studio": studio,
            "lang": lang.group(1).upper() if lang else "",
            "address": unescape(ev.get("LOCATION", ("", ""))[1]).strip()}


def local_end(m, start, minutes):
    """End time of an entry in data/*.json: its "end" ("HH:MM" or a full date-time), else start + minutes."""
    e = m.get("end")
    if e:
        if len(e) <= 5:
            h, mi = e.split(":")
            return start.replace(hour=int(h), minute=int(mi))
        return datetime.fromisoformat(e).replace(tzinfo=AMS)
    return start + timedelta(minutes=minutes)


def main():
    urls = [u.strip() for u in os.environ.get("BSPORT_ICS_URLS", "").splitlines() if u.strip()]
    if not urls:
        sys.exit("BSPORT_ICS_URLS is empty: add the bsport calendar links as a GitHub secret.")
    now = datetime.now(AMS)
    horizon = now + timedelta(days=DAYS_AHEAD)
    found, seen = [], set()
    for url in urls:
        url = re.sub(r"^webcal://", "https://", url)
        req = urllib.request.Request(url, headers={"User-Agent": "still-moving-yoga-schedule"})
        with urllib.request.urlopen(req, timeout=30) as r:
            ics = r.read().decode("utf-8", "replace")
        for ev in events(ics):
            c = to_class(ev)
            if c and now <= datetime.fromisoformat(c["end"]) + KEEP_AFTER_END and datetime.fromisoformat(c["start"]) <= horizon and (c["start"], c["studio"]) not in seen:
                seen.add((c["start"], c["studio"]))
                found.append(c)
    mysore_file = os.path.join(ROOT, "data", "mysore.json")
    if os.path.exists(mysore_file):
        for m in json.load(open(mysore_file, encoding="utf-8")):
            start = datetime.fromisoformat(m["start"]).replace(tzinfo=AMS)
            end = local_end(m, start, MYSORE_MINUTES)
            if now <= end + KEEP_AFTER_END:  # every planned Mysore Saturday is shown, also beyond the 60-day window
                c = {"start": start.isoformat(), "end": end.isoformat(), "style": "Mysore", "studio": "Mysore Living Room",
                     "lang": "", "address": "", "full": bool(m.get("full"))}
                if m.get("note"):
                    c["note"] = m["note"]
                found.append(c)
    kids_file = os.path.join(ROOT, "data", "kids.json")
    if os.path.exists(kids_file):
        for m in json.load(open(kids_file, encoding="utf-8")):
            start = datetime.fromisoformat(m["start"]).replace(tzinfo=AMS)
            end = local_end(m, start, DEFAULT_MINUTES)
            if now <= end + KEEP_AFTER_END:  # every planned kids lesson is shown, also beyond the 60-day window
                c = {"start": start.isoformat(), "end": end.isoformat(), "style": m["type"], "studio": "Kids yoga",
                     "lang": "", "address": "", "full": bool(m.get("full"))}
                if m.get("note"):
                    c["note"] = m["note"]
                found.append(c)
    manual_file = os.path.join(ROOT, "data", "manual-classes.json")
    if os.path.exists(manual_file):
        for m in json.load(open(manual_file, encoding="utf-8")):
            start = datetime.fromisoformat(m["start"]).replace(tzinfo=AMS)
            end = local_end(m, start, DEFAULT_MINUTES)
            if now <= end + KEEP_AFTER_END and start <= horizon and (start.isoformat(), m["studio"]) not in seen:
                seen.add((start.isoformat(), m["studio"]))
                c = {"start": start.isoformat(), "end": end.isoformat(), "style": m["style"], "studio": m["studio"],
                     "lang": m.get("lang", ""), "address": m.get("address", "")}
                for key in ("title", "room", "url", "note"):
                    if m.get(key):
                        c[key] = m[key]
                found.append(c)
    found.sort(key=lambda c: c["start"])
    out_file = os.path.join(ROOT, "data", "schedule.json")
    if os.path.exists(out_file):
        with open(out_file, encoding="utf-8") as f:
            if json.load(f).get("classes") == found:
                print(f"{len(found)} classes, unchanged")
                return  # nothing new: avoid an hourly commit that only bumps "updated"
    out = {"updated": now.isoformat(timespec="minutes"), "classes": found}
    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print(f"{len(found)} classes written")


if __name__ == "__main__":
    main()
