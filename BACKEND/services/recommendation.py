def recommend_service_model(workload):

    if workload.os_control_required:
        return {
            "model": "IaaS",
            "reason": "Your application requires OS-level control, so Infrastructure as a Service is recommended."
        }

    else:
        return {
            "model": "PaaS",
            "reason": "Your application does not require OS-level control, so Platform as a Service is recommended."
        }
    
def recommend_deployment_model(workload):

    if workload.data_on_campus:
        return {
            "model": "Private Cloud",
            "reason": "Your data must remain on campus, so a private cloud is recommended."
        }

    else:
        return {
            "model": "Public Cloud",
            "reason": "Your data does not need to remain on campus, so a public cloud is recommended."
        }

def get_recommendation(workload):

    service = recommend_service_model(workload)
    deployment = recommend_deployment_model(workload)

    return {
        "service_model": service,
        "deployment_model": deployment
    }