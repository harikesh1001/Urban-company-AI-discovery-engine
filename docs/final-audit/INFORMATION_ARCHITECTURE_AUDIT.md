# Phase 2 — Information Architecture Audit & Restoration Mapping

**Audit Date:** 2026-12-07

## 1. Root Cause of Prior Missing Modules
During an earlier navigation simplification, `Research Coverage`, `Evidence Explorer`, and `Customer Journey` were removed from the sidebar in `WorkspaceShell.tsx` even though their underlying components (`ResearchCoverageSection.tsx`, `EvidenceLibrarySection.tsx`, `CustomerJourneySection.tsx`) and API routes (`/api/analytics`, `/api/records`, `/api/journey`) remained intact.

## 2. Restored 10-Module Information Architecture

| # | Sidebar Destination | `WorkspaceSection` Key | Component | Data Source |
|---:|---|---|---|---|
| 1 | **Research Overview** | `overview` | `OverviewSection.tsx` | `/api/analytics`, `/api/audit/qc` |
| 2 | **Research Coverage** | `coverage` | `ResearchCoverageSection.tsx` | `/api/analytics`, `/api/audit/qc` |
| 3 | **Evidence Collection** | `collection` | `EvidenceCollectionSection.tsx` | `/api/analytics`, `/api/collect` |
| 4 | **Evidence Explorer** | `library` | `EvidenceLibrarySection.tsx` | `/api/records` |
| 5 | **AI Classification** | `ai_classification` | `ClassificationReviewSection.tsx` (`mode="ai"`) | `/api/records`, `/api/analytics` |
| 6 | **Themes & Insights** | `themes` | `ThemesInsightsSection.tsx` | `/api/themes/suggest`, `/api/themes` |
| 7 | **Customer Journey** | `journey` | `CustomerJourneySection.tsx` | `/api/journey` |
| 8 | **Research Copilot** | `copilot` | `ResearchCopilotSection.tsx` | `/api/copilot` |
| 9 | **Product Strategy & Solution** | `opportunities` | `OpportunitiesSection.tsx` | `/api/opportunities`, `OPPORTUNITY_DECISION_REPORT.md` |
| 10 | **Data Quality & Evaluation** | `evaluation` | `EvaluationQualitySection.tsx` | `/api/evaluation`, `/api/analytics` |
| — | **Home Care Companion** (Link) | `/companion` | `src/app/companion/page.tsx` | `/api/companion/*` |

- `Human Review` is intentionally omitted as a standalone zero-count sidebar destination (`0` `HumanReview` rows); human review status is transparently disclosed in **Data Quality & Evaluation**.
- Zero-count sidebar badges are suppressed across all navigation items.
