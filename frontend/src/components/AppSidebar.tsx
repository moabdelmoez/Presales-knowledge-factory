import { useState, type ReactNode } from "react"
import { NavLink, useLocation } from "react-router"
import { useTranslation } from "react-i18next"
import { MessageSquare, Library, Settings2, Plus, Menu, PanelLeft } from "lucide-react"
import presalesLogo from "@/assets/presales-logo.png"
import { cn } from "@/lib/utils"
import { useKnowledgeBases } from "@/hooks/useKnowledgeBases"
import { useIsMobile } from "@/hooks/use-mobile"
import { ThemeToggle } from "@/lib/theme"
import CreateKbDialog from "@/components/CreateKbDialog"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"

function Brand() {
  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <img src={presalesLogo} alt="" width={32} height={32} className="shrink-0 rounded-[10px]" />
      <span className="max-w-[10em] text-balance text-sm font-bold leading-[1.18] tracking-tight sm:text-[15px]">{document.title}</span>
    </div>
  )
}

function Navigation({ close }: { close?: () => void }) {
  const { t } = useTranslation("common")
  const { knowledge_bases: kbs, status, reload } = useKnowledgeBases()
  const row = ({ isActive }: { isActive: boolean }) => cn(
    "flex min-h-11 items-center gap-3 rounded-md px-3 text-sm",
    isActive ? "bg-accent-brand/10 text-accent-brand font-semibold" : "text-muted-foreground hover:bg-accent hover:text-foreground",
  )
  return (
    <aside id="workspace-nav" className="flex h-full min-h-0 flex-col bg-sidebar p-3">
      <div className="px-2 pr-10 md:pr-2 py-2 mb-5"><Brand /></div>
      <nav className="space-y-1">
        <NavLink to="/" end onClick={close} className={row}><MessageSquare size={17} />{t("nav.home")}</NavLink>
        <NavLink to="/kb" end onClick={close} className={row}><Library size={17} />{t("nav.kbs")}</NavLink>
      </nav>
      <div className="mt-5 pl-3 flex items-center justify-between border-t pt-2">
        <span className="text-xs font-semibold text-muted-foreground">{t("nav.kbs")}</span>
        <CreateKbDialog>
          <button className="icon-action" aria-label={t("actions.newKb")} title={t("actions.newKb")}>
            <Plus size={17} />
          </button>
        </CreateKbDialog>
      </div>
      <nav aria-label={t("nav.kbs")} className="flex-1 space-y-1 overflow-y-auto">
        {status === "loading" && <p role="status" className="px-3 py-2 text-xs text-muted-foreground">{t("catalog.loading")}</p>}
        {status === "error" && <div className="px-3 text-sm">
          <p>{t("catalog.error")}</p>
          <button className="text-accent-brand hover:underline" onClick={reload}>{t("actions.retry")}</button>
        </div>}
        {status === "ready" && !kbs.length && <p className="px-3 text-sm text-muted-foreground">{t("catalog.empty")}</p>}
        {kbs.map(kb => (
          <NavLink key={kb.name} to={`/kb/${encodeURIComponent(kb.name)}`} onClick={close} className={row}>
            <span className="truncate" title={kb.name}>{kb.name}</span>
            <span aria-hidden="true" className="ml-auto text-xs tabular-nums">{kb.document_count}</span>
            <span className="sr-only">{t("catalog.docs", { count: kb.document_count })}</span>
          </NavLink>
        ))}
      </nav>
      <div className="mt-2 pt-2 border-t">
        <NavLink to="/settings" onClick={close} className={row}><Settings2 size={17} />{t("nav.settings")}</NavLink>
      </div>
    </aside>
  )
}

function MobileMenu() {
  const [open, setOpen] = useState(false)
  const { t } = useTranslation("common")
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger className="icon-action" aria-label={t("nav.menu")}><Menu size={20} /></SheetTrigger>
      <SheetContent side="left" aria-describedby={undefined} className="w-[min(90vw,320px)] gap-0 data-[state=open]:duration-150 data-[state=closed]:duration-150">
        <SheetTitle className="sr-only">{t("nav.menu")}</SheetTitle>
        <Navigation close={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  )
}

export default function AppSidebar({ children }: { children: ReactNode }) {
  const { t } = useTranslation("common")
  const mobile = useIsMobile()
  const { pathname } = useLocation()
  const [expanded, setExpanded] = useState(true)
  const label = t(expanded ? "nav.collapse" : "nav.expand")
  return (
    <div className="flex flex-1 min-h-0 w-full">
      {!mobile && expanded && <div className="w-[248px] shrink-0 border-r"><Navigation /></div>}
      <div className="flex flex-1 min-w-0 flex-col">
        <header className="flex min-h-[60px] shrink-0 items-center gap-1 px-1 sm:px-4">
          {mobile ? <MobileMenu key={pathname} /> : (
            <button className="icon-action" aria-expanded={expanded} aria-controls={expanded ? "workspace-nav" : undefined} aria-label={label} title={label} onClick={() => setExpanded(!expanded)}>
              <PanelLeft size={18} />
            </button>
          )}
          {(mobile || !expanded) && <Brand />}
          <ThemeToggle className="icon-action ml-auto" />
        </header>
        <main className="relative min-h-0 flex-1 overflow-hidden">{children}</main>
      </div>
    </div>
  )
}
