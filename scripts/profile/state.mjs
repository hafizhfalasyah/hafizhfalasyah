import path from "node:path";

export const ROOT = path.resolve(import.meta.dirname, "../..");

/** Salinan lokal branch `output`: data GitHub dan kartu SVG. Tidak di-commit di branch ini. */
export const STATE_DIR = path.join(ROOT, ".profile");
