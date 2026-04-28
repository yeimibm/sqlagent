import { Outlet } from "react-router-dom"
import { Database, Sparkles } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"

export function AppLayout() {
  return (
    <div className="min-h-svh bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 md:flex-row md:items-center md:justify-between md:px-6">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Database />
            </div>
            <div className="flex flex-col">
              <span className="text-base font-semibold">Agente SQL Chinook</span>
              <span className="text-sm text-muted-foreground">
                Consultas en lenguaje natural sobre PostgreSQL
              </span>
            </div>
          </div>
          <Badge variant="secondary">
            <Sparkles data-icon="inline-start" />
            LangGraph + SQL
          </Badge>
        </div>
      </header>
      <main className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 md:px-6">
        <Outlet />
      </main>
      <Separator />
    </div>
  )
}
