import { useEffect, useMemo, useState, type FormEvent } from "react"
import {
  Activity,
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Database,
  Loader2,
  Send,
  Table2,
} from "lucide-react"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import {
  consultarUsuario,
  type ChartType,
  type ConsultaResponse,
  type HealthResponse,
  type QueryRow,
  verificarConexion,
} from "@/services/api"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"

const sampleQuestion = "Cuales son los 5 artistas con mas canciones?"

function formatCellValue(value: QueryRow[string]) {
  if (value === null || value === undefined) {
    return "-"
  }

  if (typeof value === "boolean") {
    return value ? "Si" : "No"
  }

  return String(value)
}

function getColumns(data: QueryRow[]) {
  return data.length > 0 ? Object.keys(data[0]) : []
}

function getChartKeys(data: QueryRow[]) {
  const columns = getColumns(data)
  const numericKey = columns.find((column) =>
    data.some((row) => typeof row[column] === "number")
  )
  const labelKey = columns.find((column) => column !== numericKey)

  if (!labelKey || !numericKey) {
    return null
  }

  return { labelKey, numericKey }
}

function ResultsChart({
  data,
  type,
}: {
  data: QueryRow[]
  type: ChartType
}) {
  const keys = getChartKeys(data)

  if (!keys || type === "table") {
    return (
      <div className="flex min-h-64 items-center justify-center rounded-lg border bg-muted/30 p-6 text-center text-sm text-muted-foreground">
        La respuesta no tiene columnas compatibles para una grafica.
      </div>
    )
  }

  const commonProps = {
    data,
    margin: { top: 10, right: 16, left: 0, bottom: 8 },
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        {type === "line" ? (
          <LineChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey={keys.labelKey} />
            <YAxis />
            <Tooltip />
            <Line
              dataKey={keys.numericKey}
              stroke="var(--chart-1)"
              strokeWidth={2}
              type="monotone"
            />
          </LineChart>
        ) : type === "area" ? (
          <AreaChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey={keys.labelKey} />
            <YAxis />
            <Tooltip />
            <Area
              dataKey={keys.numericKey}
              fill="var(--chart-1)"
              fillOpacity={0.22}
              stroke="var(--chart-1)"
              type="monotone"
            />
          </AreaChart>
        ) : (
          <BarChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey={keys.labelKey} />
            <YAxis />
            <Tooltip />
            <Bar dataKey={keys.numericKey} fill="var(--chart-1)" radius={6} />
          </BarChart>
        )}
      </ResponsiveContainer>
    </div>
  )
}

