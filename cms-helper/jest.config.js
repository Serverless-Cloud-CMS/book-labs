import { createDefaultPreset } from "ts-jest";

const tsJestTransformCfg = createDefaultPreset().transform;

/** @type {import("jest").Config} **/
export default {
  testEnvironment: "node",
  transform: {
    ...tsJestTransformCfg,
  },
    moduleNameMapper: {
        "./ContentTrie.js": "./ContentTrie",
        "./CatalogEntry.js": "./CatalogEntry",
        "./PostFactory.js": "./PostFactory",
        "./IDataAccessObject.js": "./IDataAccessObject",
        "./Logger.js": "./Logger"
    }
};