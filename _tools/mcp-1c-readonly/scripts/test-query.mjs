import { runQuery } from "../src/onec.js";

const result = await runQuery({
  query: "ВЫБРАТЬ 1 КАК A",
  columns: ["A"],
  maxRows: 2,
});

console.log(JSON.stringify(result, null, 2));