function ResultsTable({ data }: { data: QueryRow[] }) {
  const columns = getColumns(data)

  if (data.length === 0) {
    return (
      <div className="flex min-h-40 items-center justify-center rounded-lg border bg-muted/30 p-6 text-center text-sm text-muted-foreground">
        Aun no hay filas para mostrar.
      </div>
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          {columns.map((column) => (
            <TableHead key={column}>{column}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.map((row, rowIndex) => (
          <TableRow key={rowIndex}>
            {columns.map((column) => (
              <TableCell key={column}>{formatCellValue(row[column])}</TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export function Dashboard() {
  const [question, setQuestion] = useState(sampleQuestion)
  const [result, setResult] = useState<ConsultaResponse | null>(null)
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [connectionError, setConnectionError] = useState("")
  const [queryError, setQueryError] = useState("")
  const [isChecking, setIsChecking] = useState(true)
  const [isLoading, setIsLoading] = useState(false)

  const rowCount = result?.data.length ?? 0
  const chartReady = useMemo(
    () => Boolean(result && getChartKeys(result.data) && result.type !== "table"),
    [result]
  )

  async function refreshConnection() {
    setIsChecking(true)
    setConnectionError("")
    try {
      const response = await verificarConexion()
      setHealth(response)
    } catch (error) {
      setHealth(null)
      setConnectionError(error instanceof Error ? error.message : "Conexion fallida.")
    } finally {
      setIsChecking(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedQuestion = question.trim()

    if (!trimmedQuestion) {
      setQueryError("Escribe una pregunta antes de consultar.")
      return
    }

    setIsLoading(true)
    setQueryError("")

    try {
      const response = await consultarUsuario(trimmedQuestion)
      setResult(response)
    } catch (error) {
      setQueryError(error instanceof Error ? error.message : "Consulta fallida.")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void refreshConnection()
  }, [])

  return (
    <div className="flex flex-col gap-6">
      <section className="grid gap-4 lg:grid-cols-[1.25fr_0.75fr]">
        <Card>
          <CardHeader>
            <CardTitle>Consulta al agente SQL</CardTitle>
            <CardDescription>
              Escribe una pregunta sobre la base Chinook y el agente generara una consulta de solo lectura.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
              <FieldGroup>
                <Field data-invalid={Boolean(queryError)}>
                  <FieldLabel htmlFor="question">Pregunta</FieldLabel>
                  <Textarea
                    aria-invalid={Boolean(queryError)}
                    id="question"
                    onChange={(event) => setQuestion(event.target.value)}
                    placeholder={sampleQuestion}
                    rows={4}
                    value={question}
                  />
                  <FieldDescription>
                    El backend responde desde POST /consulta_usuario con respuesta, data y type.
                  </FieldDescription>
                </Field>
              </FieldGroup>
              {queryError ? (
                <Alert variant="destructive">
                  <AlertCircle />
                  <AlertTitle>Error en la consulta</AlertTitle>
                  <AlertDescription>{queryError}</AlertDescription>
                </Alert>
              ) : null}
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Button disabled={isLoading} type="submit">
                  {isLoading ? <Loader2 data-icon="inline-start" /> : <Send data-icon="inline-start" />}
                  Consultar
                </Button>
                <Button
                  disabled={isLoading}
                  onClick={() => setQuestion(sampleQuestion)}
                  type="button"
                  variant="outline"
                >
                  Usar ejemplo
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Conexion Chinook</CardTitle>
            <CardDescription>PostgreSQL local en Docker</CardDescription>
            <CardAction>
              {isChecking ? (
                <Badge variant="outline">Verificando</Badge>
              ) : health ? (
                <Badge variant="secondary">
                  <CheckCircle2 data-icon="inline-start" />
                  Activa
                </Badge>
              ) : (
                <Badge variant="destructive">Sin conexion</Badge>
              )}
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid gap-3 text-sm">
              <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <Database />
                  Base
                </span>
                <span className="font-medium">{health?.database ?? "chinook_db"}</span>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <Activity />
                  Puerto
                </span>
                <span className="font-medium">{health?.port ?? 5442}</span>
              </div>
            </div>
            {connectionError ? (
              <Alert variant="destructive">
                <AlertCircle />
                <AlertTitle>No se pudo verificar</AlertTitle>
                <AlertDescription>{connectionError}</AlertDescription>
              </Alert>
            ) : null}
            <Button onClick={refreshConnection} type="button" variant="outline">
              {isChecking ? <Loader2 data-icon="inline-start" /> : <Activity data-icon="inline-start" />}
              Verificar conexion
            </Button>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 xl:grid-cols-[0.95fr_1.05fr]">
        <Card>
          <CardHeader>
            <CardTitle>Respuesta</CardTitle>
            <CardDescription>Resumen generado por el agente</CardDescription>
            <CardAction>
              <Badge variant="outline">{result?.type ?? "table"}</Badge>
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {isLoading ? (
              <div className="flex flex-col gap-3">
                <Skeleton className="h-4 w-11/12" />
                <Skeleton className="h-4 w-9/12" />
                <Skeleton className="h-4 w-10/12" />
              </div>
            ) : result ? (
              <p className="text-sm leading-6 text-foreground">{result.respuesta}</p>
            ) : (
              <div className="flex min-h-32 items-center justify-center rounded-lg border bg-muted/30 p-6 text-center text-sm text-muted-foreground">
                La respuesta aparecera aqui despues de enviar una pregunta.
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Grafica</CardTitle>
            <CardDescription>
              {chartReady ? "Visualizacion sugerida por el backend" : "Disponible cuando la consulta lo permita"}
            </CardDescription>
            <CardAction>
              <Badge variant="secondary">
                <BarChart3 data-icon="inline-start" />
                {rowCount} filas
              </Badge>
            </CardAction>
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-72 w-full" /> : <ResultsChart data={result?.data ?? []} type={result?.type ?? "table"} />}
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Resultados</CardTitle>
          <CardDescription>Tabla dinamica construida con las filas devueltas</CardDescription>
          <CardAction>
            <Badge variant="outline">
              <Table2 data-icon="inline-start" />
              Data
            </Badge>
          </CardAction>
        </CardHeader>
        <CardContent>
          {isLoading ? <Skeleton className="h-56 w-full" /> : <ResultsTable data={result?.data ?? []} />}
        </CardContent>
      </Card>
    </div>
  )
}
