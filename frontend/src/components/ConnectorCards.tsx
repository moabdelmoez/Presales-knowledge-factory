import { ExternalLink } from "lucide-react"
import { useTranslation } from "react-i18next"

const connectors = { gdrive: "Google Drive", s3: "Amazon S3", onedrive: "OneDrive" }

export default function ConnectorLinks() {
  const { t } = useTranslation("common")
  return (
    <ul className="divide-y border-y">
      {Object.entries(connectors).map(([id, name]) => (
        <li key={id}>
          <a
            href={`https://github.com/VectifyAI/OpenKB/issues?q=${encodeURIComponent("is:issue label:connector:" + id)}`}
            target="_blank" rel="noopener noreferrer"
            className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 p-2 text-sm hover:bg-muted"
          >
            {name}
            <span className="inline-flex items-center gap-2 text-accent-brand">{t("connector.issues")}<ExternalLink size={14} /></span>
          </a>
        </li>
      ))}
    </ul>
  )
}
