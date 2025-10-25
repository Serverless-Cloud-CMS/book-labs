// filepath: /Users/stash/Projects/cms-editor/eslint.config.js
const js = require("@eslint/js");
const globals = require("globals");
const tseslint = require("typescript-eslint");
const pluginReact = require("eslint-plugin-react");
const { defineConfig } = require("eslint/config");

module.exports = defineConfig([
    tseslint.configs.recommended,
    {
    ignores: ["**/*.test.{js,ts,tsx}", "**/__tests__/**", "**/__tests__/*","**/*.test.{js,ts,tsx}", "dist/", "tsconfig.json"],
    files: ["**/*.{js,ts,tsx}"],
    plugins: { js },
    extends: ["js/recommended"],
    languageOptions: { globals: globals.browser },
    rules: {
        "@typescript-eslint/no-explicit-any": "off",
        'no-unused-vars': 'off',
        '@typescript-eslint/no-unused-vars':'off',
        '@typescript-eslint/no-unused-expressions':'off',
        'no-useless-escape':'off',
        'no-undef':'off',
        'no-empty':'off',
        'no-case-declarations':'off',
        'no-constant-condition':'off',
        'no-empty-function':'off',
        'no-empty-pattern':'off',
        'no-fallthrough':'off',
        'no-inner-declarations':'off',
        'no-prototype-builtins':'off',
        'no-redeclare':'off',
    }
  },
  pluginReact.configs.flat.recommended,
]);

