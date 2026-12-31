import resolve from "@rollup/plugin-node-resolve";
import commonjs from "@rollup/plugin-commonjs";
import json from "@rollup/plugin-json";
import terser from "@rollup/plugin-terser";

export default [
  {
    input: "src/air-purifier-card.js",
    output: {
      file: "dist/air-purifier-card.js",
      format: "es",
      sourcemap: false,
    },
    external: [],
    plugins: [resolve({ browser: true }), commonjs(), json(), terser()],
  },
];
