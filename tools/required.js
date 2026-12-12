import { readFileSync } from "node:fs";
for (const file of ["unit", "browser"]) {
  const report = readFileSync("reports/" + file + ".xml", "utf8");
  if (
    !report.includes("<testcase ") ||
    /<skipped\b|\bskipped="[1-9]/.test(report)
  )
    throw Error(file + " suite missing or skipped tests");
}
