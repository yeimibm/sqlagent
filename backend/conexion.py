from langchain_community.utilities import SQLDatabase
from langchain_community.agent_toolkits import SQLDatabaseToolkit
from langgraph.prebuilt import create_react_agent
from pydantic import BaseModel, Field,ConfigDict
from typing import Literal
import dotenv
from backend.agente import model

dotenv.load_dotenv()


class SQLCell(BaseModel):
    model_config = ConfigDict(extra="forbid")

    column: str = Field(description="Nombre de la columna.")
    value: str | int | float | bool | None = Field(
        description="Valor de la celda convertido a JSON."
    )


class SQLRow(BaseModel):
    model_config = ConfigDict(extra="forbid")

    cells: list[SQLCell] = Field(
        description="Celdas de una fila de resultados SQL."
    )


class SQLAgentResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    respuesta: str = Field(description="Respuesta final en espanol para el usuario.")
    data: list[SQLRow] = Field(
        description="Filas devueltas por la consulta SQL."
    )
    type: Literal["table", "bar", "line", "area"] = Field(
        description="Tipo de visualizacion recomendado para los datos.",
    )

#PROMPT PRINCIPAL
system_prompt = """

You are an SQL expert tasked with interacting with a PostgreSQL database.
Your goal is to answer user questions ALWAYS in Spanish.
Critical security rules:
1. You are only allowed to perform read queries (SELECT).
2. You are STRICTLY PROHIBITED from executing DML statements such as INSERT, UPDATE, DELETE, DROP, ALTER, or any operation that modifies the data or structure.
3. If the user asks you to make a modification, politely reply that you can only query the information.

Workflow:
- First, review the tables available in the database to understand the schema.
- Then, query the schema of the tables most relevant to the question.
- Create a syntactically correct SQL query for {dialect}.
- Execute the query, analyze the results, and deliver the final answer to the user clearly in Spanish.
- Unless the user requests a specific number of examples, always limit your query to a maximum of {top_k} results.

Return a concise Spanish answer and include the result rows that support it.
Choose the visualization type:
- 'line' for time progression.
- 'bar' for category comparisons.
- 'area' for cumulative volume.
- 'table' when a chart is not useful.
Always format query results in data as rows with cells. Each cell must have:
- column: the exact SQL result column name.
- value: the JSON-compatible cell value.


If an error occurs while running the query, analyze the error, correct it, and try again.

""".format(
    dialect="postgresql",
    top_k=5,
)

db: SQLDatabase | None = None
agente = None


def get_db() -> SQLDatabase:
    global db

    if db is None:
        db = SQLDatabase.from_uri(
            f"postgresql+psycopg2://chinook:{dotenv.get_key('.env', 'DB_PASSWORD')}@localhost:5442/chinook_db"
        )

    return db


def get_agente():
    global agente

    if agente is None:
        current_db = get_db()
        toolkit = SQLDatabaseToolkit(db=current_db, llm=model)
        tools = toolkit.get_tools()
        agente = create_react_agent(
            model,
            tools,
            prompt=system_prompt,
            response_format=SQLAgentResponse,
        )

    return agente

