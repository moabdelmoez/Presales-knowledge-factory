import { useEffect, useState } from "react"
import { Link, useLocation, useNavigate } from "react-router"
import { useTranslation } from "react-i18next"
import { Plus, MessageSquare } from "lucide-react"
import ChatInput from "@/components/ChatInput"
import { type SlashCommand } from "@/lib/slashCommands"
import CreateKbDialog from "@/components/CreateKbDialog"
import { useKnowledgeBases } from "@/hooks/useKnowledgeBases"
import { listSessions, type ChatSessionItem } from "@/api/chat"

type RecentSession = ChatSessionItem & { kb: string }

function RecentSessions() {
  const { t } = useTranslation(["home", "common"])
  const { knowledge_bases: kbs } = useKnowledgeBases()
  const [recent, setRecent] = useState<RecentSession[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    Promise.allSettled(kbs.map(async ({ name }) => {
      const { sessions } = await listSessions(name)
      return sessions.map(session => ({ ...session, kb: name }))
    })).then(results => {
      if (!active) return
      setFailed(results.some(r => r.status === "rejected"))
      setRecent(results.flatMap(r => r.status === "fulfilled" ? r.value : [])
        .sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 6))
    })
    return () => { active = false }
  }, [kbs, attempt])

  return (
    <section className="mt-9 min-h-24">
      <h2 className="text-sm font-semibold pb-2 border-b">{t("recentSessions")}</h2>
      {!recent && <p role="status" className="py-4 text-sm text-muted-foreground">{t("loadingSessions")}</p>}
      {failed && <div role="alert" className="text-sm">{t("sessionsError")}{" "}
        <button className="text-accent-brand hover:underline" onClick={() => {
          setFailed(false)
          setRecent(null)
          setAttempt(n => n + 1)
        }}>{t("common:actions.retry")}</button>
      </div>}
      {!failed && recent?.length === 0 && <p className="py-4 text-sm text-muted-foreground">{t("noSessions")}</p>}
      {recent?.map(session => (
        <Link key={session.kb + "/" + session.id} to={`/chat/${encodeURIComponent(session.id)}`} state={{ kbId: session.kb }}
          className="flex items-center gap-3 border-b py-3 px-1 hover:bg-muted">
          <MessageSquare className="size-4 shrink-0 text-muted-foreground" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium">{session.title || t("untitledSession")}</div>
            <div className="truncate text-xs text-muted-foreground">{session.kb}</div>
          </div>
          <time className="text-xs tabular-nums text-muted-foreground" dateTime={session.updated_at}>
            {session.updated_at?.replace("T", " ").slice(0, 16)}
          </time>
        </Link>
      ))}
    </section>
  )
}

export default function Home() {
  const { t } = useTranslation(["home", "common"])
  const navigate = useNavigate()
  const location = useLocation()
  const { knowledge_bases: kbs, status, reload } = useKnowledgeBases()
  const [selection, setSelection] = useState<string>(location.state?.kbId ?? "")
  const kbId = selection || kbs[0]?.name || ""
  const empty = status === "ready" && !kbs.length
  const docs = kbs.reduce((sum, kb) => sum + kb.document_count, 0)

  const send = (text: string, command: SlashCommand | null) => {
    if (status !== "ready" || !kbs.some(kb => kb.name === kbId)) return false
    navigate("/chat/new", {
      state: { text, commandId: command?.id ?? null, cmd: command?.cmd ?? null, kbId },
    })
    return true
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-[840px] px-4 sm:px-8 pt-8 sm:pt-[clamp(1rem,10vh,7rem)] pb-12">
        <h1 className="text-2xl sm:text-[30px] leading-tight font-bold tracking-tight">
          {empty ? t("common:catalog.empty") : t("greeting")}
        </h1>
        <div role="status" className="mt-2 min-h-6 text-sm text-muted-foreground">
          {status === "loading" ? t("common:catalog.loading") : status === "error" ? (
            <>{t("common:catalog.error")} <button className="font-semibold text-accent-brand hover:underline" onClick={reload}>{t("common:actions.retry")}</button></>
          ) : empty ? t("common:catalog.start") : (
            <>{t("common:catalog.docs", { count: docs })} · {t("baseCount", { count: kbs.length })}</>
          )}
        </div>
        {empty && (
          <CreateKbDialog onCreated={setSelection}>
            <button className="primary-action mt-4"><Plus size={16} />{t("common:actions.newKb")}</button>
          </CreateKbDialog>
        )}
        <div className="mt-6">
          <ChatInput kbId={kbId} onKbChange={setSelection} onSend={send} placement="below" />
        </div>
        {status === "ready" && kbs.length > 0 && <RecentSessions />}
      </div>
    </div>
  )
}
