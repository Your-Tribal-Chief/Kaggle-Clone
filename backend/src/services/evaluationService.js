// ============================================================
// evaluationService.js — CSV Comparison & Scoring Logic
//
// Algorithm:
//   1. Parse both CSVs into arrays of row objects.
//   2. Expect both files to have a "label" column (configurable).
//   3. Compare rows positionally: prediction[i].label vs truth[i].label
//   4. Score = (correctRows / totalRows) * 100
// ============================================================
const fs = require("fs");
const csv = require("csv-parser");

/**
 * Parses a CSV file and returns an array of row objects.
 * @param {string} filePath — absolute path to the CSV file
 * @returns {Promise<Array<Object>>}
 */
const parseCSV = (filePath) => {
  return new Promise((resolve, reject) => {
    const rows = [];
    fs.createReadStream(filePath)
      .pipe(csv())
      .on("data", (row) => rows.push(row))
      .on("end", () => resolve(rows))
      .on("error", (err) => reject(err));
  });
};

/**
 * Evaluates a prediction CSV against the ground truth CSV.
 *
 * @param {string} groundTruthPath — server path to the ground truth CSV
 * @param {string} predictionPath  — server path to the participant's prediction CSV
 * @param {string} [labelColumn="label"] — the column name to compare
 *
 * @returns {Promise<{ score: number, totalRows: number, correctRows: number }>}
 */
const evaluateSubmission = async (
  groundTruthPath,
  predictionPath,
  labelColumn = "label"
) => {
  // Parse both files in parallel
  const [truthRows, predRows] = await Promise.all([
    parseCSV(groundTruthPath),
    parseCSV(predictionPath),
  ]);

  // Validate row counts match
  if (truthRows.length === 0) {
    throw new Error("Ground truth CSV is empty.");
  }
  if (predRows.length === 0) {
    throw new Error("Prediction CSV is empty.");
  }
  if (truthRows.length !== predRows.length) {
    throw new Error(
      `Row count mismatch: ground truth has ${truthRows.length} rows, ` +
        `but prediction has ${predRows.length} rows.`
    );
  }

  // Determine the actual label column name (case-insensitive search)
  const findColumn = (row, col) => {
    const keys = Object.keys(row);
    const match = keys.find((k) => k.trim().toLowerCase() === col.toLowerCase());
    if (!match) {
      throw new Error(
        `Column "${col}" not found. Available columns: ${keys.join(", ")}`
      );
    }
    return match;
  };

  const truthCol = findColumn(truthRows[0], labelColumn);
  const predCol = findColumn(predRows[0], labelColumn);

  // Compare row by row
  let correctRows = 0;
  const totalRows = truthRows.length;

  for (let i = 0; i < totalRows; i++) {
    const truthVal = String(truthRows[i][truthCol]).trim().toLowerCase();
    const predVal = String(predRows[i][predCol]).trim().toLowerCase();
    if (truthVal === predVal) {
      correctRows++;
    }
  }

  // Score formula: (correct / total) * 100, rounded to 4 decimal places
  const score = Number(((correctRows / totalRows) * 100).toFixed(4));

  return { score, totalRows, correctRows };
};

module.exports = { evaluateSubmission };
