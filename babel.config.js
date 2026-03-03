module.exports = function api(babelApi) {
  babelApi.cache(true);
  return {
    presets: ["babel-preset-expo"],
  };
};
