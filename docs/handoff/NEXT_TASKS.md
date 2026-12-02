# Next Tasks

1. **Configure `GEMINI_API_KEY` (Optional for Live AI):** Add `GEMINI_API_KEY` to `.env` and test `POST /api/classify` with live `gemini-2.5-flash` responses.
2. **Track A & Real Public Source Collectors:**
   - Implement public connectors (Google Play, App Store RSS, Reddit) feeding `ingestFeedbackBatch`.
   - Conduct 5–6 genuine Urban Company customer discovery interviews and log them as `GENUINE_INTERVIEW_NOTE`.
3. **Evaluation Runner & Read-Only Copilot:**
   - Build `POST /api/evaluation` against `GoldenSetRecord` and wire the read-only Research Copilot.
4. **Authentication for Admin Mode:** Add auth/session protection for non-read-only researcher deployments.
