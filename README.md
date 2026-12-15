# ShipLens • Delivery reliability lab

A portfolio-ready analytics dashboard for a last-mile operations team. It answers: **where should an operations analyst investigate late orders first?**

- Interactive city, service level and month filters.
- Delivery reliability, cancellation rate, city comparison and a configurable watchlist.
- Clear data-quality reporting for duplicates, conflicting order IDs and missing delivery timestamps.
- Local CSV upload: uploaded data stays in the browser and is not sent to a server.

## Data and method

The bundled data is reproducible **synthetic** Indian e-commerce data. It is not Amazon data and its city rates must not be presented as business findings. `generate.py` generates the CSV using Python's standard library. A supported CSV requires `order_id,city,order_status,expected_delivery_date,actual_delivery_date`; optional `delivery_type,order_date` enable filtering. Use ISO dates/times. Times without an explicit timezone are interpreted as UTC; use compatible timezones across a file. This app also accepts the corresponding headers in the synthetic logistics CSV.

Reporting counts unique usable orders. Exact matches across analytics fields are collapsed; IDs with conflicting analytics fields are quarantined. Blank IDs are excluded. On-time includes delivery exactly at the promised time. Late rate uses delivered orders with both dates present; cancellation rate uses all retained orders in the selected slice. Data-quality counts cover the whole loaded file.

The watchlist is **descriptive, not a forecast**. It flags city and service-level groups with at least the selected delivery count and a historical late rate above the selected threshold. Investigate root causes before recommending operational changes. Next useful upgrade: use only data available before dispatch, evaluate a forecast on a later holdout period, and compare it against this baseline.

## Run locally

```sh
python3 generate.py
python3 -m http.server 8000
```

Open http://localhost:8000. To test: `node --test test.mjs` (Node 18+).

## Deploy

This is a static site with no API keys or server dependencies. The working-tree root can be published by GitHub Pages from a branch, or by any static host. For GitHub Pages, push to a repository you control, enable Pages from the repository's Settings, and select the branch and root folder. The bundled data is already generated in the repository; no Python build is required by the host.
