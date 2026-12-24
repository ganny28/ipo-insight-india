# IPO Insight India

**AI-assisted IPO research and analytics dashboard** | Personal portfolio project by **Ganesh Kumbhar**, MCA (Data Science), SPPU

🌐 **[IPO Insight India — live IPO research dashboard](https://ipoinsight.hexname.com/)** · [Cloudflare live mirror](https://ipoinsightindia.pages.dev/) · [LinkedIn project launch](https://lnkd.in/p/dAe4z5Ph)

**Explore:** [IPO listing gain calculator](https://ipoinsight.hexname.com/calculator.html) · [IPO guide in Marathi](https://ipoinsight.hexname.com/ipo-marathi.html) · [About IPO Insight India and its methodology](https://ipoinsight.hexname.com/project.html)

## Dashboard preview

[![Actual IPO Insight India dashboard, captured 25 December 2026](ipo-dashboard-preview-2026-12-25.jpg)](https://ipoinsight.hexname.com/)

*Actual screenshot of the deployed dashboard (25 December 2026). Click the image to open the live website. Displayed figures are a dated research snapshot, not live market data.*

## Overview

IPO Insight India brings published Indian IPO information into a single accessible dashboard. The project focuses on data collection, validation, financial analysis, visualization and automated maintenance rather than stock tips or trading execution.

## Features

- **IPO tracker and calendar:** open, upcoming and closed offerings, price bands, lot sizes and issue dates.
- **Financial screener:** a transparent five-condition screen using published financial statements and comparable valuations.
- **Subscription analytics:** retail, QIB, NII and total subscription, with source dates and recorded history.
- **IPO comparison:** compare up to three offerings and illustrative bid costs.
- **Listing performance:** verified issue and listing-day prices where available, with gross return and P/L per lot.
- **Personal research tools:** watchlist, research notes, application tracker, deadline radar and lot calculator.
- **Data health:** source coverage, timestamps, missing-data indicators and original reference links.

## Architecture


authoritative offer documents / exchange publications → source verification and normalization → owner-private research snapshot → signed synchronization → public dashboard → scheduled health checks

The live site uses a web dashboard and managed backend data store. The public site is separated from the owner-only maintenance workflow. The maintenance system validates timestamps and counts and preserves the last verified data if a refresh fails. Personal watchlists and decisions remain browser-local.

## Financial screening methodology

A company appears in the criteria-match section only when all five disclosed conditions are supported by comparable sourced figures:

1. Latest comparable fiscal-year revenue is higher than the preceding year.
2. Latest profit after tax is positive and higher than the preceding year.
3. Operating cash flow is positive.
4. Debt-to-equity is non-negative and at most 1.
5. Historical upper-band offer P/E is at or below a meaningful, disclosed positive peer benchmark.

Missing or non-comparable values do not qualify. Results are alphabetical rather than a recommendation ranking.

## Data and automation

| Stage | Approach |
| --- | --- |
| Discovery | NSE/BSE publications, SEBI filings and issuer offer documents; corroborating public sources when necessary |
| Validation | Reuse company identifiers, check financial units, retain actual source dates, avoid fabricated values |
| Refresh | Scheduled research snapshots at 10:00, 13:00 and 16:00 IST |
| Verification | Scheduled follow-up checks, private/public count and timestamp comparison, safe retry on recoverable errors |
| Delivery | Public dashboard with HTTPS and a custom domain; alerts to the project owner for noteworthy research matches or material failures |

Data updates are scheduled, **not a real-time exchange feed**. Exact source availability varies. The website shows missing observations rather than replacing them with zero.

## Validation and limitations

The project has been functionally checked for dashboard loading, search, financial filters, subscription chart, comparison, watchlist, lot calculation and listing views. Ongoing maintenance still depends on source availability, automation permissions and hosting/DNS availability. The tool provides educational information only; it does not execute trades, predict returns, publish GMP or provide investment recommendations. IPO allotment and returns are uncertain.

## Portfolio and repository scope

This public repository documents the deployed project. Production credentials, private database contents and privileged synchronization configuration are intentionally excluded. The live application is available through the demo link above. This is an AI-assisted personal learning project, not a commercial brokerage or investment advisory service.

## Author

**Ganesh Kumbhar** — MCA Data Science student, Savitribai Phule Pune University (SPPU).

[Live website](https://ipoinsight.hexname.com/) · [LinkedIn](https://www.linkedin.com/in/ganesh-kumbhar-193989228/)

Feedback and constructive suggestions are welcome.


## Copyright and repository rights

**© 2026 Ganesh Kumbhar | IPO Insight India. All Rights Reserved.**

This notice applies only to the original project design and code, to the extent of applicable rights. Third-party data, offer documents, names, trademarks and materials remain subject to their respective owners’ rights and terms. No ownership of third-party material is claimed. Public visibility does not grant a general open-source license; GitHub’s platform terms still apply.
