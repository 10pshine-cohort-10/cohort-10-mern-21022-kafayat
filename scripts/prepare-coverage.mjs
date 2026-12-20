import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));

for (const app of ["backend", "frontend"]) {
  const input = path.join(root, app, "coverage", "lcov.info");

  const output = path.join(
    root,
    app,
    "coverage",
    "sonar-lcov.info"
  );

  if (!fs.existsSync(input)) {
    throw new Error(`Coverage report not found: ${input}`);
  }

  let sourceCount = 0;

  const report = fs.readFileSync(input, "utf8");

  const normalized = report
    .split(/\r?\n/)
    .map((line) => {
      if (!line.startsWith("SF:")) {
        return line;
      }

      const source = line.slice(3).replace(/\\/g, "/");

      const absolute = path.resolve(root, app, source);

      const relative = path
        .relative(root, absolute)
        .replace(/\\/g, "/");

      if (
        !relative.startsWith(`${app}/src/`) ||
        !fs.existsSync(absolute) ||
        !fs.statSync(absolute).isFile()
      ) {
        throw new Error(`Invalid coverage source: ${source}`);
      }

      sourceCount++;

      return `SF:${relative}`;
    })
    .join("\n");

  if (sourceCount === 0) {
    throw new Error(`No source files found in ${input}`);
  }

  fs.writeFileSync(output, normalized, "utf8");

  console.log(
    `${app}: ${sourceCount} source paths normalized successfully.`
  );
}

console.log("SonarQube coverage reports prepared.");