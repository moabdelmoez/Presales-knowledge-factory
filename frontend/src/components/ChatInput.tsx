import { useId, useMemo, useRef, useState } from "react"
import { useTranslation, Trans } from "react-i18next"
import {
  ArrowUp, BookOpen, ChevronDown, X,
  Presentation, FileCode, Waypoints,
  type LucideIcon,
} from "lucide-react"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useKnowledgeBases } from "@/hooks/useKnowledgeBases"
import { cn } from "@/lib/utils"

export interface SlashCommand {
  id: string
  cmd: string
  icon: LucideIcon
}

/**
 * Slash commands for generators. Plain text (no command) is a grounded chat turn
 * that answers questions from the wiki — asking IS the default, so there is no
 * separate `/ask` command. `/html` is intentionally absent. KB-lifecycle actions
 * (recompile / add documents) deliberately live on the KB's own surface (the
 * settings gear + Documents pane), NOT here — chat is for Q&A and generation.
 *
 * `id`/`cmd`/`icon` are code; user-facing `label`/`desc` are looked up at render
 * time via `t(\`commands.${id}.label|desc\`)` (i18n `chat` namespace).
 */
export const slashCommands: SlashCommand[] = [
  { id: "deck", cmd: "/deck", icon: Presentation },
  { id: "skill", cmd: "/skill", icon: FileCode },
  { id: "visualize", cmd: "/visualize", icon: Waypoints },
]

interface Props {
  /** Selected KB *name* (the real KB identifier; there is no "auto" scope). */
  kbId: string
  onKbChange?: (id: string) => void
  onSend: (text: string, command: SlashCommand | null) => boolean
  placement?: "above" | "below"
  placeholder?: string
  disabled?: boolean
}

