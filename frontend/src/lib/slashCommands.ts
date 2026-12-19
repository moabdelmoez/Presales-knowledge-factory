import { Presentation, FileCode, Waypoints, type LucideIcon } from "lucide-react"

export interface SlashCommand {
  id: string
  cmd: string
  icon: LucideIcon
}

// Chat translates command labels and descriptions using the command ID.
export const slashCommands: SlashCommand[] = [
  { id: "deck", cmd: "/deck", icon: Presentation },
  { id: "skill", cmd: "/skill", icon: FileCode },
  { id: "visualize", cmd: "/visualize", icon: Waypoints },
]
