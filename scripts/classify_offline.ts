import { runOfflineHeuristicBatch } from "../src/services/offlineClassifier";

async function main() {
  const args = process.argv.slice(2);
  const batchArgIdx = args.indexOf("--batch-size");
  const batchSize =
    batchArgIdx !== -1 && args[batchArgIdx + 1]
      ? Math.min(1000, Math.max(1, Number(args[batchArgIdx + 1])))
      : 500;
  const maxBatchesIdx = args.indexOf("--max-batches");
  const maxBatches =
    maxBatchesIdx !== -1 && args[maxBatchesIdx + 1]
      ? Math.max(1, Number(args[maxBatchesIdx + 1]))
      : 10;
  const dryRun = args.includes("--dry-run");

  let cumulativeProcessed = 0;
  let cumulativeSpans = 0;

  for (let b = 1; b <= maxBatches; b++) {
    const res = await runOfflineHeuristicBatch({ batchSize, dryRun });
    cumulativeProcessed += res.processedCount;
    cumulativeSpans += res.totalSpansExtracted;
    console.log(
      JSON.stringify({
        batch: b,
        ...res,
        cumulativeProcessed,
        cumulativeSpans,
      })
    );
    if (dryRun || res.selectedCandidateCount === 0 || res.remainingUnclassified === 0) {
      break;
    }
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
