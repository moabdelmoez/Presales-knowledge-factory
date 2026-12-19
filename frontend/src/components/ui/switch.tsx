"use client"

import * as React from "react"
import * as SwitchPrimitive from "@radix-ui/react-switch"

import { cn } from "@/lib/utils"

function Switch({
  className,
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "group inline-grid size-11 shrink-0 place-items-center rounded-md hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    >
      <span className="pointer-events-none block w-9 rounded-full bg-muted-foreground p-0.5 group-data-[state=checked]:bg-accent-brand">
        <SwitchPrimitive.Thumb
          data-slot="switch-thumb"
          className="block size-4 rounded-full bg-background transition-transform data-[state=checked]:translate-x-4"
        />
      </span>
    </SwitchPrimitive.Root>
  )
}

export { Switch }
