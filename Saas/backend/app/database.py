from supabase import create_client, Client
from app.config import settings
import os

supabase: Client = create_client(settings.SUPABASE_URL, settings.SUPABASE_KEY)
