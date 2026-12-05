# Golden Set Protocol — Blind Human Evaluation

1. **Target:** 30–50 independently human-annotated records (13 `VERIFIED_PUBLIC` records currently queued in `docs/research/phase-4/GOLDEN_SET_ANNOTATION_QUEUE.csv`, expandable with App Store + interview records).
2. **Blind Workflow:** Human annotator labels `exact_excerpt` *without* viewing `AIClassification`. Predictions are compared only after human labels are saved in `GoldenSetRecord`.
3. **Metrics Computed (`src/services/evaluation.ts`):** `spanIntegrityRate`, `perClassCountsJson`, `confusionMatrixJson`, `macroF1` (suppressed when `n < 5`), and `EvaluationResult` disagreements. `interAnnotatorAgreementKappa` remains `null` unless a genuine second human annotator exists.
4. **Dev vs. Holdout:** Keep prompt-tuning examples separate from final holdout evaluation records.
