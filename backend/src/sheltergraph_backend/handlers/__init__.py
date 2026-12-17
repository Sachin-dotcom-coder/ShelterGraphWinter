"""API Gateway Lambda handlers."""

from sheltergraph_backend.handlers.approve_plan import handler as approve_plan_handler
from sheltergraph_backend.handlers.close_shelter import handler as close_shelter_handler
from sheltergraph_backend.handlers.create_plan import handler as create_plan_handler
from sheltergraph_backend.handlers.create_request import handler as create_request_handler
from sheltergraph_backend.handlers.get_state import handler as get_state_handler
from sheltergraph_backend.handlers.health import handler as health_handler
from sheltergraph_backend.handlers.update_assignment import handler as update_assignment_handler

__all__ = [
    "approve_plan_handler",
    "close_shelter_handler",
    "create_plan_handler",
    "create_request_handler",
    "get_state_handler",
    "health_handler",
    "update_assignment_handler",
]
