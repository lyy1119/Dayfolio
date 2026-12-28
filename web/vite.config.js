export default {
  base: "./",
  server: { proxy: { "/api": "http://127.0.0.1:8080" } },
  build: {
    rollupOptions: {
      onwarn(warn, show) {
        if (warn.code !== "MODULE_LEVEL_DIRECTIVE") show(warn);
      },
    },
  },
};
