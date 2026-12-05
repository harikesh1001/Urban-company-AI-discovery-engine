import { runClassificationBatch } from "../src/services/classification";

async function main() {
  const args = process.argv.slice(2);
  const batchArgIdx = args.indexOf("--batch-size");
  const batchSize =
    batchArgIdx !== -1 && args[batchArgIdx + 1]
      ? Math.min(250, Math.max(1, Number(args[batchArgIdx + 1])))
      : 100;
  const maxBatchesIdx = args.indexOf("--max-batches");
  const maxBatches =
    maxBatchesIdx !== -1 && args[maxBatchesIdx + 1]
      ? Math.max(1, Number(args[maxBatchesIdx + 1]))
      : 1;
  const dryRun = args.includes("--dry-run");
  const concurrencyIdx = args.indexOf("--concurrency");
  const concurrency =
    concurrencyIdx !== -1 && args[concurrencyIdx + 1]
      ? Math.min(10, Math.max(1, Number(args[concurrencyIdx + 1])))
      : 3;
  const maxRpmIdx = args.indexOf("--max-rpm");
  const maxRpm =
    maxRpmIdx !== -1 && args[maxRpmIdx + 1]
      ? Math.min(300, Math.max(1, Number(args[maxRpmIdx + 1])))
      : 60;

  let totalProcessed = 0;
  let totalAi = 0;
  let totalFallback = 0;
  let totalFailed = 0;
  let totalPromptTokens = 0;
  let totalOutputTokens = 0;

  for (let b = 1; b <= maxBatches; b++) {
    const res = await runClassificationBatch({ batchSize, dryRun, concurrency, maxRpm });
    totalProcessed += res.processedCount;
    totalAi += res.aiCandidateCount;
    totalFallback += res.fallbackCount;
    totalFailed += res.failedCount;
    totalPromptTokens += "totalPromptTokens" in res ? (res.totalPromptTokens ?? 0) : 0;
    totalOutputTokens += "totalOutputTokens" in res ? (res.totalOutputTokens ?? 0) : 0;

    console.log(
      JSON.stringify({
        batch: b,
        ...res,
        cumulativeProcessed: totalProcessed,
        cumulativePromptTokens: totalPromptTokens,
        cumulativeOutputTokens: totalOutputTokens,
      })
    );

    if (dryRun || res.selectedCandidateCount === 0 || res.remainingUnclassified === 0) {
      break;
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
