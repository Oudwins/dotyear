import { defineConfig } from "eslint/config";

import { baseConfig } from "@dotyear/eslint-config/base";
import { reactConfig } from "@dotyear/eslint-config/react";

export default defineConfig(
  {
    ignores: [".expo/**", "expo-plugins/**"],
  },
  baseConfig,
  reactConfig,
);
