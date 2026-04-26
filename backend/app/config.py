from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Azure OpenAI
    azure_openai_endpoint: str = ""
    azure_openai_api_key: str = ""
    azure_openai_api_version: str = "2024-02-01"
    azure_openai_chat_deployment: str = "gpt-4o"
    azure_openai_embedding_deployment: str = "text-embedding-3-small"

    # Azure AI Search
    azure_search_endpoint: str = ""
    azure_search_api_key: str = ""
    azure_search_index_name: str = "rag-assistants"

    # Azure Blob Storage
    azure_storage_connection_string: str = ""
    azure_storage_container: str = "documents"

    # Database
    database_url: str = "sqlite:///./app.db"

    class Config:
        env_file = ".env"
        case_sensitive = False


settings = Settings()
