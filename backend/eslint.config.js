import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import {defineConfig, globalIgnores} from "eslint/config";

export default defineConfig([
    globalIgnores(["node_modules", "public", "dist"]),
    {
        files: ["**/*.ts"],
        extends: [js.configs.recommended, tseslint.configs.recommended],
        languageOptions: {
            globals: globals.node,
        },
        rules: {
            "@typescript-eslint/no-explicit-any": "off",
            "@typescript-eslint/no-unused-vars": [
                "warn",
                {argsIgnorePattern: "^_", varsIgnorePattern: "^_"},
            ],
            "no-empty": ["error", {allowEmptyCatch: true}],
        },
    },
    {
        files: ["src/tests/**/*.ts"],
        languageOptions: {
            globals: {...globals.node, ...globals.vitest},
        },
    },
]);
