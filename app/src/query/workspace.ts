import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import { ApiClientError, createApiClient } from "../api/client";
import type { CommittedAssignment, CoordinatorState, UpdateAssignmentInput } from "../api/client";
import { prepareAssignmentUpdate } from "../api/assignments";
import { useAuth } from "../auth/AuthProvider";
import { useMembership } from "../auth/MembershipProvider";
import { keepNewestAssignments, keepNewestState } from "./reconciliation";

function useScreenActive() {
  const [active, setActive] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setActive(true);
      return () => setActive(false);
    }, []),
  );
  return active;
}

export function useWorkspaceApi() {
  const { membership } = useMembership();
  const { accessToken } = useAuth();
  const client = useMemo(
    () => createApiClient(undefined, undefined, { tokenProvider: accessToken }),
    [accessToken],
  );
  async function token() {
    const value = await accessToken();
    if (!value) throw new ApiClientError(401, "Sign in again.");
    return value;
  }
  return { membership, client, token };
}

export function useCoordinatorState() {
  const active = useScreenActive();
  const { membership, client, token } = useWorkspaceApi();
  return useQuery({
    queryKey: ["workspace", membership?.workspaceId, membership?.id, "coordinator"],
    queryFn: async () => client.getCoordinatorState(await token()),
    enabled: active && membership?.role === "COORDINATOR",
    refetchInterval: active ? 10000 : false,
    structuralSharing: (before, after) =>
      keepNewestState(before as CoordinatorState | undefined, after as CoordinatorState),
  });
}

export function useResponderAssignments() {
  const active = useScreenActive();
  const { membership, client, token } = useWorkspaceApi();
  const queryClient = useQueryClient();
  const key = ["workspace", membership?.workspaceId, membership?.id, "assignments"] as const;
  const pending = useRef<{ key: string; send: ReturnType<typeof prepareAssignmentUpdate> } | null>(
    null,
  );
  const query = useQuery({
    queryKey: key,
    queryFn: async () => client.getMyAssignments(await token()),
    enabled: active && membership?.role === "RESPONDER",
    refetchInterval: active ? 5000 : false,
    structuralSharing: (before, after) =>
      keepNewestAssignments(
        before as CommittedAssignment[] | undefined,
        after as CommittedAssignment[],
      ),
  });
  const mutation = useMutation({
    mutationFn: async ({
      assignment,
      status,
    }: {
      assignment: CommittedAssignment;
      status: UpdateAssignmentInput["status"];
    }) => {
      const intentKey = JSON.stringify([assignment.id, assignment.version, status]);
      if (pending.current?.key !== intentKey) {
        pending.current = { key: intentKey, send: prepareAssignmentUpdate(assignment, status) };
      }
      try {
        const response = await pending.current.send(await token(), client);
        pending.current = null;
        return response;
      } catch (error) {
        if (error instanceof ApiClientError && !error.retryable) pending.current = null;
        throw error;
      }
    },
    onSuccess: async () => {
      await queryClient.cancelQueries({ queryKey: key });
      await queryClient.invalidateQueries({ queryKey: key });
    },
    onError: async (error) => {
      if (error instanceof ApiClientError && error.status === 409) {
        await queryClient.cancelQueries({ queryKey: key });
        await queryClient.invalidateQueries({ queryKey: key });
      }
    },
  });
  return { query, mutation };
}
