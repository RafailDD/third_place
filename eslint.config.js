import eslint from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    ignores: ["node_modules/**", "dist/**", ".astro/**"],
  },
  {
    files: ["**/*.cjs", "scripts/**/*.mjs"],
    languageOptions: {
      globals: {
        console: "readonly",
        localStorage: "readonly",
        module: "readonly",
        URL: "readonly",
      },
    },
  },
  {
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    },
  },
);
