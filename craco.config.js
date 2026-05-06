/** Bootstrap 4 CSS triggers Autoprefixer deprecation noise for `color-adjust`. */
module.exports = {
  webpack: {
    configure: (webpackConfig) => {
      const warningPattern =
        /autoprefixer: Replace color-adjust to print-color-adjust/;
      const existing = webpackConfig.ignoreWarnings;
      webpackConfig.ignoreWarnings = [
        ...(Array.isArray(existing) ? existing : existing ? [existing] : []),
        warningPattern,
      ];
      return webpackConfig;
    },
  },
};
