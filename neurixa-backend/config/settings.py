from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    """
    Application Settings
    Loads variables from the environment or .env file.
    """
    MONGODB_URI: str = "mongodb://localhost:27017"
    MONGODB_DB_NAME: str = "neurixa"
    JWT_SECRET: str = "supersecret_for_development"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OLLAMA_MODEL: str = "llama3.2"
    
    ALLOWED_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000"
    
    GOOGLE_CLIENT_ID: str = ""
    
    # Optional LLM API keys for cloud generation
    GROQ_API_KEY: str = ""
    GEMINI_API_KEY: str = ""
    OPENAI_API_KEY: str = ""
    OPENROUTER_API_KEY: str = ""
    ONLINE_LLM_PROVIDER: str = "auto"
    
    ENVIRONMENT: str = "development"

    @property
    def get_allowed_origins(self) -> list:
        return self.ALLOWED_ORIGINS.split(",")

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
