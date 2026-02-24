import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

class Settings:
    """Application settings and configuration"""
    
    # Groq API Configuration
    GROQ_API_KEY: str = os.getenv("GROQ_API_KEY", "")
    MODEL_NAME: str = os.getenv("MODEL_NAME", "llama3-70b-8192")
    
    # LLM Parameters
    TEMPERATURE: float = 0.7
    MAX_TOKENS: int = 2048
    
    # CORS Settings
    CORS_ORIGINS: list = [
        "http://localhost:3000",
        "http://localhost:5500",
        "http://127.0.0.1:5500",
        "http://localhost:8000",
    ]
    
    # Application Settings
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")
    
    def validate(self):
        """Validate critical settings"""
        if not self.GROQ_API_KEY:
            raise ValueError("GROQ_API_KEY is not set in environment variables")
        return True

settings = Settings()
