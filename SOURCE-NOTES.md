# IPO Insight India — public frontend source

Creator: Ganesh Kumbhar

These files are the actual browser-delivered frontend of the public dashboard, version 9, exported December 21, 2026. They include interface markup, CSS, research/filtering and local-device features, as well as PWA installation and an offline notice.

Production: https://ipoinsight.hexname.com/

This is a frontend-only source release. The live service's read-only /api/snapshot, /api/research and /api/history endpoints provide scheduled data; a local static server alone does not supply these endpoints. The private data ingestion service, signing configuration, database, credentials, automation configuration and hosting identity are deliberately excluded. This repository is a portfolio code reference rather than an independent deployable data service.

Financial information is educational and not an investment recommendation. No license to redistribute third-party data is granted here.
