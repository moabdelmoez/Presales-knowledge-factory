import { UN_LANGUAGES } from "@/lib/languages"

export const UN_LANG_LIST_ID = "un-languages"
export function UnLanguageDatalist() {
  return (
    <datalist id={UN_LANG_LIST_ID}>
      {UN_LANGUAGES.map((l) => (
        <option key={l.value} value={l.value} />
      ))}
    </datalist>
  )
}
