#!/usr/bin/env python3
"""Import public university data. Original implementation; Python standard library only.

All subjects must succeed before a new classroom snapshot can replace the old one.
No student, instructor, enrollment, or authentication data is retained.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone
import json
from pathlib import Path
import re
import time
from urllib.request import Request, urlopen
import xml.etree.ElementTree as ET
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://courses.illinois.edu/cisapp/explorer/schedule"
LIBRARY = "https://libdirectory.library.illinois.edu/Api"
BUILDINGS = {
    "Campus Instructional Facility": "cif",
    "Siebel Center for Comp Sci": "siebel-center-cs",
    "Electrical & Computer Eng Bldg": "ece-building",
    "Business Instructional Fac": "bif",
    "Business Instructional Facility": "bif",
    "Lincoln Hall": "lincoln-hall",
    "Siebel Center for Design": "siebel-center-design",
}
LIBRARIES = {1: "grainger-library", 80: "main-library", 9: "funk-aces-library",
             12: "ricker-library", 27: "music-performing-arts-library", 159: "orange-room"}


def download(url):
    for attempt in range(3):
        try:
            with urlopen(Request(url, headers={"User-Agent": "IllinoisSpaces/1.0 (public study schedules)"}), timeout=60) as response:
                return response.read()
        except Exception:
            if attempt == 2:
                raise
            time.sleep(2 ** attempt)


def minutes(value):
    match = re.fullmatch(r"(\d{1,2}):(\d{2})(AM|PM)", value.strip())
    if not match:
        raise ValueError("Unscheduled time")
    h, m, meridian = match.groups()
    if not 1 <= int(h) <= 12 or not 0 <= int(m) < 60:
        raise ValueError("Invalid time")
    return (int(h) % 12 + (12 if meridian == "PM" else 0)) * 60 + int(m)


def course_date(value):
    return datetime.strptime(value, "%m-%d-%yZ").date().isoformat()


def parse_subject(xml):
    root = ET.fromstring(xml)
    courses = root.find("cascadingCourses")
    if courses is None:
        raise ValueError("API response is missing cascadingCourses")
    result = []
    for course in courses:
        for section in course.findall("./detailedSections/detailedSection"):
            if section.findtext("sectionStatusCode") not in (None, "A"):
                continue
            for meeting in section.findall("./meetings/meeting"):
                location = BUILDINGS.get(meeting.findtext("buildingName", "").strip())
                room = meeting.findtext("roomNumber", "").strip()
                if not location or not room or room.lower() in ("n.a.", "arr", "tba"):
                    continue
                item = {"locationId": location, "room": room, "title": course.attrib["id"]}
                try:
                    days = re.sub(r"\s", "", meeting.findtext("daysOfTheWeek", ""))
                    if not days or set(days) - set("MTWRFSU"):
                        raise ValueError("Unscheduled days")
                    start, end = minutes(meeting.findtext("start", "")), minutes(meeting.findtext("end", ""))
                    first, last = course_date(section.findtext("startDate", "")), course_date(section.findtext("endDate", ""))
                    if end <= start or last < first:
                        raise ValueError("Invalid interval")
                    item.update(days=days, start=start, end=end, first=first, last=last)
                except (ValueError, TypeError):
                    # A known room with an unresolved meeting cannot be called free.
                    item["unresolved"] = True
                result.append(item)
    return result


def parse_calendar(calendar):
    if not calendar or not calendar.get("success"):
        raise ValueError("Library calendar unavailable")
    result = {}
    cutoff = (calendar.get("no_hours_date") or "9999-12-31")[:10]
    for day in calendar.get("nextSevenDays", []):
        key = datetime.strptime(day["date"], "%m/%d/%Y").date().isoformat()
        if key >= cutoff:
            continue
        intervals = []
        known = bool(day.get("hours"))
        midnight = datetime.fromisoformat(key)
        for item in day.get("hours", []):
            if item.get("startTime") and item.get("endTime"):
                start = int((datetime.fromisoformat(item["startTime"]) - midnight).total_seconds() / 60)
                end = int((datetime.fromisoformat(item["endTime"]) - midnight).total_seconds() / 60)
                if not 0 <= start < 1440 or not start < end <= 2880:
                    known = False
                else:
                    intervals.append([start, end])
            elif not re.search(r"closed", item.get("label", ""), re.I):
                known = False
        if known:
            result[key] = intervals
    return result


def flatten_units(units):
    for unit in units:
        yield unit
        yield from flatten_units(unit.get("child_units") or [])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--year", type=int)
    parser.add_argument("--term", choices=["spring", "summer", "fall", "winter"])
    parser.add_argument("--hours-only", action="store_true")
    parser.add_argument("--output", type=Path, default=ROOT / "src/data/schedules.json")
    args = parser.parse_args()
    today = datetime.now(ZoneInfo("America/Chicago")).date()
    year = args.year or today.year
    term = args.term or ("spring" if today.month <= 5 else "summer" if today.month <= 7 else "fall")
    config = json.loads((ROOT / "src/data/schedule-config.json").read_text())
    previous = json.loads(args.output.read_text()) if args.output.exists() else {"version": 1, "locations": {}}
    snapshot = previous if args.hours_only else {"version": 1, "locations": {}}
    now = datetime.now(timezone.utc).isoformat()
    if not args.hours_only:
        term_url = f"{BASE}/{year}/{term}"
        subjects = ET.fromstring(download(term_url + ".xml")).findall("./subjects/subject")
        if not subjects:
            raise ValueError("No subjects returned; previous data left intact")
        subject_ids = [s.attrib["id"] for s in subjects]
        def get_subject(subject):
            if not re.fullmatch(r"[A-Z0-9]+", subject):
                raise ValueError("Unexpected subject identifier")
            return parse_subject(download(f"{term_url}/{subject}.xml?mode=cascade"))
        print(f"Fetching all {len(subject_ids)} subjects for {term} {year} (3 requests at a time)", flush=True)
        all_meetings = []
        with ThreadPoolExecutor(max_workers=3) as pool:
            for index, meetings in enumerate(pool.map(get_subject, subject_ids), 1):
                all_meetings.extend(meetings)
                if index % 25 == 0:
                    print(f"Read {index}/{len(subject_ids)} subjects", flush=True)
        if not all_meetings:
            raise ValueError("No matching rooms; refusing to replace previous data")
        for location in set(BUILDINGS.values()):
            rooms = {}
            for item in all_meetings:
                if item["locationId"] != location:
                    continue
                room = rooms.setdefault(item["room"], {"number": item["room"], "meetings": [], "unresolved": False})
                if item.get("unresolved"):
                    room["unresolved"] = True
                else:
                    entry = {k: item[k] for k in ["title", "days", "start", "end", "first", "last"]}
                    if entry not in room["meetings"]:
                        room["meetings"].append(entry)
            snapshot["locations"][location] = {"rooms": sorted(rooms.values(), key=lambda r: r["number"])}
        snapshot["classes"] = {"updatedAt": now, "year": year, "term": term, "subjects": len(subjects),
                               "sourceUrl": f"https://courses.illinois.edu/schedule/{year}/{term}",
                               "calendar": config["academicTerms"].get(f"{year}-{term}")}
    # Building hours are editorial facts with explicit validity periods; never extrapolate.
    for location, settings in config["locations"].items():
        snapshot["locations"].setdefault(location, {})["hours"] = settings
    units = list(flatten_units(json.loads(download(f"{LIBRARY}/UnitsInGateway"))))
    by_id = {unit["unit_id"]: unit for unit in units}
    def get_library(pair):
        unit_id, location = pair
        unit = by_id[unit_id]
        dates = parse_calendar(unit["calendar"])
        # Include yesterday for overnight carry-over, plus the following two weeks.
        for offset in [-1, 7, 14]:
            day = today + timedelta(days=offset)
            calendar = json.loads(download(f"{LIBRARY}/SearchCalendar/{unit_id}/{day.year}/{day.month}/{day.day}"))
            dates.update(parse_calendar(calendar))
        return location, {"sourceUrl": "https://www.library.illinois.edu/library-hours/", "updatedAt": now,
                          "dates": dates, "periods": [], "note": "Library hours; individual services may close earlier."}
    with ThreadPoolExecutor(max_workers=3) as pool:
        for location, hours in pool.map(get_library, LIBRARIES.items()):
            snapshot["locations"].setdefault(location, {})["hours"] = hours
    snapshot["generatedAt"] = now
    args.output.parent.mkdir(parents=True, exist_ok=True)
    temp = args.output.with_suffix(".tmp")
    temp.write_text(json.dumps(snapshot, separators=(",", ":")) + "\n")
    temp.replace(args.output)
    print(f"Saved {sum(len(x.get('rooms', [])) for x in snapshot['locations'].values())} rooms and hours for {len(snapshot['locations'])} locations to {args.output}")


if __name__ == "__main__":
    main()
