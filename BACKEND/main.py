from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware

from schema.auth import TokenResponse, UserLogin, UserResponse, UserSignup
from schema.workload import Workload
from services.auth import (
    DuplicateEmailError,
    authenticate_user,
    create_access_token,
    create_user,
    get_current_user,
)
from services.cost_calculator import calculate_all_costs
from services.elasticity import (
    simulate_elasticity,
    simulate_paas_elasticity,
    summarize_sla_breaches,
)
from services.recommendation import (
    get_recommendation,
    recommend_deployment_model,
    recommend_service_model,
)
from services.scenario_comparison import compare_scenarios
from services.scenario_manager import (
    delete_scenario,
    get_all_scenarios,
    get_scenario_by_id,
    save_scenario,
    update_scenario,
)

app = FastAPI(title="CloudWise API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "https://cloudwise-iota.vercel.app",
        "https://cloudwise-6h2evq4ku-abcrandom.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.post("/api/auth/signup", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def signup(payload: UserSignup):

    try:
        user = create_user(payload.name, payload.email, payload.password)
        token = create_access_token(user["id"], user["email"])
    except DuplicateEmailError as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(error),
        )
    except RuntimeError as error:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(error),
        )

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user,
    }


@app.post("/api/auth/login", response_model=TokenResponse)
def login(payload: UserLogin):

    try:
        user = authenticate_user(payload.email, payload.password)
    except RuntimeError as error:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(error),
        )

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        token = create_access_token(user["id"], user["email"])
    except RuntimeError as error:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(error),
        )

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user,
    }


@app.get("/api/auth/me", response_model=UserResponse)
def read_current_user(current_user: dict = Depends(get_current_user)):
    return current_user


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

    small_vm = simulate_elasticity(traffic, 100)
    medium_vm = simulate_elasticity(traffic, 200)
    large_vm = simulate_elasticity(traffic, 400)
    paas = simulate_paas_elasticity(traffic)

    return {
        "small_vm": small_vm,
        "medium_vm": medium_vm,
        "large_vm": large_vm,
        "paas": paas,
        "sla_breaches": {
            "small_vm": summarize_sla_breaches(small_vm),
            "medium_vm": summarize_sla_breaches(medium_vm),
            "large_vm": summarize_sla_breaches(large_vm),
            "paas": summarize_sla_breaches(paas)
        }
    }


@app.post("/api/scenarios")
def create_scenario(
    workload: Workload,
    current_user: dict = Depends(get_current_user),
):

    try:
        saved = save_scenario(workload, current_user["id"])
    except RuntimeError as error:
        raise HTTPException(
            status_code=500,
            detail=str(error),
        )

    return {
        "message": "Scenario saved successfully",
        **saved
    }


@app.get("/api/scenarios")
def read_scenarios(current_user: dict = Depends(get_current_user)):

    scenarios = get_all_scenarios(current_user["id"])

    return {
        "scenarios": scenarios
    }


@app.get("/api/scenarios/{scenario_id}")
def read_scenario(
    scenario_id: int,
    current_user: dict = Depends(get_current_user),
):

    scenario = get_scenario_by_id(scenario_id, current_user["id"])

    if scenario is None:
        raise HTTPException(
            status_code=404,
            detail="Scenario not found"
        )

    return {"scenario": scenario}


@app.get("/api/scenarios/compare/{id1}/{id2}")
def compare_saved_scenarios(
    id1: int,
    id2: int,
    current_user: dict = Depends(get_current_user),
):

    comparison = compare_scenarios(id1, id2, current_user["id"])

    if comparison is None:
        raise HTTPException(
            status_code=404,
            detail="One or both scenarios not found"
        )

    return comparison


@app.put("/api/scenarios/{scenario_id}")
def edit_scenario(
    scenario_id: int,
    workload: Workload,
    current_user: dict = Depends(get_current_user),
):

    try:
        updated = update_scenario(scenario_id, workload, current_user["id"])
    except RuntimeError as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )

    if updated is None:
        raise HTTPException(
            status_code=404,
            detail="Scenario not found"
        )

    return {
        "message": "Scenario updated successfully",
        "id": updated[0],
        "scenario": updated
    }


@app.delete("/api/scenarios/{scenario_id}")
def remove_scenario(
    scenario_id: int,
    current_user: dict = Depends(get_current_user),
):

    try:
        deleted_id = delete_scenario(scenario_id, current_user["id"])
    except RuntimeError as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )

    if deleted_id is None:
        raise HTTPException(
            status_code=404,
            detail="Scenario not found"
        )

    return {
        "message": "Scenario deleted successfully",
        "id": deleted_id
    }
