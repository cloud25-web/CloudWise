
from pydantic import BaseModel, Field, field_validator, model_validator
from typing import Literal
from utils.traffic import TRAFFIC_TEMPLATES

class Workload(BaseModel):
    
    def get_traffic_curve(self):
        if self.traffic_curve is not None:
           return self.traffic_curve

        return TRAFFIC_TEMPLATES[self.traffic_template]

    application_name: str

    users: int = Field(gt=0)

    storage_gb: float = Field(ge=0)

    data_out_gb: float = Field(ge=0)

    os_control_required: bool

    data_on_campus: bool

    traffic_curve: list[float] | None = None

    traffic_template: Literal["college_erp", "food_delivery"] | None = None

    @field_validator("traffic_curve")
    @classmethod
    def validate_traffic(cls, values):
        if values is not None:
            if len(values) != 24:
                raise ValueError("Traffic curve must contain exactly 24 values")

            if any(value < 0 for value in values):
                raise ValueError("Traffic values cannot be negative")

        return values

    @model_validator(mode="after")
    def check_traffic_input(self):
        if self.traffic_curve is None and self.traffic_template is None:
            raise ValueError("Provide a traffic curve or a traffic template")

        if self.traffic_curve is not None and self.traffic_template is not None:
            raise ValueError("Provide either a curve or a template, not both")

        return self
