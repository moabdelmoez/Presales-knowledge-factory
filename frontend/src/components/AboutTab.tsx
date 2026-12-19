import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BookOpen, ExternalLink, Github, Globe } from 'lucide-react'
import { getMeta } from '@/api/meta'
import presalesLogo from '@/assets/presales-logo.png'

// Labels resolve at render time via `t(\`about.links.${id}\`)`; href/icon are code.
const LINKS: { id: string; href: string; icon: typeof Globe }[] = [
  { id: 'repo', href: 'https://github.com/moabdelmoez/Presales-knowledge-factory', icon: Github },
  { id: 'pageindex', href: 'https://github.com/VectifyAI/PageIndex', icon: Github },
  { id: 'docs', href: 'https://docs.pageindex.ai', icon: BookOpen },
  { id: 'company', href: 'https://vectify.ai', icon: Globe },
]

export default function AboutTab() {
  const { t } = useTranslation('settings')
  const [version, setVersion] = useState<string | null>(null)
  useEffect(() => {
    let cancelled = false
    getMeta()
      .then((m) => { if (!cancelled) setVersion(m.version) })
      .catch(() => setVersion(null))
    return () => { cancelled = true }
  }, [])

  return (
    <div className="mt-5 max-w-[560px] space-y-6">
      <div className="flex items-center gap-3">
        <img src={presalesLogo} alt="" width={44} height={44} className="shrink-0 rounded-lg" />
        <div className="min-w-0">
          <div className="text-[16px] font-bold text-foreground">{document.title}</div>
          <div className="text-[12.5px] text-muted-foreground">
            OpenKB{version && <span className="tabular-nums"> · v{version}</span>} · Apache-2.0
          </div>
        </div>
      </div>

      <p className="text-[13.5px] leading-relaxed text-muted-foreground">
        {t('about.blurb')}
      </p>
      <p className="text-[12.5px] text-muted-foreground">{t('about.byline')}</p>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {LINKS.map((l) => (
          <a
            key={l.href}
            href={l.href}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex min-h-11 items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-muted"
          >
            <l.icon className="w-4 h-4 shrink-0 text-muted-foreground transition-colors group-hover:text-accent-brand" />
            <span className="truncate">{t(`about.links.${l.id}`)}</span>
            <ExternalLink className="ml-auto w-3.5 h-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
          </a>
        ))}
      </div>

      <a
        href="https://github.com/VectifyAI/OpenKB"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-accent-brand hover:underline"
      >
        <Github className="w-4 h-4" /> {t('about.engine')}
      </a>
    </div>
  )
}
