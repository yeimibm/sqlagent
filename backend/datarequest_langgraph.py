from typing import Annotated
from typing_extensions import TypedDict
from langgraph.graph.message import add_messages

class estado(TypedDict): 
    messages : Annotated[list,add_messages]
    
    data_results: list
    
    query_generada:  str
