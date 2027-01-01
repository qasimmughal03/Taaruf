import js from "@eslint/js";
import ts from "typescript-eslint";
export default [
  {
    ignores: [
      "**/dist/**",
      "**/public/ocr/**",
      "**/android/**",
      "**/ios/**",
      "output/**",
    ],
  },
  js.configs.recommended,
  ...ts.configs.recommended,
  {
    files: ["**/*.mjs"],
    languageOptions: {
      globals: {
        process: "readonly",
        console: "readonly",
        Buffer: "readonly",
        URL: "readonly",
        performance: "readonly",
      },
    },
  },
];
