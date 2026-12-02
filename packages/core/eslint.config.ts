import { defineConfig } from "eslint/config";

import { baseConfig } from "@dotyear/eslint-config/base";

export default defineConfig(
  {
    ignores: ["dist/**"],
  },
  baseConfig,
);
