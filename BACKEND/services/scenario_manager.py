from database import get_db_connection
from psycopg.types.json import Json


def save_scenario(workload):

    connection = get_db_connection()

    try:
        with connection.cursor() as cursor:

            cursor.execute("""
                INSERT INTO scenarios (
                    application_name,
                    users,
                    storage_gb,
                    data_out_gb,
                    os_control_required,
                    data_on_campus,
                    traffic_curve,
                    traffic_template
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                RETURNING id, created_at
            """, (
                workload.application_name,
                workload.users,
                workload.storage_gb,
                workload.data_out_gb,
                workload.os_control_required,
                workload.data_on_campus,
                Json(workload.traffic_curve)
                    if workload.traffic_curve is not None else None,
                workload.traffic_template
            ))

            saved = cursor.fetchone()
            connection.commit()

            return {
                "id": saved[0],
                "created_at": saved[1]
            }

    finally:
        connection.close()


def get_all_scenarios():

    connection = get_db_connection()

    try:
        with connection.cursor() as cursor:

            cursor.execute("""
                SELECT * FROM scenarios
                ORDER BY created_at DESC
            """)

            scenarios = cursor.fetchall()

            return scenarios

    finally:
        connection.close()

def get_scenario_by_id(scenario_id):

    connection = get_db_connection()

    try:
        with connection.cursor() as cursor:

            cursor.execute("""
                SELECT * FROM scenarios
                WHERE id = %s
            """, (scenario_id,))

            scenario = cursor.fetchone()

            return scenario

    finally:
        connection.close()