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

    with connection.cursor() as cursor:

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

    connection.commit()
    connection.close()