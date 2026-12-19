import i18n from "i18next"
import { initReactI18next } from "react-i18next"
import resourcesToBackend from "i18next-resources-to-backend"

void i18n
  .use(
    resourcesToBackend(
      (_language: string, namespace: string) => import(`../locales/en/${namespace}.json`),
    ),
  )
  .use(initReactI18next)
  .init({
    lng: "en",
    fallbackLng: "en",
    supportedLngs: ["en"],
    ns: ["common"], // preload only the always-visible chrome; rest are lazy
    defaultNS: "common",
    interpolation: { escapeValue: false }, // React already escapes
    react: { useSuspense: false }, // no Suspense boundaries in the tree; avoid a hard suspend
  })

export default i18n
