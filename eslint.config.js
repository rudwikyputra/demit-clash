import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist/**", "src/ui/art.gen.ts", "node_modules/**"] },
  ...tseslint.configs.strict,
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-assertions": ["error", { assertionStyle: "never" }],
    },
  },
);
