---
title: Market Watchdog
englishTitle: Following U.S. stock prices, filings and news
category: ai-tools
repositoryVisibility: public
visual: pipeline
order: 3
status: Public source · Read-only
technicalTitle: When is a story worth a second look?
statusDetail: I keep a record of each event, its sources and when I last saw it. The program checks for changes before sending another alert. An optional language model can help review the material and prepare a report.
description: A read-only tool I wrote to group stock prices, filings and news by event and cut down on repeated alerts.
summary: A company makes one announcement and several outlets pick it up. I wanted to know what the later stories actually added, so I grouped the reporting, filings and price data by event.
githubUrl: https://github.com/jasperjlou/market-watchdog
launched: "September 2026"
lastVerified: 2026-09-29
metrics: []
pipeline:
  - title: Collect the data
    detail: Read prices, company filings and news.
  - title: Calculate indicators
    detail: Record sources and times, then calculate returns, moving averages and changes in volatility and volume.
  - title: Check the sources
    detail: Assign one of five levels, L0 through L4, based on the available evidence.
  - title: Review
    detail: A model can review selected events. The program checks what comes back.
  - title: Look for changes
    detail: Compare the latest material with previous records and remove repeats from the daily and weekly reports.
features:
  - index: "01"
    title: Data sources
    description: I used Moomoo OpenD first and marked prices from yfinance when I needed a fallback. The optional IBKR connection is read-only and off by default.
  - index: "02"
    title: Looking for an explanation
    description: When a price or trading volume changes, I look for filings and news from the same period. A price chart alone can’t tell me what happened.
  - index: "03"
    title: Repeat stories
    description: I record what moved, in which direction, the level of the alert, the supporting material and the time of the previous alert. The next story has to add something new.
  - index: "04"
    title: Model review
    description: A model can summarize a set of sources after the initial checks. The program checks its response too.
  - index: "05"
    title: Separate services
    description: The program can still collect data if the model or messaging service goes offline.
  - index: "06"
    title: Read-only access
    description: The account and position interfaces only read data. The tool cannot place orders.
engineering:
  - title: Timestamps
    detail: I keep the provider and collection time with each quote so I can spot an old snapshot.
  - title: Permissions
    detail: Code and configuration control what the program can do. The model cannot grant itself permissions.
  - title: Event history
    detail: I store the source material and alert history separately from the text of a notification.
  - title: Optional services
    detail: Portfolio snapshots and messaging each have separate settings. I can collect and compare data without either.
principles:
  - I built this tool for reading and alerts. It cannot trade or give investment advice.
  - Model output goes through the same permission and evidence checks.
  - I left my personal financial data, credentials and private messages out of the public code.
  - The optional IBKR connection is read-only and off by default.
stack:
  - Python
  - Moomoo OpenD
  - yfinance
  - YAML policy
  - pytest
  - GitHub Actions
evidence:
  - label: Repository architecture
    url: https://github.com/jasperjlou/market-watchdog#current-system-topology
  - label: Market data policy
    url: https://github.com/jasperjlou/market-watchdog/blob/main/config/market_data.yaml
  - label: Runtime isolation notes
    url: https://github.com/jasperjlou/market-watchdog/blob/main/docs/runtime_isolation.md
  - label: CI workflow
    url: https://github.com/jasperjlou/market-watchdog/actions/workflows/tests.yml
---

When I followed U.S. stocks, I kept seeing the same announcement under several headlines. After a few alerts, I had to open each story just to work out whether anything had changed.

I wrote Market Watchdog to put the announcement, the coverage and the price history together. Each item keeps its source and timestamp, so a new report can be compared with what I’ve already seen.
