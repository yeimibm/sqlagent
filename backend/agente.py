import os
from langchain.chat_models import init_chat_model
import dotenv

dotenv.load_dotenv()

api_key = dotenv.get_key(".env", "API_KEY_OPENAI")
if api_key:
    os.environ["OPENAI_API_KEY"] = api_key

model = init_chat_model("gpt-5.4")