export default function ChatInput({
  kbId, onKbChange, onSend, placement = "above", placeholder, disabled,
}: Props) {
  const { t } = useTranslation(["chat", "common"])
  const { knowledge_bases: kbs, status, reload } = useKnowledgeBases()
  const inputId = useId()
  const [value, setValue] = useState("")
  const [cmd, setCmd] = useState<SlashCommand | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [idx, setIdx] = useState(0)
  const taRef = useRef<HTMLTextAreaElement>(null)

  const query = !cmd && value.startsWith("/") ? value.slice(1) : null
  const filtered = useMemo(() => {
    if (query === null) return []
    const q = query.toLowerCase()
    return slashCommands.filter(
      (c) => c.cmd.slice(1).startsWith(q) || t(`commands.${c.id}.label`).includes(query),
    )
  }, [query, t])

  const currentKb = kbs.find(k => k.name === kbId)
  const canSend = !disabled && status === "ready" && !!currentKb && (!!value.trim() || !!cmd)

  const pick = (c: SlashCommand) => {
    setCmd(c)
    setValue("")
    setMenuOpen(false)
    taRef.current?.focus()
  }

  const send = () => {
    if (!canSend || !onSend(value.trim(), cmd)) return
    setValue("")
    setMenuOpen(false)
    setCmd(null)
    taRef.current?.focus()
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (menuOpen && filtered.length && !e.nativeEvent.isComposing) {
      if (e.key === "ArrowDown") { e.preventDefault(); setIdx((i) => (i + 1) % filtered.length); return }
      if (e.key === "ArrowUp") { e.preventDefault(); setIdx((i) => (i - 1 + filtered.length) % filtered.length); return }
      if (e.key === "Enter" || (e.key === "Tab" && !e.shiftKey)) { e.preventDefault(); pick(filtered[idx] ?? filtered[0]); return }
      if (e.key === "Escape") { setMenuOpen(false); return }
    }
    if (e.key === "Backspace" && value === "" && cmd) { setCmd(null); return }
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send() }
  }

  return (
    <div className="relative">
      {/* 斜杠命令面板 */}
      {menuOpen && filtered.length > 0 && (
        <div className={cn("absolute inset-x-0 max-h-[45dvh] rounded-lg bg-popover border shadow-lg overflow-auto z-20",
          placement === "below" ? "top-full mt-2" : "bottom-full mb-2")}>
          <div className="px-3 pt-2.5 pb-1 text-[11px] font-semibold text-muted-foreground tracking-wide">{t("commands.paletteHeading")}</div>
          {filtered.map((c, i) => (
            <button
              key={c.id}
              onMouseDown={e => e.preventDefault()}
              onClick={() => pick(c)}
              onMouseEnter={() => setIdx(i)}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors",
                i === idx ? "bg-accent-brand/10" : "",
              )}
            >
              <span className="grid place-items-center shrink-0 text-muted-foreground">
                <c.icon className="w-4 h-4" />
              </span>
              <span className="min-w-0">
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-mono2 text-[13px] font-medium text-accent-brand">{c.cmd}</span>
                  <span className="text-[13px] font-medium text-foreground">{t(`commands.${c.id}.label`)}</span>
                </span>
                <span className="block text-[12px] text-muted-foreground truncate">{t(`commands.${c.id}.desc`)}</span>
              </span>
              {i === idx && <kbd className="hidden sm:block ml-auto text-xs text-muted-foreground border rounded px-1 py-0.5">Tab</kbd>}
            </button>
          ))}
        </div>
      )}

      {/* 输入框 */}
      <div className="composer rounded-apple-lg border border-input bg-background focus-within:border-accent-brand">
        <label htmlFor={inputId} className="block px-4 pt-3 text-xs font-semibold text-muted-foreground">{t("input.label")}</label>
        {/* 命令 chip */}
        {cmd && (
          <div className="px-3 pt-3">
            <span className="inline-flex max-w-full items-center gap-1.5 rounded-lg bg-accent-brand/10 border border-accent-brand/20 pl-2 pr-1">
              <cmd.icon className="w-3.5 h-3.5 text-accent-brand" />
              <span className="font-mono2 text-[12px] font-medium text-accent-brand">{cmd.cmd}</span>
              <span className="text-[12px] text-accent-brand">{t(`commands.${cmd.id}.label`)}</span>
              <button aria-label={t("input.remove")} onClick={() => { setCmd(null); taRef.current?.focus() }} className="grid place-items-center rounded hover:bg-accent-brand/15 text-accent-brand">
                <X className="w-3 h-3" />
              </button>
            </span>
          </div>
        )}
        <textarea
          id={inputId}
          ref={taRef}
          value={value}
          onChange={e => {
            setValue(e.target.value)
            setMenuOpen(!cmd && e.target.value.startsWith("/"))
            setIdx(0)
          }}
          onKeyDown={onKeyDown}
          disabled={disabled}
          rows={2}
          placeholder={placeholder ?? (cmd ? t("input.cmdPlaceholder", { label: t(`commands.${cmd.id}.label`) }) : t("input.defaultPlaceholder"))}
          className="block w-full resize-none bg-transparent px-4 py-2 text-base leading-relaxed outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
        />
        <div className="flex items-center gap-2 p-2">
          {/* 作用域选择：必须选择一个真实知识库（无「自动选择」） */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button disabled={disabled || status === "loading"} title={currentKb?.name} className="min-w-0 flex items-center gap-2 px-2 rounded-md text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground">
                <BookOpen className="w-4 h-4 shrink-0" />
                <span className="truncate">{status === "loading" ? t("common:catalog.loading") : currentKb?.name || t("input.selectKb")}</span>
                <ChevronDown className="w-3 h-3 shrink-0" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-64 max-w-[85vw]">
              {status === "error" ? (
                <DropdownMenuItem className="cursor-pointer" onSelect={reload}>{t("common:actions.retry")}</DropdownMenuItem>
              ) : kbs.length === 0 && (
                <DropdownMenuItem disabled className="text-[13px] text-muted-foreground">
                  {t("input.noKbs")}
                </DropdownMenuItem>
              )}
              {kbs.map(k => (
                <DropdownMenuItem key={k.name} onSelect={() => onKbChange?.(k.name)} className="cursor-pointer text-sm">
                  <span className="truncate">{k.name}</span>
                  {k.name === kbId && <span className="ml-auto text-accent-brand text-[11px]">{t("input.current")}</span>}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <div className="flex-1" />
          <span className="text-xs shrink-0 text-muted-foreground hidden sm:block">
            <Trans t={t} i18nKey="input.hint" components={[<span className="font-mono2 text-accent-brand" />]} />
          </span>
          <button
            onClick={send}
            aria-label={t("input.send")}
            disabled={!canSend}
            className={cn(
              "size-11 shrink-0 rounded-lg grid place-items-center",
              canSend ? "bg-accent-brand text-brand-contrast hover:brightness-95" : "bg-muted text-muted-foreground",
            )}
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
