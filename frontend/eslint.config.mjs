import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Markup copied verbatim from the original naglasci.unipu.hr frontend.
    "src/legacy/pages/**",
    "src/legacy/*.js",
    "src/app/(site)/**/page.js",
  ]),
]);

export default eslintConfig;
