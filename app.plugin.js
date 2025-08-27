const { withProjectBuildGradle } = require('@expo/config-plugins');

module.exports = function withAgpFix(config) {
  return withProjectBuildGradle(config, (config) => {
    // Force AGP version to 8.5.1
    config.modResults.contents = config.modResults.contents.replace(
      /classpath\s+['"]com\.android\.tools\.build:gradle.*['"]/,
      `classpath 'com.android.tools.build:gradle:8.5.1'`
    );
    return config;
  });
};
