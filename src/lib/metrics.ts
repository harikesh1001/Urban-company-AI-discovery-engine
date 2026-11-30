// Statistical evaluation metrics for Golden Set benchmark testing

export interface MetricSummary {
  accuracy: number; // Lifecycle Stage accuracy
  outcomeAccuracy: number; // Continuation Outcome accuracy
  jointAccuracy: number; // Joint match (both stage & outcome match)
  stageCorrect: number;
  outcomeCorrect: number;
  jointCorrect: number;
  totalRecords: number;
  macroF1: number; // Stage Macro-F1
  outcomeMacroF1: number; // Outcome Macro-F1
  cohensKappa: number; // Stage Cohen's Kappa
  stageMetrics: Record<string, { precision: number; recall: number; f1: number; support: number }>;
  outcomeMetrics: Record<string, { precision: number; recall: number; f1: number; support: number }>;
  confusionMatrix: Record<string, Record<string, number>>;
  outcomeConfusionMatrix: Record<string, Record<string, number>>;
  errorAnalysis: Array<{
    recordId: string;
    originalText: string;
    groundTruthStage: string;
    predictedStage: string;
    groundTruthOutcome?: string;
    predictedOutcome?: string;
    errorType: string;
    explanation: string;
  }>;
}

export interface EvaluationItem {
  recordId: string;
  originalText: string;
  groundTruthStage: string;
  predictedStage: string;
  groundTruthOutcome: string;
  predictedOutcome: string;
  groundTruthAttributes?: Record<string, string>;
  predictedAttributes?: Record<string, string>;
}

/**
 * Calculates Accuracy, Macro-F1, Confusion Matrix, Cohen's Kappa, and Error Taxonomy
 * comparing AI predictions against human-annotated Golden Set records.
 */
