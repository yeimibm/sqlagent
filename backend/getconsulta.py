from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from backend.conexion import get_agente, get_db


router = APIRouter()


class ConsultaRequest(BaseModel):
    pregunta: str = Field(..., min_length=1)


class ConsultaResponse(BaseModel):
    respuesta: str
    data: list[dict] = Field(default_factory=list)
    type: str = "table"


def _rows_to_dicts(data: list) -> list[dict]:
    rows = []

    for row in data:
        row_data = row.model_dump() if hasattr(row, "model_dump") else row
        cells = row_data.get("cells", []) if isinstance(row_data, dict) else []
        rows.append(
            {
                cell.get("column"): cell.get("value")
                for cell in cells
                if isinstance(cell, dict) and cell.get("column")
            }
        )

    return rows


def _normalizar_respuesta(paso_final: dict) -> ConsultaResponse:
    structured = paso_final.get("structured_response")
    if structured:
        payload = structured.model_dump() if hasattr(structured, "model_dump") else structured
        if isinstance(payload, dict):
            payload["data"] = _rows_to_dicts(payload.get("data", []))
            return ConsultaResponse(**payload)

    messages = paso_final.get("messages", [])
    respuesta = messages[-1].content if messages else "No se recibio respuesta del agente."
    return ConsultaResponse(respuesta=respuesta, data=[], type="table")


@router.get("/health")
async def health():
    try:
        db = get_db()
        db.run("SELECT 1")
        return {"status": "ok", "database": "chinook_db", "port": 5442}
    except Exception as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.post("/consulta_usuario", response_model=ConsultaResponse)
async def consulta_usuario(payload: ConsultaRequest):
    try:
        agente = get_agente()
        config = {"configurable": {"thread_id": "consulta_usuario"}}
        paso_final = await agente.ainvoke(
            {"messages": [{"role": "user", "content": payload.pregunta.strip()}]},
            config,
        )
        return _normalizar_respuesta(paso_final)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
