import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Unoptimized images: next/image adds nothing for the SVG illustrations.
  { rules: { "@next/next/no-img-element": "off" } },
  // The game engine keeps its compact style (catch (e), unused loop arguments); gameplay edits there are risky.
  { files: ["src/game/engine.js"], rules: { "@typescript-eslint/no-unused-vars": "off" } },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