export function calculateGoldenSetMetrics(items: EvaluationItem[]): MetricSummary {
  if (items.length === 0) {
    return {
      accuracy: 0,
      outcomeAccuracy: 0,
      jointAccuracy: 0,
      stageCorrect: 0,
      outcomeCorrect: 0,
      jointCorrect: 0,
      totalRecords: 0,
      macroF1: 0,
      outcomeMacroF1: 0,
      cohensKappa: 0,
      stageMetrics: {},
      outcomeMetrics: {},
      confusionMatrix: {},
      outcomeConfusionMatrix: {},
      errorAnalysis: [],
    };
  }

  // 1a. Collect distinct stage classes
  const classesSet = new Set<string>();
  items.forEach((item) => {
    classesSet.add(item.groundTruthStage);
    classesSet.add(item.predictedStage);
  });
  const classes = Array.from(classesSet).sort();

  // 1b. Collect distinct outcome classes
  const outcomeClassesSet = new Set<string>();
  items.forEach((item) => {
    outcomeClassesSet.add(item.groundTruthOutcome);
    outcomeClassesSet.add(item.predictedOutcome);
  });
  const outcomeClasses = Array.from(outcomeClassesSet).sort();

  // 2a. Initialize Stage Confusion Matrix: [actual][predicted]
  const confusionMatrix: Record<string, Record<string, number>> = {};
  for (const c1 of classes) {
    confusionMatrix[c1] = {};
    for (const c2 of classes) {
      confusionMatrix[c1][c2] = 0;
    }
  }

  // 2b. Initialize Outcome Confusion Matrix: [actual][predicted]
  const outcomeConfusionMatrix: Record<string, Record<string, number>> = {};
  for (const o1 of outcomeClasses) {
    outcomeConfusionMatrix[o1] = {};
    for (const o2 of outcomeClasses) {
      outcomeConfusionMatrix[o1][o2] = 0;
    }
  }

  let stageCorrect = 0;
  let outcomeCorrect = 0;
  let jointCorrect = 0;
  const errorAnalysis: MetricSummary["errorAnalysis"] = [];

  for (const item of items) {
    const actualStage = item.groundTruthStage;
    const predStage = item.predictedStage;
    const actualOutcome = item.groundTruthOutcome;
    const predOutcome = item.predictedOutcome;

    confusionMatrix[actualStage][predStage] = (confusionMatrix[actualStage][predStage] || 0) + 1;
    outcomeConfusionMatrix[actualOutcome][predOutcome] = (outcomeConfusionMatrix[actualOutcome][predOutcome] || 0) + 1;

    const stageMatch = actualStage === predStage;
    const outcomeMatch = actualOutcome === predOutcome;

    if (stageMatch) stageCorrect++;
    if (outcomeMatch) outcomeCorrect++;
    if (stageMatch && outcomeMatch) jointCorrect++;

    if (!stageMatch || !outcomeMatch) {
      // Categorize error type
      let errorType = "Type III (Stage Misalignment)";
      let explanation = `Model predicted stage '${predStage}', but ground truth was '${actualStage}'.`;

      if (predStage === "UNSPECIFIED_OR_AMBIGUOUS" && actualStage !== "UNSPECIFIED_OR_AMBIGUOUS") {
        errorType = "Type II (Missed Signal)";
        explanation = `Model defaulted to ambiguous/unspecified stage despite explicit ground truth timeline evidence.`;
      } else if (actualStage === "UNSPECIFIED_OR_AMBIGUOUS" && predStage !== "UNSPECIFIED_OR_AMBIGUOUS") {
        errorType = "Type I (Over-inference)";
        explanation = `Model inferred specific stage '${predStage}' without explicit ground truth confirmation.`;
      } else if (!outcomeMatch && stageMatch) {
        errorType = "Type IV (Outcome Ambiguity)";
        explanation = `Stage matched '${actualStage}', but outcome disagreed: predicted '${predOutcome}' vs ground truth '${actualOutcome}'.`;
      } else if (!outcomeMatch && !stageMatch) {
        errorType = "Type V (Joint Misalignment)";
        explanation = `Both stage ('${predStage}' vs '${actualStage}') and outcome ('${predOutcome}' vs '${actualOutcome}') disagreed.`;
      }

      errorAnalysis.push({
        recordId: item.recordId,
        originalText: item.originalText,
        groundTruthStage: actualStage,
        predictedStage: predStage,
        groundTruthOutcome: actualOutcome,
        predictedOutcome: predOutcome,
        errorType,
        explanation,
      });
    }
  }

  const total = items.length;
  const accuracy = total > 0 ? stageCorrect / total : 0;
  const outcomeAccuracy = total > 0 ? outcomeCorrect / total : 0;
  const jointAccuracy = total > 0 ? jointCorrect / total : 0;

  // 3a. Stage Precision, Recall, F1 per class
  const stageMetrics: Record<string, { precision: number; recall: number; f1: number; support: number }> = {};
  let sumF1 = 0;
  let activeClassesCount = 0;

  for (const c of classes) {
    const tp = confusionMatrix[c][c] || 0;
    let fp = 0;
    for (const row of classes) {
      if (row !== c) fp += confusionMatrix[row][c] || 0;
    }
    let fn = 0;
    for (const col of classes) {
      if (col !== c) fn += confusionMatrix[c][col] || 0;
    }
    const support = tp + fn;
    const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
    const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
    const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

    stageMetrics[c] = {
      precision: parseFloat(precision.toFixed(3)),
      recall: parseFloat(recall.toFixed(3)),
      f1: parseFloat(f1.toFixed(3)),
      support,
    };

    if (support > 0 || tp + fp > 0) {
      sumF1 += f1;
      activeClassesCount++;
    }
  }

  const macroF1 = activeClassesCount > 0 ? parseFloat((sumF1 / activeClassesCount).toFixed(3)) : 0;

  // 3b. Outcome Precision, Recall, F1 per class
  const outcomeMetrics: Record<string, { precision: number; recall: number; f1: number; support: number }> = {};
  let sumOutcomeF1 = 0;
  let activeOutcomeClassesCount = 0;

  for (const o of outcomeClasses) {
    const tp = outcomeConfusionMatrix[o][o] || 0;
    let fp = 0;
    for (const row of outcomeClasses) {
      if (row !== o) fp += outcomeConfusionMatrix[row][o] || 0;
    }
    let fn = 0;
    for (const col of outcomeClasses) {
      if (col !== o) fn += outcomeConfusionMatrix[o][col] || 0;
    }
    const support = tp + fn;
    const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
    const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
    const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

    outcomeMetrics[o] = {
      precision: parseFloat(precision.toFixed(3)),
      recall: parseFloat(recall.toFixed(3)),
      f1: parseFloat(f1.toFixed(3)),
      support,
    };

    if (support > 0 || tp + fp > 0) {
      sumOutcomeF1 += f1;
      activeOutcomeClassesCount++;
    }
  }

  const outcomeMacroF1 = activeOutcomeClassesCount > 0 ? parseFloat((sumOutcomeF1 / activeOutcomeClassesCount).toFixed(3)) : 0;

  // 4. Cohen's Kappa calculation for Lifecycle Stage
  const po = accuracy;
  let pe = 0;
  for (const c of classes) {
    let rowSum = 0;
    let colSum = 0;
    for (const other of classes) {
      rowSum += confusionMatrix[c][other] || 0;
      colSum += confusionMatrix[other][c] || 0;
    }
    pe += (rowSum * colSum) / (total * total);
  }

  const cohensKappa = 1 - pe !== 0 ? parseFloat(((po - pe) / (1 - pe)).toFixed(3)) : 0;

  return {
    accuracy: parseFloat(accuracy.toFixed(3)),
    outcomeAccuracy: parseFloat(outcomeAccuracy.toFixed(3)),
    jointAccuracy: parseFloat(jointAccuracy.toFixed(3)),
    stageCorrect,
    outcomeCorrect,
    jointCorrect,
    totalRecords: total,
    macroF1,
    outcomeMacroF1,
    cohensKappa,
    stageMetrics,
    outcomeMetrics,
    confusionMatrix,
    outcomeConfusionMatrix,
    errorAnalysis,
  };
}
