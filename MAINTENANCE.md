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

## Cloudflare automatic production deployment (current setup)

This section supersedes the earlier manual-only Cloudflare instructions. The verified ZIP remains available as a recovery option. [Cloudflare deployment package](https://github.com/ganny28/ipo-insight-india/actions/workflows/cloudflare-package.yml) now automatically builds, validates and deploys the website to the existing ipoinsightindia.pages.dev project when non-data files in docs/ are changed on main. Data-only updates continue through the original live public data feed. Manual Run workflow defaults to package only; select the deploy checkbox only for an intentional production deployment. The first package-only run and the subsequent production deployment run both passed.

Two encrypted repository Actions secrets are needed: CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID. Never reveal their values or commit them to source. The token has only Cloudflare Pages Write for the selected account and no expiration, as approved for continuity; Cloudflare scopes this permission to the account's Pages projects, not exclusively the single project. Revoke or rotate it if compromised. The workflow checks the existing project hostname and production branch before deploying and validates the delivered homepage, ads.txt and reader afterwards. No DNS, paid services or canonical migration are involved.

[Technical SEO maintenance](https://github.com/ganny28/ipo-insight-india/actions/workflows/seo-maintenance.yml) runs every Sunday and after relevant source changes, validates canonical URLs, titles, descriptions, robots.txt and live sitemap URLs, and produces a downloadable candidate sitemap containing eligible self-canonical pages. It is read-only: reviewed new sitemap entries must still be published to the source. It never invents dates, financial content, clicks or backlinks.

GitHub may disable scheduled workflows after 60 days without repository activity. Real IPO refresh commits and verified backups provide ongoing genuine activity when data changes; no artificial keepalive commits have been added. Check Actions regularly and re-enable any disabled schedule. [Official workflow enable/disable guidance](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows).

## Guarded automatic sitemap publication (latest setup)

This supersedes the earlier read-only sitemap instructions. The SEO audit runs every Sunday at 8:53 AM IST and on relevant source changes. It first validates existing and new HTML metadata and constructs a candidate without changing the repository. Only when real new canonical URLs are discovered, and the complete audit succeeds, a separate publish job receives temporary repository-level contents write permission. The job compares the original and candidate XML, preserves every previous entry, permits only new local self-canonical HTML URL entries, checks that main has not advanced, stages only docs/sitemap.xml, verifies the staged path is exactly that file, and uses an ordinary non-force push. If nothing changed, the write job is skipped; if source state changes or validation fails, it does not overwrite it. No other file is written by this publishing job.

GitHub Pages serves the updated sitemap on its next existing scheduled deployment (data refresh and follow-up schedules). Cloudflare's daily sitemap reconciliation runs at 7:07 PM IST. It compares the live XML with the verified package; only a genuine difference triggers production deployment. Network/XML errors fail safely without deployment. For a manual reconciliation, select the Compare live sitemap and deploy only if different checkbox in [Cloudflare deployment package](https://github.com/ganny28/ipo-insight-india/actions/workflows/cloudflare-package.yml). A successful automatic deployment verifies the existing domain, ads.txt, reader.js and sitemap.xml. No additional Cloudflare token, account permission, subscription or paid runner was introduced.

Failure alerts remain GitHub-native. The workflow does not autonomously author new editorial articles or guarantee Google indexing, ranking, or AdSense approval. Monitor Google Search Console and verify the provider dashboards periodically.
