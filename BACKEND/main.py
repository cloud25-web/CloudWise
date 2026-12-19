from services.cost_calculator import calculate_all_costs
from fastapi import FastAPI, HTTPException
from schema.workload import Workload
from services.recommendation import recommend_service_model
from services.recommendation import (
    recommend_service_model,
    recommend_deployment_model,
    get_recommendation
)
from services.elasticity import simulate_elasticity
from services.scenario_manager import (
    save_scenario,
    get_all_scenarios,
    get_scenario_by_id
)

from services.scenario_comparison import compare_scenarios
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="CloudWise API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.post("/api/recommend/service")
def get_service_recommendation(workload: Workload):
    return recommend_service_model(workload)


@app.post("/api/workload")
def create_workload(workload: Workload):

    return {
        "message": "Workload received successfully",
        "workload": workload
    }


@app.get("/")
def home():
    return {"message": "Welcome to CloudWise"}

@app.get("/health")
def health():
    return {
        "status": "healthy",
        "project": "CloudWise",
        "problem": 2
    }

@app.post("/api/traffic")
def get_traffic(workload: Workload):
    return {
        "traffic_curve": workload.get_traffic_curve()
    }

@app.post("/api/recommend/deployment")
def get_deployment_recommendation(workload: Workload):
    return recommend_deployment_model(workload)

@app.post("/api/recommend")
def get_cloud_recommendation(workload: Workload):
    return get_recommendation(workload)

@app.post("/api/cost/compare")
def compare_costs(workload: Workload):
    return calculate_all_costs(workload)

@app.post("/api/elasticity")
def get_elasticity(workload: Workload):

    traffic = workload.get_traffic_curve()

    return {
        "small_vm": simulate_elasticity(traffic, 100),
        "medium_vm": simulate_elasticity(traffic, 200),
        "large_vm": simulate_elasticity(traffic, 400)
    }

@app.post("/api/scenarios")
def create_scenario(workload: Workload):

    saved = save_scenario(workload)

    return {
        "message": "Scenario saved successfully",
        **saved
    }


@app.get("/api/scenarios")
def read_scenarios():

    scenarios = get_all_scenarios()

    return {
        "scenarios": scenarios
    }


@app.get("/api/scenarios/{scenario_id}")
def read_scenario(scenario_id: int):

    scenario = get_scenario_by_id(scenario_id)

    if scenario is None:
        raise HTTPException(
            status_code=404,
            detail="Scenario not found"
        )

    return {"scenario": scenario}


@app.get("/api/scenarios/compare/{id1}/{id2}")
def compare_saved_scenarios(id1: int, id2: int):

    comparison = compare_scenarios(id1, id2)

    if comparison is None:
        raise HTTPException(
            status_code=404,
            detail="One or both scenarios not found"
        )

    return comparison
