import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Cpu, FolderCog, Cloud, Info, Loader2, Save, KeyRound, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { getGlobalConfig, patchGlobalConfig, type GlobalConfig, type GlobalConfigPatch } from '@/api/config'
import ConnectorCards from '@/components/ConnectorCards'
import AboutTab from '@/components/AboutTab'
import EntityTypesEditor from '@/components/EntityTypesEditor'
import { cn } from '@/lib/utils'
import { useKnowledgeBases } from '@/hooks/useKnowledgeBases'
import { UnLanguageDatalist, UN_LANG_LIST_ID } from '@/components/UnLanguageDatalist'

const errMsg = (e: unknown) => (e instanceof Error ? e.message : String(e))

// Labels resolve at render time via `t(\`settings:tabs.${id}\`)`; `id` is code.
const subtabs = [
  { id: 'model', icon: Cpu },
  { id: 'general', icon: FolderCog },
  { id: 'conn', icon: Cloud },
  { id: 'about', icon: Info },
] as const

const inputCls =
  'mt-1.5 w-full h-9 rounded-md border border-input bg-transparent px-3 text-[13px] font-mono2 outline-none focus-visible:ring-2 focus-visible:ring-ring focus:border-accent-brand'

export default function Settings() {
  // 'kbSettings' is pulled in to REUSE the per-KB gear's credential copy
  // (keyPlaceholder*/keyHint*/clear/baseLabel/basePlaceholder) verbatim, so the
  // global and per-KB credential UIs read identically. This only references
  // those keys; it does not own or modify the kbSettings namespace.
  const { t } = useTranslation(['settings', 'common', 'kbSettings'])
  const [tab, setTab] = useState<string>('model')
  const { reload } = useKnowledgeBases()

  // Last-fetched baseline. The editable form fields below are diffed against
  // this to build a minimal merge-patch on save.
  const [config, setConfig] = useState<GlobalConfig | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [attempt, setAttempt] = useState(0)

  // Editable form state.
  const [model, setModel] = useState('')
  const [language, setLanguage] = useState('')
  const [threshold, setThreshold] = useState('')
  // Entity-extraction vocabulary, edited as chips. Seeded from the CLEANED
  // effective list (always includes "other"); diffed order-sensitively in
  // buildPatch. Server re-cleans on save, so client edits stay lightweight.
  const [entityTypes, setEntityTypes] = useState<string[]>([])
  // KB root directory. Emptying a previously-set root clears it (null → default),
  // mirroring the credential-base's empty→null discipline in buildPatch.
  const [kbRoot, setKbRoot] = useState('')
  // Global-default credentials (written to ~/.config/openkb/.env). The API key
  // is write-only: its value is never fetched, so the input starts empty and a
  // non-empty value means "rotate". `clearKey` defers an explicit-null removal
  // of an existing key into the same save (never echoing the value).
  const [apiKey, setApiKey] = useState('')
  const [apiBase, setApiBase] = useState('')
  const [clearKey, setClearKey] = useState(false)

  const [saving, setSaving] = useState(false)

  /** Set the baseline and repopulate the form from a fresh global config. */
  const applyConfig = useCallback((c: GlobalConfig) => {
    setConfig(c)
    setModel(c.model)
    setLanguage(c.language)
    setThreshold(String(c.pageindex_threshold))
    setEntityTypes(c.entity_types)
    setKbRoot(c.kb_root ?? '')
    setApiBase(c.openai_api_base ?? '')
    setApiKey('')
    setClearKey(false)
  }, [])

  useEffect(() => {
    let cancelled = false
    getGlobalConfig()
      .then((c) => !cancelled && applyConfig(c))
      .catch((e) => !cancelled && setLoadError(errMsg(e)))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [applyConfig, attempt])

  /**
   * Diff the form against the baseline into a minimal merge-patch. The three
   * scalars are required, so an empty input is "no change", never a clear (they
   * never emit `null`). Credentials follow the per-KB gear's discipline: an
   * unchanged base is omitted, emptying a previously-set base clears it (null),
   * the api_key is sent only when the user typed one (rotate) or as an explicit
   * `null` when the user asked to clear an existing key. `api_key: ""` is never
   * sent (that would set an empty key). An omitted field is dropped by
   * JSON.stringify and left unchanged server-side (RFC 7386).
   */
  const buildPatch = useCallback(() => {
    const patch: GlobalConfigPatch = {}
    if (!config) return { patch, dirty: false }
    const cfg: NonNullable<GlobalConfigPatch['config']> = {}
    const m = model.trim()
    if (m && m !== config.model) cfg.model = m
    const l = language.trim()
    if (l && l !== config.language) cfg.language = l
    // Threshold is a positive doc-count cutoff; enforce the input's own min={1}
    // (a whole number >= 1). Anything else is invalid and simply not emitted —
    // the inline hint below the field surfaces why (see `thresholdInvalid`).
    const n = Number(threshold)
    if (threshold.trim() !== '' && Number.isInteger(n) && n >= 1 && n !== config.pageindex_threshold) {
      cfg.pageindex_threshold = n
    }
    // Order-INSENSITIVE compare: the vocabulary is a set (the compiler treats
    // it as an allowlist), and removing-then-re-adding a type appends it at the
    // end — so a same-set reorder must NOT dirty the form or persist a no-op.
    const a = [...entityTypes].sort()
    const b = [...config.entity_types].sort()
    if (a.length !== b.length || a.some((v, i) => v !== b[i])) {
      cfg.entity_types = entityTypes
    }
    if (Object.keys(cfg).length > 0) patch.config = cfg
    // When kb_root is env-pinned the field is read-only and the effective value
    // is the OPENKB_KB_ROOT env root, so never diff/emit it — a Save would
    // toast success then `applyConfig` would revert the field to the env root.
    if (!config.kb_root_env_pinned) {
      const rootTrim = kbRoot.trim()
      const currentRoot = config.kb_root ?? ''
      if (rootTrim !== currentRoot) patch.kb_root = rootTrim === '' ? null : rootTrim
    }
    const baseTrim = apiBase.trim()
    const currentBase = config.openai_api_base ?? ''
    if (baseTrim !== currentBase) patch.openai_api_base = baseTrim === '' ? null : baseTrim
    if (clearKey) patch.api_key = null
    else if (apiKey !== '') patch.api_key = apiKey
    return { patch, dirty: Object.keys(patch).length > 0 }
  }, [config, model, language, threshold, entityTypes, kbRoot, apiBase, apiKey, clearKey])

  const dirty = useMemo(() => buildPatch().dirty, [buildPatch])

  const save = useCallback(async () => {
    const { patch, dirty } = buildPatch()
    if (!dirty) {
      toast.info(t('common:noChanges'))
      return
    }
    setSaving(true)
    try {
      applyConfig(await patchGlobalConfig(patch))
      if (patch.kb_root !== undefined) reload()
      toast.success(t('settings:savedToast'))
    } catch (e) {
      toast.error(t('common:saveError', { error: errMsg(e) }))
    } finally {
      setSaving(false)
    }
  }, [buildPatch, applyConfig, reload, t])

  const hasKey = !!config?.has_api_key
  // Env-pinned root is display-only: it shows the effective OPENKB_KB_ROOT and
  // cannot be edited here (buildPatch also refuses to diff/emit it).
  const kbRootPinned = !!config?.kb_root_env_pinned
  // Non-empty threshold that isn't a whole number >= 1 (the input's own min).
  // Empty means "no change", so it is never flagged as invalid here.
  const thresholdInvalid = useMemo(() => {
    const s = threshold.trim()
    if (s === '') return false
    const n = Number(s)
    return !Number.isInteger(n) || n < 1
  }, [threshold])

  return (
    <div className="h-full overflow-y-auto">
      <div className="page-width py-5">
        <h1 className="text-2xl font-bold tracking-tight">{t('common:nav.settings')}</h1>

        {/* 子页签 */}
        <div className="mt-4 grid grid-cols-2 sm:flex sm:flex-wrap gap-1 border-b">
          {subtabs.map((st) => (
            <button
              key={st.id}
              onClick={() => setTab(st.id)}
              aria-pressed={tab === st.id}
              className={cn(
                'inline-flex items-center justify-center gap-1.5 px-2 sm:px-4 border-b-2 text-sm hover:bg-muted',
                tab === st.id ? 'border-accent-brand text-accent-brand font-semibold' : 'border-transparent text-muted-foreground',
              )}
            >
              <st.icon className="w-3.5 h-3.5" />
              {t(`settings:tabs.${st.id}`)}
            </button>
          ))}
        </div>

        {loading && <p role="status" className="mt-4 text-sm">{t('common:loading')}</p>}
        {loadError && (
          <div role="alert" className="mt-4 text-sm">
            {t('common:configLoadError', { error: loadError })}
            <button className="ml-2 text-accent-brand hover:underline" onClick={() => {
              setLoading(true)
              setLoadError(null)
              setAttempt(n => n + 1)
            }}>{t('common:actions.retry')}</button>
          </div>
        )}

        {/* ---------- 模型 ---------- */}
        {tab === 'model' && (
          <div className="mt-5 space-y-4">
            <div className="pb-6 border-b">
              <div className="flex items-center gap-2 text-[14px] font-semibold text-foreground">
                <Cpu className="w-4 h-4 text-accent-brand" />{t('settings:modelSection.title')}
              </div>
              <p className="mt-0.5 text-[12.5px] text-muted-foreground">
                {t('settings:modelSection.desc')}
              </p>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="model" className="text-sm font-medium">{t('common:fields.model')}</label>
                  <input
                    id="model"
                    value={model}
                    disabled={loading || !config}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="gpt-5.4"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label htmlFor="threshold" className="text-sm font-medium">{t('common:fields.threshold')}</label>
                  <input
                    id="threshold"
                    type="number"
                    min={1}
                    step={1}
                    value={threshold}
                    disabled={loading || !config}
                    aria-invalid={thresholdInvalid}
                    onChange={(e) => setThreshold(e.target.value)}
                    placeholder="20"
                    className={cn(inputCls, thresholdInvalid && 'border-red-500 focus:border-red-500 focus-visible:ring-red-500/40')}
                  />
                  {thresholdInvalid && (
                    <p className="mt-1.5 text-[11.5px] text-red-600 dark:text-red-400">
                      {t('settings:modelSection.thresholdInvalid')}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* 全局默认凭证（写入 ~/.config/openkb/.env） */}
            <div className="pt-2">
              <div className="flex items-center gap-2 text-[14px] font-semibold text-foreground">
                <KeyRound className="w-4 h-4 text-accent-brand" />{t('settings:credSection.title')}
              </div>
              <p className="mt-0.5 text-[12.5px] text-muted-foreground">
                {t('settings:credSection.desc')}
              </p>

              <div className="mt-4 space-y-4">
                <div>
                  <label htmlFor="api-key" className="text-sm font-medium flex items-center gap-1">
                    <KeyRound className="w-3 h-3" />API Key
                  </label>
                  <input
                    id="api-key"
                    type="password"
                    value={apiKey}
                    autoComplete="new-password"
                    disabled={loading || !config}
                    onChange={(e) => {
                      setApiKey(e.target.value)
                      if (e.target.value !== '') setClearKey(false)
                    }}
                    placeholder={hasKey ? t('kbSettings:keyPlaceholderSet') : t('kbSettings:keyPlaceholderUnset')}
                    className={inputCls}
                  />
                  <div className="mt-1.5 flex items-center gap-2 text-[11.5px] text-muted-foreground">
                    <span className={cn('inline-block w-1.5 h-1.5 rounded-full', hasKey && !clearKey ? 'bg-emerald-500' : 'bg-muted-foreground/40')} />
                    {clearKey
                      ? t('settings:credSection.clearPending')
                      : hasKey
                        ? t('kbSettings:keyHintSet')
                        : t('kbSettings:keyHintUnset')}
                    {hasKey && !clearKey && apiKey === '' && (
                      <button
                        type="button"
                        onClick={() => setClearKey(true)}
                        disabled={loading || !config}
                        className="ml-auto inline-flex items-center gap-1 h-7 px-2.5 rounded-lg border border-[hsl(var(--glass-border))] text-[12px] font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors disabled:opacity-60"
                      >
                        <Trash2 className="w-3 h-3" />{t('kbSettings:clear')}
                      </button>
                    )}
                    {clearKey && (
                      <button
                        type="button"
                        onClick={() => setClearKey(false)}
                        className="ml-auto inline-flex items-center h-7 px-2.5 rounded-lg border border-[hsl(var(--glass-border))] text-[12px] font-medium text-muted-foreground hover:bg-accent transition-colors"
                      >
                        {t('settings:credSection.undoClear')}
                      </button>
                    )}
                  </div>
                </div>
                <div>
                  <label htmlFor="api-base" className="text-sm font-medium">{t('kbSettings:baseLabel')}</label>
                  <input
                    id="api-base"
                    value={apiBase}
                    disabled={loading || !config}
                    onChange={(e) => setApiBase(e.target.value)}
                    placeholder={t('kbSettings:basePlaceholder')}
                    className={inputCls}
                  />
                </div>
              </div>
            </div>

            <SaveBar dirty={dirty} saving={saving} onSave={save} disabled={loading || !config || thresholdInvalid} />
          </div>
        )}

        {/* ---------- 通用 ---------- */}
        {tab === 'general' && (
          <div className="mt-5 space-y-4">
            <div className="space-y-5">
              <div>
                <label htmlFor="wiki-language" className="text-sm font-medium">{t('common:fields.wikiLanguage')}</label>
                <p className="mt-0.5 text-[12px] text-muted-foreground">{t('settings:general.langDesc')}</p>
                <input
                  id="wiki-language"
                  list={UN_LANG_LIST_ID}
                  value={language}
                  disabled={loading || !config}
                  onChange={(e) => setLanguage(e.target.value)}
                  placeholder="en"
                  className={cn(inputCls, 'max-w-[240px]')}
                />
                <UnLanguageDatalist />
              </div>

              <div>
                <label htmlFor="entity-types" className="text-sm font-medium">{t('common:fields.entityTypes')}</label>
                <p className="mt-0.5 text-[12px] text-muted-foreground">{t('settings:general.entityTypesDesc')}</p>
                <div className="mt-1.5 max-w-[560px]">
                  <EntityTypesEditor
                    id="entity-types"
                    value={entityTypes}
                    disabled={loading || !config}
                    onChange={setEntityTypes}
                  />
                </div>
                <p className="mt-1.5 text-[11.5px] text-muted-foreground">{t('settings:general.entityTypesNote')}</p>
              </div>

              <div>
                <label htmlFor="kb-root" className="text-sm font-medium">{t('settings:general.kbRootLabel')}</label>
                <p className="mt-0.5 text-[12px] text-muted-foreground">{t('settings:general.kbRootDesc')}</p>
                <input
                  id="kb-root"
                  value={kbRoot}
                  disabled={loading || !config}
                  readOnly={kbRootPinned}
                  aria-readonly={kbRootPinned}
                  onChange={(e) => setKbRoot(e.target.value)}
                  placeholder={t('settings:general.kbRootPlaceholder')}
                  className={cn(
                    inputCls,
                    'max-w-[420px]',
                    kbRootPinned && 'cursor-not-allowed bg-muted/40 text-muted-foreground',
                  )}
                />
                {kbRootPinned && (
                  <p className="mt-1.5 text-[11.5px] text-muted-foreground">{t('settings:general.kbRootEnvPinned')}</p>
                )}
              </div>
            </div>

            <SaveBar dirty={dirty} saving={saving} onSave={save} disabled={loading || !config || thresholdInvalid} />
          </div>
        )}

        {tab === 'conn' && (
          <div className="mt-5 space-y-3">
            <p className="text-sm text-muted-foreground">
              {t('settings:conn.note')}
            </p>
            <ConnectorCards />
          </div>
        )}

        {/* ---------- 关于 ---------- */}
        {tab === 'about' && <AboutTab />}
      </div>
    </div>
  )
}

function SaveBar({
  dirty, saving, disabled, onSave,
}: {
  dirty: boolean
  saving: boolean
  disabled: boolean
  onSave: () => void
}) {
  const { t } = useTranslation('settings')
  return (
    <div className="flex items-center gap-3">
      <button
        onClick={onSave}
        disabled={disabled || saving || !dirty}
        className="primary-action disabled:opacity-50"
      >
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        {t('saveChanges')}
      </button>
      {dirty && !saving && <span className="text-[12px] text-muted-foreground">{t('unsaved')}</span>}
    </div>
  )
}
