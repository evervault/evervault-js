const tseslint = require("typescript-eslint");

module.exports = [
  ...require("eslint-config-custom/browser"),
  {
    files: ["*.ts"],
    ignores: ["**/*.d.ts"],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: { projectService: true, tsconfigRootDir: __dirname },
    },
    plugins: { "@typescript-eslint": tseslint.plugin },
    rules: {
      "@typescript-eslint/prefer-readonly-parameter-types": "error",
    },
  },
];
