# Competitor Shows Monitor

Web app for monitoring competitor textile shows (2027 snapshot).

Live: https://tkhozzo.github.io/competitor-shows-monitor/

## Develop

```bash
npm install
npm run dev
```

## Verify

```bash
npm run lint
npm test
npm run build
```

## Refresh the data snapshot

```bash
python3 scripts/import-data.py /path/to/competitor-show-monitor.xlsx
```

Reads sheet `2027` (headers in row 2) and writes `src/data/shows.json`.
Requires Python 3 and `openpyxl`.

Rules applied:
- Skips `tbc` rows, cancelled (`N/A`) rows, and loose note rows without a month.
- Trims country names and merges `United States` into `USA`.
- Merges `United Kingdom` into `UK`, and `Turkey` into `Turkiye`.
- Corrects `HomeDeco Kazakhstan` in `Almaty` to `Kazakhstan`.
- Corrects swapped entries where Country is `Hochiminh City` or `Ho Chi Minh City`: Country becomes `Vietnam` and City becomes `Ho Chi Minh City`.
- Changes `Utah` and `North Carolina` in the Country column to `USA`, keeping the state in the City field.
- Parses `Month` + `Date` into ISO `startDate` / `endDate`, keeping the original text as `dateDisplay`.
- Exhibitor list is `Available` only when the current exhibitor list cell is an `http(s)` URL.
- Messe Frankfurt internal columns (Z–AD) are never read into the output.
