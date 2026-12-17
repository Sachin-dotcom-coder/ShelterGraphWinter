import { useQuery } from "@tanstack/react-query";
import { useWorkspaceApi } from "./workspace";

export function usePlanningJob(jobId: string | null, active: boolean) {
  const { membership, client, token } = useWorkspaceApi();
  return useQuery({
    queryKey: ["workspace", membership?.workspaceId, membership?.id, "planning-job", jobId],
    enabled: active && !!jobId && membership?.role === "COORDINATOR",
    queryFn: async () => {
      if (!jobId) throw new Error("Planning job ID is required.");
      return client.getPlanningJob(jobId, await token());
    },
    refetchInterval: (query) =>
      active && !["SUCCEEDED", "STALE", "FAILED"].includes(query.state.data?.status ?? "")
        ? 3000
        : false,
  });
}
