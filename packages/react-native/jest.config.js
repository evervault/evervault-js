/** @type {import('jest').Config} */
const config = {
  verbose: true,
  preset: "@react-native/jest-preset",
  modulePathIgnorePatterns: ["<rootDir>/dist/"],
};

module.exports = config;
