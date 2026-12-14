import js from "@eslint/js";
import globals from "globals";

export default [
  { ignores: ["test-results/", "playwright-report/"] },
  js.configs.recommended,
  {
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    files: ["public/**/*.js"],
    languageOptions: {
      globals: globals.browser,
    },
  },
];
