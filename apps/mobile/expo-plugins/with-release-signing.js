// Signs Android release builds with the keystore given in env vars
// (ANDROID_KEYSTORE_PATH, ANDROID_KEYSTORE_PASSWORD, ANDROID_KEY_ALIAS,
// ANDROID_KEY_PASSWORD). Without them, release builds fall back to the debug
// key so local builds keep working.
const { withAppBuildGradle } = require("expo/config-plugins");

const releaseConfig = `
        release {
            if (System.getenv("ANDROID_KEYSTORE_PATH")) {
                storeFile file(System.getenv("ANDROID_KEYSTORE_PATH"))
                storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")
                keyAlias System.getenv("ANDROID_KEY_ALIAS")
                keyPassword System.getenv("ANDROID_KEY_PASSWORD")
            }
        }`;

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (config) => {
    let gradle = config.modResults.contents;
    if (gradle.includes('System.getenv("ANDROID_KEYSTORE_PATH")'))
      return config;

    gradle = gradle.replace(/signingConfigs\s*\{/, (m) => m + releaseConfig);
    gradle = gradle.replace(
      /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig signingConfigs\.debug/,
      '$1signingConfig System.getenv("ANDROID_KEYSTORE_PATH") ? signingConfigs.release : signingConfigs.debug',
    );
    if (!gradle.includes("signingConfigs.release : signingConfigs.debug")) {
      throw new Error("with-release-signing: could not patch app/build.gradle");
    }
    config.modResults.contents = gradle;
    return config;
  });
};
