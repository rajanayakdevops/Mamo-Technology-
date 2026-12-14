// Node resolve hook so unit tests can import the app's Vite-style
// extensionless modules (e.g. `import x from "../data/defaults"`)
// WITHOUT modifying any existing source file.
//
// Usage: node --import ./tests/support/register.mjs --test tests/
const EXTENSIONS = [".js", ".jsx", ".mjs"];

export async function resolve(specifier, context, nextResolve) {
  try {
    return await nextResolve(specifier, context);
  } catch (err) {
    const isRelative = specifier.startsWith("./") || specifier.startsWith("../");
    if (!isRelative || err?.code !== "ERR_MODULE_NOT_FOUND") throw err;
    for (const ext of EXTENSIONS) {
      try {
        return await nextResolve(specifier + ext, context);
      } catch { /* try next extension */ }
    }
    throw err;
  }
}
