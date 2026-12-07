// Settings that depend on where the web version is served. On GitHub Pages the app lives under
// /<repository name>/, which the publishing workflow passes in EXPO_BASE_URL; locally it is served from the root.
module.exports = ({ config }) => ({
  ...config,
  experiments: { ...config.experiments, ...(process.env.EXPO_BASE_URL ? { baseUrl: process.env.EXPO_BASE_URL } : {}) }
});
