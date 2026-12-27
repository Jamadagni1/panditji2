import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const isFile = (file) => existsSync(file) && statSync(file).isFile();

/** Maps "@/x" to the project root and "./x" to the importing file, adding .ts or /index.ts like the Next bundler does. */
export async function resolve(specifier, context, nextResolve) {
    let base = null;
    if (specifier.startsWith("@/")) base = path.join(root, specifier.slice(2));
    else if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.startsWith("file:")) {
        base = path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier);
    }
    if (base) {
        for (const candidate of [base, `${base}.ts`, path.join(base, "index.ts")]) {
            if (isFile(candidate)) return nextResolve(pathToFileURL(candidate).href, context);
        }
    }
    return nextResolve(specifier, context);
}

/** Transpiles .ts sources to ESM on load. Type-only imports are erased. */
export async function load(url, context, nextLoad) {
    if (!url.endsWith(".ts")) return nextLoad(url, context);
    const source = readFileSync(fileURLToPath(url), "utf8");
    const { outputText } = ts.transpileModule(source, {
        fileName: fileURLToPath(url),
        compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 }
    });
    return { format: "module", source: outputText, shortCircuit: true };
}
