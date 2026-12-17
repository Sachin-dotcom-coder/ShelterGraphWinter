import type { RequestLifecycleStatus } from "@/lib/stateMachines";

export const COMMUNITY_DISCLAIMER =
  "PROTOTYPE · SYNTHETIC DATA · IN A REAL EMERGENCY CALL LOCAL EMERGENCY SERVICES";

export const CONSENT_HEADLINE = "WHO CAN SEE THIS";

export const CONSENT_BODY_SELF =
  "Exact pickup coordinates are visible only to verified coordinators and your assigned responder, used only for this request, and expire automatically.";

export const CONSENT_BODY_REPORT =
  "Report mode sends an approximate grid-cell location only. No names, photos, or precise coordinates are stored.";

export const REPORT_APPROXIMATE_NOTICE = "APPROXIMATE LOCATION ONLY · PIN SNAPS TO COARSE CELL";

export const STATUS_EXPLANATION_COPY: Record<RequestLifecycleStatus, string> = {
  PENDING_VERIFICATION:
    "A coordinator will review your request. This is not yet a rescue or a reservation.",
  VERIFIED: "Your request is verified and waiting for a placement.",
  RESERVED:
    "A place is reserved for your group at an assigned shelter. A rescue team may be assigned.",
  PICKED_UP: "A responder has recorded pickup and is en route to your assigned shelter.",
  ADMITTED: "Shelter admission is confirmed. Stay safe inside.",
  CANCELLED: "This request has been cancelled and no beds are held.",
};
