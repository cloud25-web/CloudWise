from database import get_db_connection
from psycopg.types.json import Json

SCENARIO_COLUMNS = """
    id,
    application_name,
    users,
    storage_gb,
    data_out_gb,
    os_control_required,
    data_on_campus,
    traffic_curve,
    traffic_template,
    created_at
"""


def save_scenario(workload, user_id):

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
                    traffic_template,
                    user_id
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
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
                workload.traffic_template,
                user_id
            ))

            saved = cursor.fetchone()
            connection.commit()

            return {
                "id": saved[0],
                "created_at": saved[1]
            }

    except Exception:
        connection.rollback()
        raise RuntimeError("Could not save scenario to the database")

    finally:
        connection.close()


def get_all_scenarios(user_id):

    connection = get_db_connection()

    try:
        with connection.cursor() as cursor:

            cursor.execute(f"""
                SELECT {SCENARIO_COLUMNS}
                FROM scenarios
                WHERE user_id = %s
                ORDER BY created_at DESC
            """, (user_id,))

            scenarios = cursor.fetchall()

            return scenarios

    finally:
        connection.close()


def get_scenario_by_id(scenario_id, user_id):

    connection = get_db_connection()

    try:
        with connection.cursor() as cursor:

            cursor.execute(f"""
                SELECT {SCENARIO_COLUMNS}
                FROM scenarios
                WHERE id = %s AND user_id = %s
            """, (scenario_id, user_id))

            scenario = cursor.fetchone()

            return scenario

    finally:
        connection.close()


def update_scenario(scenario_id, workload, user_id):

    connection = get_db_connection()

    try:
        with connection.cursor() as cursor:

            cursor.execute(f"""
                UPDATE scenarios
                SET application_name = %s,
                    users = %s,
                    storage_gb = %s,
                    data_out_gb = %s,
                    os_control_required = %s,
                    data_on_campus = %s,
                    traffic_curve = %s,
                    traffic_template = %s
                WHERE id = %s AND user_id = %s
                RETURNING {SCENARIO_COLUMNS}
            """, (
                workload.application_name,
                workload.users,
                workload.storage_gb,
                workload.data_out_gb,
                workload.os_control_required,
                workload.data_on_campus,
                Json(workload.traffic_curve)
                    if workload.traffic_curve is not None else None,
                workload.traffic_template,
                scenario_id,
                user_id
            ))

            updated = cursor.fetchone()
            connection.commit()

            return updated

    except Exception:
        connection.rollback()
        raise RuntimeError("Could not update scenario in the database")

    finally:
        connection.close()


def delete_scenario(scenario_id, user_id):

    connection = get_db_connection()

    try:
        with connection.cursor() as cursor:

            cursor.execute("""
                DELETE FROM scenarios
                WHERE id = %s AND user_id = %s
                RETURNING id
            """, (scenario_id, user_id))

            deleted = cursor.fetchone()
            connection.commit()

            return deleted[0] if deleted is not None else None

    except Exception:
        connection.rollback()
        raise RuntimeError("Could not delete scenario from the database")

    finally:
        connection.close()
