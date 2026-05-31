// eslint.config.mjs
import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import { defineConfig } from "eslint/config";

export default defineConfig([
    tseslint.configs.recommended,
    {
        ignores: ["**/*.test.{js,ts,tsx}", "**/__tests__/**", "**/__tests__/*", "dist/", "tsconfig.json"],
        files: ["**/*.{js,ts,tsx}"],
        plugins: { js },
        extends: ["js/recommended"],
        languageOptions: { globals: globals.jest },
        rules: {
            "@typescript-eslint/no-explicit-any": "off",
            "no-unused-vars": "off",
            "no-undef": "warn"
        }
    }
]);
