# IPO Insight India — Operations and continuity

Last reviewed: 25 December 2026. This guide documents the current architecture; always check provider dashboards for current status and rules.

## Current architecture

- Primary website and public data host: https://ipoinsight.hexname.com/
- Existing Cloudflare Pages mirror: https://ipoinsightindia.pages.dev/
- The published GitHub Pages source is the docs/ folder on main. Keep the original domain working; the mirror refreshes its public data from the original host. Do not change the canonical URL or redirect the original domain on a review-in-progress assumption.
- The public repository does not need personal information, payment details, production credentials or additional API tokens. Never commit these.

## Monitoring and recovery

Open the [GitHub Actions dashboard](https://github.com/ganny28/ipo-insight-india/actions). Check the latest IPO data refresh, website health and automatic recovery, and verified public backup runs. A green run is useful evidence but does not prove that every source is current. Check the dashboard's actual update timestamp and source coverage; missing financial data must remain visibly missing. Never substitute fabricated numbers. If a workflow fails, inspect its logs and rerun only after identifying the issue. Keep the latest verified backup before any change. GitHub-hosted workflows are independent of ChatGPT but remain subject to GitHub availability, account settings, workflow enablement and usage policies. Check them regularly rather than assuming indefinite operation.

## Rebuild the Cloudflare mirror safely

1. Open [Cloudflare deployment package](https://github.com/ganny28/ipo-insight-india/actions/workflows/cloudflare-package.yml), choose Run workflow on main, and wait for Success.
2. Open the run's Artifacts section and download cloudflare-ready. Extract the downloaded outer archive to obtain ipoinsight-cloudflare.zip. Packages expire after 30 days; run the workflow again to obtain a fresh package.
3. Sign in to the existing Cloudflare account, select Workers & Pages, open the existing ipoinsightindia project, select Create deployment and upload the inner ZIP. Prefer a preview first if available. Deploy to Production only when ready; do not create a replacement project or change the current hostname. [Official Direct Upload guide](https://developers.cloudflare.com/pages/get-started/direct-upload/).
4. Check the homepage, calculator, guides, current data timestamp, the browser console if needed, and https://ipoinsightindia.pages.dev/ads.txt. The package includes the existing public ads.txt line, verification meta tag, and mirror data URL. It preserves the source site's canonical and other SEO markup; it does not deploy anything itself.
5. If the new deployment fails, use the existing Cloudflare deployment history to restore the last known good deployment. Keep the primary site online. Do not upload the root repository instead of the packaged docs/ files.

## Search and monetization

- Check [Search Console](https://search.google.com/search-console/) for both properties, URL inspection, the sitemap and coverage issues. Indexing and search position are not guaranteed. Avoid creating duplicate thin pages or buying traffic/links.
- Check the actual review status in [AdSense](https://adsense.google.com/). If still pending, keep the reviewed site accessible; do not repeatedly remove/resubmit it. If rejected, follow the exact policy or site-quality reason and correct it before requesting another review. Do not assume approval from an ads.txt status alone.
- After approval, confirm which exact hostname is approved and follow AdSense's own instructions for ad code and consent/privacy requirements. Start with limited, non-intrusive placements and verify site speed, layout and policy compliance. Never click your own ads, encourage clicks, or use artificial traffic.
- A canonical or redirect migration is a separate project: verify the target can serve every important URL and fresh data independently; if redirecting the original host, replace its data endpoint dependency first. Then coordinate canonical URLs, internal links, sitemap, redirects, Search Console monitoring, and approved AdSense site status. Preserve the old domain and monitor errors throughout. Do not run the current pre-migration packaging recipe unchanged after changing the architecture.
- Complete identity, tax and payment information directly in the authenticated Google account when requested; follow the actual dashboard deadlines. Do not store documents, tax identifiers, or bank details in GitHub. Google Analytics is optional and intentionally not installed.

## Sustainable maintenance cadence

- Weekly: check data freshness, failed workflows, Search Console impressions/clicks, AdSense status, broken pages, and unexpected traffic changes.
- Regularly: update genuinely useful IPO guides, calculators and source-based analyses. Clearly date research and disclose uncertainty; avoid unsupported investment claims.
- Monthly: verify a recent restorable backup, domain/hosting account access, action usage and account security. Maintain two-factor authentication and recovery options privately. Update workflow dependencies after reviewing official release notes.

These controls reduce deployment risk, but no external service promises permanent free availability, uninterrupted operation, approval, first-page ranking or revenue.

## Independent, free scheduled monitoring

The live data pipeline runs on standard GitHub-hosted Linux runners in this public repository, without needing a ChatGPT session. All times below are IST; actual starts can be delayed by GitHub.

- [IPO Pages and public data](https://github.com/ganny28/ipo-insight-india/actions/workflows/ipo.yml): 10 AM, 1 PM and 4 PM daily, with follow-up checks at 11:30 AM, 2:30 PM and 5:30 PM. It validates snapshots, retrieves public sources, deploys the primary site and preserves verified data on failure. The mirror reads the same public feed from the primary host.
- [Primary monitoring and recovery](https://github.com/ganny28/ipo-insight-india/actions/workflows/guardian.yml): hourly at minute 47 IST; retry failures and redeploy validated primary assets when necessary.
- [Verified backups](https://github.com/ganny28/ipo-insight-india/actions/workflows/backup.yml): daily at 6:23 PM IST, with a tested backup branch and downloadable archive.
- [Cloudflare mirror and AdSense file health](https://github.com/ganny28/ipo-insight-india/actions/workflows/mirror-health.yml): hourly at minute 11 IST, plus manual dispatch. Checks homepage and verification marker, mirror reader, ads.txt, primary feed freshness/CORS, and guide pages. Retries transient failures before marking the run failed. The initial run passed all five checks. This workflow needs no account tokens and never modifies the live mirror.

For failure alerts, use [GitHub Actions notification settings](https://github.com/settings/notifications) to enable email or web notifications for failed workflow runs. These are GitHub notifications, not ChatGPT messages. Check Actions periodically and re-enable scheduled workflows if GitHub disables them. See [GitHub Actions billing and usage](https://docs.github.com/en/actions/concepts/billing-and-usage). The automatic checks cover public functionality, not private AdSense review status or automatic editorial/SEO decisions. Static Cloudflare design changes still require a verified package upload to the existing project.
