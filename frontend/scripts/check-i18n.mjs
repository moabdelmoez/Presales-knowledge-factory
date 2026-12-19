#!/usr/bin/env node
// Check TypeScript and JSX for hardcoded CJK text while allowing comments.

import { readFileSync, readdirSync, statSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { dirname, join, relative } from "node:path"

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..")
const SRC = join(ROOT, "src")
const LOCALES = join(SRC, "locales")
const CJK = /[一-鿿]/

/** Replace comments with spaces (newlines preserved), keeping string/template
 * literal contents and JSX text intact. A tiny state machine over the source. */
function stripComments(src) {
  let out = ""
  let state = "normal" // normal | line | block | sq | dq | tpl
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    const n = src[i + 1] ?? ""
    if (state === "normal") {
      if (c === "/" && n === "/") { state = "line"; out += "  "; i++; continue }
      if (c === "/" && n === "*") { state = "block"; out += "  "; i++; continue }
      if (c === "'") { state = "sq"; out += c; continue }
      if (c === '"') { state = "dq"; out += c; continue }
      if (c === "`") { state = "tpl"; out += c; continue }
      out += c; continue
    }
    if (state === "line") {
      if (c === "\n") { state = "normal"; out += c } else { out += " " }
      continue
    }
    if (state === "block") {
      if (c === "*" && n === "/") { state = "normal"; out += "  "; i++; continue }
      out += c === "\n" ? "\n" : " "; continue
    }
    // string / template literal: preserve contents, honor escapes
    const quote = state === "sq" ? "'" : state === "dq" ? '"' : "`"
    if (c === "\\") { out += c + (src[i + 1] ?? ""); i++; continue }
    if (c === quote) { state = "normal"; out += c; continue }
    out += c
  }
  return out
}

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    const st = statSync(p)
    if (st.isDirectory()) {
      if (p === LOCALES) continue // locale JSON is the source of truth, skip
      walk(p, acc)
    } else if (/\.tsx?$/.test(p)) {
      acc.push(p)
    }
  }
  return acc
}

const leftovers = []
for (const file of walk(SRC)) {
  const stripped = stripComments(readFileSync(file, "utf8"))
  stripped.split("\n").forEach((line, idx) => {
    if (CJK.test(line)) {
      leftovers.push(`${relative(ROOT, file)}:${idx + 1}: ${line.trim()}`)
    }
  })
}

if (leftovers.length) {
  console.error("i18n guard: hardcoded CJK text found in UI source.")
  console.error("Use an English message from src/locales/en/<ns>.json with t().\n")
  for (const l of leftovers) console.error("  " + l)
  process.exit(1)
}
console.log("i18n guard: OK (no hardcoded CJK text in UI source).")
