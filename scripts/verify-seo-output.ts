import { verifySeoOutput } from "./seo/verify.js";

const outputDir = process.argv[2] ?? "dist";
const issues = verifySeoOutput(outputDir);

if (issues.length > 0) {
  console.error(`✗ SEO output check failed: ${issues.length} issue(s)`);
  for (const issue of issues.slice(0, 50)) {
    console.error(`  ${issue.file}: ${issue.message}`);
  }
  if (issues.length > 50) {
    console.error(`  ... and ${issues.length - 50} more`);
  }
  process.exit(1);
}

console.log("✓ SEO output check passed");
