from services.scenario_manager import get_scenario_by_id
from schema.workload import Workload
from services.cost_calculator import calculate_all_costs


def compare_scenarios(id1, id2, user_id):

    scenario1 = get_scenario_by_id(id1, user_id)
    scenario2 = get_scenario_by_id(id2, user_id)

    if scenario1 is None or scenario2 is None:
        return None

    def convert_to_workload(scenario):

        return Workload(
            application_name=scenario[1],
            users=scenario[2],
            storage_gb=scenario[3],
            data_out_gb=scenario[4],
            os_control_required=scenario[5],
            data_on_campus=scenario[6],
            traffic_curve=scenario[7],
            traffic_template=scenario[8]
        )

    workload1 = convert_to_workload(scenario1)
    workload2 = convert_to_workload(scenario2)

    return {
        "scenario_1": {
            "id": id1,
            "application_name": workload1.application_name,
            "costs": calculate_all_costs(workload1)
        },
        "scenario_2": {
            "id": id2,
            "application_name": workload2.application_name,
            "costs": calculate_all_costs(workload2)
        }
    }
