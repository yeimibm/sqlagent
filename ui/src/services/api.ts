import axios from "axios"

export type ChartType = "table" | "bar" | "line" | "area"

export type QueryRow = Record<string, string | number | boolean | null>

export interface ConsultaResponse {
  respuesta: string
  data: QueryRow[]
  type: ChartType
}

export interface HealthResponse {
  status: "ok"
  database: string
  port: number
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:8000",
  headers: {
    "Content-Type": "application/json",
  },
})

function getErrorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail
    if (typeof detail === "string") {
      return detail
    }
    return error.message
  }

  return "No se pudo completar la solicitud."
}

export async function consultarUsuario(pregunta: string) {
  try {
    const response = await api.post<ConsultaResponse>("/consulta_usuario", {
      pregunta,
    })
    return response.data
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}

export async function verificarConexion() {
  try {
    const response = await api.get<HealthResponse>("/health")
    return response.data
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}
