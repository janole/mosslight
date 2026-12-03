import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
    { ignores: ["dist/", "baseline/"] },
    js.configs.recommended,
    {
        files: ["src/**/*.ts", "vite.config.ts"],
        extends: [tseslint.configs.strictTypeChecked],
        languageOptions: {
            globals: globals.browser,
            parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname }
        },
        rules: {
            // Drawing code builds colours and keys from numbers on purpose.
            "@typescript-eslint/restrict-plus-operands": ["error", { allowNumberAndString: true }]
        }
    },
    {
        files: ["tools/**/*.mjs", "eslint.config.js", "prettier.config.js"],
        languageOptions: { globals: { ...globals.node, ...globals.browser } }
    }
);
