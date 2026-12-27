import { register } from "node:module";

// Loads the TypeScript test targets without a new dependency (typescript is already a devDependency).
register("./hooks.mjs", import.meta.url);
