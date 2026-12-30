#!/usr/bin/env python3
"""Import the Competitor Show Monitor workbook into src/data/shows.json.

Usage:
    python3 scripts/import-data.py [path/to/competitor-show-monitor.xlsx]

Defaults to ../competitor-show-monitor.xlsx relative to the project root.
Only columns A-Y are read; the Messe Frankfurt internal columns Z-AD are never
loaded into the output.
"""
from __future__ import annotations

import calendar
import json
import re
import sys
from collections import Counter
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_INPUT = ROOT.parent / "competitor-show-monitor.xlsx"
OUTPUT = ROOT / "src" / "data" / "shows.json"
SHEET = "2027"
YEAR = 2027
HEADER_ROW = 2
FIRST_DATA_ROW = 3

# Column letters -> output field. Z-AD intentionally absent.
COLUMNS = {
    "month": "A",
    "date": "B",
    "name": "C",
    "organizer": "D",
    "location": "E",
    "city": "F",
    "country": "G",
    "frequency": "H",
    "nextEdition": "I",
    "productGroups": "J",
    "applicationAreas": "K",
    "spaceSqm": "L",
    "numExhibitors": "M",
    "exhibitorCountries": "N",
    "numAttendees": "O",
    "attendeeCountries": "P",
    "website": "Q",
    "currentList": "S",
    "pastList": "T",
    "remarks": "W",
    "flagship": "Y",
}

MONTHS = {
    "jan": 1, "feb": 2, "mar": 3, "apr": 4, "may": 5, "jun": 6,
    "jul": 7, "aug": 8, "sep": 9, "sept": 9, "oct": 10, "nov": 11, "dec": 12,
}
MONTH_ABBR = {v: k.capitalize() for k, v in MONTHS.items() if k != "sept"}

COUNTRY_ALIASES = {
    "united states": "USA",
    "uk": "UK",
    "united kingdom": "UK",
    "turkey": "Turkiye",
    "turkiye": "Turkiye",
    "hochiminh city": "Vietnam",
    "ho chi minh city": "Vietnam",
    "utah": "USA",
    "north carolina": "USA",
}
US_STATES = {"utah": "Utah", "north carolina": "North Carolina"}
US_STATE_ABBR = {"Utah": "ut", "North Carolina": "nc"}
HCMC_COUNTRY_VALUES = {"hochiminh city", "ho chi minh city"}


def clean_text(value):
    if value is None:
        return None
    if isinstance(value, float):
        value = int(round(value)) if abs(value - round(value)) < 1e-6 else value
    text = str(value).replace("\u00a0", " ")
    text = re.sub(r"\s+", " ", text).strip()
    return text or None


def normalize_country(value):
    text = clean_text(value)
    if text is None:
        return None
    return COUNTRY_ALIASES.get(text.lower(), text)


def normalize_city(country_value, city_value):
    """Fix entries where a city or US state was recorded in the Country column."""
    country = clean_text(country_value)
    city = clean_text(city_value)
    key = (country or "").lower()
    if key in HCMC_COUNTRY_VALUES:
        if city is None or city.lower() in {"vietnam", "hochiminh city", "ho chi minh city", "ho chi minh"}:
            return "Ho Chi Minh City"
        return city
    if city and city.lower() in {"hochiminh city", "ho chi minh"}:
        return "Ho Chi Minh City"
    if key in US_STATES:
        state = US_STATES[key]
        if city is None:
            return state
        parts = [part.strip().lower() for part in city.split(",")]
        if state.lower() in parts or US_STATE_ABBR[state] in parts[1:]:
            return city
        return f"{city}, {state}"
    return city


def is_http(value) -> bool:
    return isinstance(value, str) and value.strip().lower().startswith(("http://", "https://"))


def website_url(cell):
    value = clean_text(cell.value)
    if value and is_http(value):
        return value
    link = cell.hyperlink.target if cell.hyperlink else None
    if link and is_http(link):
        return link.strip()
    if value and " " not in value and "|" not in value and "." in value:
        return "https://" + value
    return None


DATE_RE = re.compile(
    r"^(\d{1,2})\s*(?:([A-Za-z]+)\s*)?(?:-\s*(\d{1,2})\s*([A-Za-z]+)?)?$"
)


def parse_dates(month_label: str, date_text: str):
    """Return (start, end) ISO dates for a 2027 date string."""
    text = date_text.replace("\u2013", "-").replace("\u2014", "-").replace("\u00a0", " ").strip()
    m = DATE_RE.match(text)
    if not m:
        raise ValueError(f"Unparseable date {date_text!r}")
    d1 = int(m.group(1))
    mon1_txt = m.group(2)
    d2 = int(m.group(3)) if m.group(3) else d1
    mon2_txt = m.group(4)

    sheet_month = MONTHS.get(month_label.strip().lower())
    if mon1_txt:
        mon1 = MONTHS.get(mon1_txt.lower())
    elif mon2_txt:
        mon1 = MONTHS.get(mon2_txt.lower())
    else:
        mon1 = sheet_month
    mon2 = MONTHS.get(mon2_txt.lower()) if mon2_txt else mon1
    if mon1 is None or mon2 is None:
        raise ValueError(f"Unknown month in {date_text!r}")
    if sheet_month is not None and mon1 != sheet_month:
        raise ValueError(f"Month column {month_label!r} disagrees with date {date_text!r}")

    end_year = YEAR + 1 if mon2 < mon1 else YEAR
    start = f"{YEAR:04d}-{mon1:02d}-{d1:02d}"
    end = f"{end_year:04d}-{mon2:02d}-{d2:02d}"
    if d1 > calendar.monthrange(YEAR, mon1)[1] or d2 > calendar.monthrange(end_year, mon2)[1]:
        raise ValueError(f"Day out of range in {date_text!r}")
    if end < start:
        raise ValueError(f"End before start in {date_text!r}")
    return start, end


