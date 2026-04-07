from supabase import create_client, Client
from openai import OpenAI

from lib.config import SUPABASE_URL, SUPABASE_SERVICE_KEY, OPENAI_API_KEY


def get_supabase() -> Client:
    return create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)


def get_openai() -> OpenAI:
    return OpenAI(api_key=OPENAI_API_KEY)
