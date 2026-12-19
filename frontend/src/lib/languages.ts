/**
 * Quick-pick suggestions for the wiki output language. Each option uses the
 * language's own name, which is passed to the compile prompt. The input also
 * accepts a custom language.
 */
export interface UnLanguage {
  value: string
  label: string
}

export const UN_LANGUAGES: UnLanguage[] = [
  { value: "English", label: "English" },
  { value: "Français", label: "Français" },
  { value: "Español", label: "Español" },
  { value: "العربية", label: "العربية" }, // Arabic
  { value: "Русский", label: "Русский" }, // Russian
]
