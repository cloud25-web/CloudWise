import os
import psycopg
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")


def get_db_connection():

    if not DATABASE_URL:
        raise RuntimeError("DATABASE_URL is not configured")

    try:
        connection = psycopg.connect(DATABASE_URL)
        return connection

    except psycopg.Error:
        raise RuntimeError("Could not connect to the database")


def create_tables():

    connection = get_db_connection()

    try:
        with connection.cursor() as cursor:

            cursor.execute("""
                CREATE TABLE IF NOT EXISTS users (
                    id SERIAL PRIMARY KEY,
                    name VARCHAR(100) NOT NULL,
                    email VARCHAR(255) NOT NULL UNIQUE,
                    hashed_password TEXT NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                );
            """)

            cursor.execute("""
                CREATE TABLE IF NOT EXISTS scenarios (
                    id SERIAL PRIMARY KEY,
                    application_name VARCHAR(100) NOT NULL,
                    users INTEGER NOT NULL,
                    storage_gb FLOAT NOT NULL,
                    data_out_gb FLOAT NOT NULL,
                    os_control_required BOOLEAN NOT NULL,
                    data_on_campus BOOLEAN NOT NULL,
                    traffic_curve JSONB,
                    traffic_template VARCHAR(50),
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                );
            """)

            # Safe, idempotent migration: preserve all existing scenarios.
            # Legacy pre-auth rows remain with user_id = NULL so no user can claim them.
            cursor.execute("""
                ALTER TABLE scenarios
                ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;
            """)

            cursor.execute("""
                CREATE INDEX IF NOT EXISTS idx_scenarios_user_id
                ON scenarios(user_id);
            """)

        connection.commit()

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()
