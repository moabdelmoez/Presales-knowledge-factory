import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Plus } from 'lucide-react'
import CreateKbDialog from '@/components/CreateKbDialog'
import { useKnowledgeBases } from '@/hooks/useKnowledgeBases'

export default function KbList() {
  const { t } = useTranslation(['kbList', 'common'])
  const { knowledge_bases: kbs, status, reload } = useKnowledgeBases()

  return (
    <div className="h-full overflow-y-auto">
      <div className="page-width py-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-bold tracking-tight">{t('title')}</h1>
          <CreateKbDialog>
            <button className="primary-action"><Plus size={16} />{t('common:actions.newKb')}</button>
          </CreateKbDialog>
        </div>
        <div className="mt-6 border-t">
          {status === 'loading' && <p className="py-5 text-sm" role="status">{t('common:catalog.loading')}</p>}
          {status === 'error' && (
            <div role="alert" className="py-5 text-sm">
              {t('common:catalog.error')}{' '}
              <button className="text-accent-brand hover:underline" onClick={reload}>{t('common:actions.retry')}</button>
            </div>
          )}
          {status === 'ready' && !kbs.length && (
            <div className="py-8">
              <h2 className="font-semibold">{t('common:catalog.empty')}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{t('common:catalog.start')}</p>
            </div>
          )}
          {status === 'ready' && kbs.map(kb => (
            <Link key={kb.name} to={`/kb/${encodeURIComponent(kb.name)}`}
              className="grid items-center gap-2 border-b py-4 px-2 hover:bg-muted lg:grid-cols-[minmax(0,1fr)_auto_auto] lg:gap-6">
              <div className="min-w-0">
                <h2 className="font-semibold">{kb.name}</h2>
                {kb.path && <div className="mt-1 truncate text-xs font-mono2 text-muted-foreground" title={kb.path}>{kb.path}</div>}
              </div>
              <span className="text-sm tabular-nums">{t('common:catalog.docs', { count: kb.document_count })}</span>
              <div className="text-xs text-muted-foreground lg:text-right lg:min-w-44">
                <div>{kb.last_compile ? t('updatedAt', { date: kb.last_compile.replace('T', ' ').slice(0, 16) }) : t('notCompiled')}</div>
                <div className="mt-1">{kb.has_raw ? t('rawReady') : t('rawMissing')}</div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
