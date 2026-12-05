# Collection Limitations & Source-Access Failures — Phase 6

1. **Reddit (`HTTP 403`):** Both `www.reddit.com/r/india/search.json` and CLI `curl` returned `HTTP 403`; only the 3 browser-verified Reddit threads (`EV-001`–`EV-004`) are included.
2. **Trustpilot (`HTTP 403` anti-bot):** Browser hit Cloudflare `"Verifying your connection"` challenge; stopped without bypassing.
3. **MouthShut (`HTTP 403`):** Blocked to automated CLI requests.
4. **YouTube (`YOUTUBE_API_KEY` missing):** Official YouTube Data API v3 adapter skipped cleanly without fabricating comments.
5. **App-Store Skew:** High-volume App Store and Google Play reviews skew toward app UX, support bots, and extreme 1★/5★ ratings; they cannot establish population-level 90-day cohort repeat rates without the 5–6 primary discovery interviews.