def main() -> int:
    src = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_INPUT
    wb = openpyxl.load_workbook(src, data_only=True)
    ws = wb[SHEET]

    headers = {letter: clean_text(ws[f"{letter}{HEADER_ROW}"].value) for letter in COLUMNS.values()}
    expected = {
        "A": "Month", "B": "Date", "C": "Trade show/ Conference", "G": "Country",
        "S": "Exhibitor List (Current)", "Y": "Flagship",
    }
    for letter, name in expected.items():
        if headers[letter] != name:
            raise SystemExit(f"Unexpected header in column {letter}: {headers[letter]!r} (expected {name!r})")

    shows = []
    excluded = Counter()
    usa_merged = 0
    country_fixes = Counter()
    country_normalized = Counter()

    for row in range(FIRST_DATA_ROW, ws.max_row + 1):
        cell = {key: ws[f"{letter}{row}"] for key, letter in COLUMNS.items()}
        raw = {key: c.value for key, c in cell.items()}
        if all(v is None for v in raw.values()):
            continue
        month = clean_text(raw["month"])
        name = clean_text(raw["name"])
        if month is None:
            excluded["loose note rows"] += 1
            continue
        if month.lower() == "tbc":
            excluded["tbc"] += 1
            continue
        if month.upper() == "N/A" or (clean_text(raw["date"]) or "").lower() == "cancelled":
            excluded["cancelled"] += 1
            continue
        if month.lower() not in MONTHS or not name:
            excluded["other invalid rows"] += 1
            print(f"Skipping row {row}: month={month!r} name={name!r}")
            continue

        date_display = clean_text(raw["date"])
        start, end = parse_dates(month, date_display)

        country_raw = raw["country"]
        country = normalize_country(country_raw)
        cleaned_country = clean_text(country_raw)
        if name.lower() == "homedeco kazakhstan" and (clean_text(raw["city"]) or "").lower() == "almaty":
            country = "Kazakhstan"
        if cleaned_country and country != cleaned_country:
            country_normalized[f"{cleaned_country} -> {country}"] += 1
        if isinstance(country_raw, str) and country_raw.strip().lower() == "united states":
            usa_merged += 1
        if isinstance(country_raw, str) and clean_text(country_raw) != country_raw:
            country_fixes[f"{country_raw!r} -> {country!r}"] += 1

        current = raw["currentList"]
        available = is_http(current)
        past = raw["pastList"]

        flag = (clean_text(raw["flagship"]) or "").lower()

        shows.append({
            "id": f"r{row}",
            "sourceRow": row,
            "name": name,
            "month": MONTH_ABBR[MONTHS[month.lower()]],
            "dateDisplay": date_display,
            "startDate": start,
            "endDate": end,
            "country": country,
            "city": normalize_city(country_raw, raw["city"]),
            "location": clean_text(raw["location"]),
            "organizer": clean_text(raw["organizer"]),
            "frequency": clean_text(raw["frequency"]),
            "nextEdition": clean_text(raw["nextEdition"]),
            "productGroups": clean_text(raw["productGroups"]),
            "applicationAreas": clean_text(raw["applicationAreas"]),
            "spaceSqm": clean_text(raw["spaceSqm"]),
            "numExhibitors": clean_text(raw["numExhibitors"]),
            "exhibitorCountries": clean_text(raw["exhibitorCountries"]),
            "numAttendees": clean_text(raw["numAttendees"]),
            "attendeeCountries": clean_text(raw["attendeeCountries"]),
            "website": clean_text(raw["website"]),
            "websiteUrl": website_url(cell["website"]),
            "exhibitorListStatus": "Available" if available else "Not Available",
            "exhibitorListUrl": current.strip() if available else None,
            "pastExhibitorListUrl": past.strip() if is_http(past) else None,
            "remarks": clean_text(raw["remarks"]),
            "flagship": flag in {"y", "flagship", "yes"},
        })

    shows.sort(key=lambda s: (s["startDate"], s["name"].lower()))
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(shows, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    avail = sum(1 for s in shows if s["exhibitorListStatus"] == "Available")
    print(f"Input: {src}")
    print(f"Output: {OUTPUT}")
    print(f"Imported shows: {len(shows)}")
    print(f"Excluded rows: {sum(excluded.values())} {dict(excluded)}")
    print(f"Exhibitor list Available: {avail}, Not Available: {len(shows) - avail}")
    print(f"'United States' merged into 'USA': {usa_merged}")
    print(f"Country normalization: {dict(country_normalized)}")
    print(f"Country whitespace fixes: {dict(country_fixes)}")
    print(f"Flagship shows: {sum(1 for s in shows if s['flagship'])}")
    print(f"Countries: {len({s['country'] for s in shows})}")
    by_month = Counter(s["startDate"][:7] for s in shows)
    print(f"By start month: {dict(sorted(by_month.items()))}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
