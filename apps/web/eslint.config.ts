import { defineConfig } from "eslint/config";

import { baseConfig, restrictEnvAccess } from "@dotyear/eslint-config/base";
import { reactConfig } from "@dotyear/eslint-config/react";

export default defineConfig(
  {
    ignores: [".tanstack/**", "dist/**"],
  },
  baseConfig,
  reactConfig,
  restrictEnvAccess,
);
