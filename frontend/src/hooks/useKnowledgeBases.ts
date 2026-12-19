import { createContext, useCallback, useContext, useEffect, useState } from "react"
import { listKbs, type KbListResponse } from "@/api/kb"

type Catalog = KbListResponse & { status: "loading" | "ready" | "error" }
const initial: Catalog = { status: "loading", root: "", knowledge_bases: [] }

export function useCatalog() {
  const [catalog, setCatalog] = useState(initial)
  const [version, setVersion] = useState(0)
  const reload = useCallback(() => {
    setCatalog(previous => ({ ...previous, status: "loading" }))
    setVersion(n => n + 1)
  }, [])

  useEffect(() => {
    let active = true
    listKbs().then(
      result => { if (active) setCatalog({ ...result, status: "ready" }) },
      () => { if (active) setCatalog({ ...initial, status: "error" }) },
    )
    return () => { active = false }
  }, [version])

  return { ...catalog, reload }
}

export const CatalogContext = createContext<ReturnType<typeof useCatalog> | null>(null)

export function useKnowledgeBases() {
  const catalog = useContext(CatalogContext)
  if (!catalog) throw new Error("Missing knowledge base catalog")
  return catalog
}
