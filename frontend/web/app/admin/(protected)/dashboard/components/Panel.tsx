import { cn } from "@/lib/utils"

type PanelProps = {
  title: string
  description?: string
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
  contentClassName?: string
}

function Panel({
  title,
  description,
  action,
  children,
  className,
  contentClassName,
}: PanelProps) {
  return (
    <section
      className={cn(
        "flex flex-col rounded-2xl border bg-background shadow-sm",
        className
      )}
    >
      <header className="flex flex-wrap items-start justify-between gap-3 border-b px-6 py-4">
        <div>
          <h2 className="font-semibold">{title}</h2>

          {description && (
            <p className="text-sm text-muted-foreground">
              {description}
            </p>
          )}
        </div>

        {action}
      </header>

      <div className={cn("flex-1 p-6", contentClassName)}>
        {children}
      </div>
    </section>
  )
}

export default Panel
