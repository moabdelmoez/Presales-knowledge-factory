import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import type { KbInventory } from '@/api/wiki'

const sections = ['index', 'concepts', 'entities', 'summaries', 'reports', 'documents'] as const
export type Section = typeof sections[number]

export default function KbSections({ inv, active, onSelect }: {
  inv: KbInventory
  active: Section
  onSelect: (section: Section) => void
}) {
  const { t } = useTranslation('kb')
  return (
    <div role="group" aria-label={t('sections')} className="mt-2 grid grid-cols-2 min-[390px]:grid-cols-3 sm:flex sm:flex-wrap sm:gap-x-3">
      {sections.map(section => (
        <button
          key={section}
          onClick={() => onSelect(section)}
          aria-pressed={active === section}
          className={cn('flex flex-wrap items-center justify-center gap-x-1.5 border-b-2 px-1 text-[13px] hover:bg-muted',
            active === section ? 'border-accent-brand font-semibold text-accent-brand' : 'border-transparent text-muted-foreground')}
        >
          {t(`overview.${section}.label`)}
          {section !== 'index' && <span className="text-xs tabular-nums">
            {section === 'documents' ? inv.document_count : inv[section].length}
          </span>}
        </button>
      ))}
    </div>
  )
}
