import { useCallback, useRef, useState } from "react";
import { useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { mapErrorToAppError, type AppError } from "@/api/errorMap";
import { newOperationKey } from "@/api/idempotency";
import { useAuth } from "@/auth/AuthProvider";

export interface UseApiMutationOptions<TVariables, TData> {
  mutationFn: (
    variables: TVariables,
    context: { accessToken: string | null; idempotencyKey: string },
  ) => Promise<TData>;
  invalidateKeys?: readonly QueryKey[];
  conflictKeys?: readonly QueryKey[];
  fixedIdempotencyKey?: string;
  onSuccess?: (data: TData, variables: TVariables) => void | Promise<void>;
  onConflict?: (error: AppError) => void;
}

/**
 * Wraps TanStack useMutation (C4):
 * - Generates one Idempotency-Key per user intent and reuses it on retry.
 * - Never performs optimistic updates on reservations, approvals, or transitions.
 * - Maps errors to typed AppError and exposes 409 conflict markers.
 */
export function useApiMutation<TVariables, TData>(
  options: UseApiMutationOptions<TVariables, TData>,
) {
  const queryClient = useQueryClient();
  const { accessToken } = useAuth();
  const keyRef = useRef<{ signature: string; key: string } | null>(null);
  const [conflictError, setConflictError] = useState<AppError | null>(null);
  const [appError, setAppError] = useState<AppError | null>(null);

  const resolveKey = useCallback(
    (variables: TVariables): string => {
      if (options.fixedIdempotencyKey) return options.fixedIdempotencyKey;
      const sig = JSON.stringify(variables ?? null);
      if (keyRef.current && keyRef.current.signature === sig) {
        return keyRef.current.key;
      }
      const nextKey = newOperationKey();
      keyRef.current = { signature: sig, key: nextKey };
      return nextKey;
    },
    [options.fixedIdempotencyKey],
  );

  const mutation = useMutation<TData, AppError, TVariables>({
    mutationFn: async (variables: TVariables) => {
      const token = await accessToken().catch(() => null);
      const idempotencyKey = resolveKey(variables);
      try {
        return await options.mutationFn(variables, { accessToken: token, idempotencyKey });
      } catch (err) {
        throw mapErrorToAppError(err);
      }
    },
    onSuccess: async (data, variables) => {
      keyRef.current = null;
      setConflictError(null);
      setAppError(null);
      if (options.invalidateKeys) {
        await Promise.all(
          options.invalidateKeys.map((key) => queryClient.invalidateQueries({ queryKey: key })),
        );
      }
      await options.onSuccess?.(data, variables);
    },
    onError: async (error) => {
      setAppError(error);
      if (error.kind === "conflict") {
        setConflictError(error);
        const keys = options.conflictKeys ?? options.invalidateKeys ?? [];
        await Promise.all(keys.map((key) => queryClient.invalidateQueries({ queryKey: key })));
        options.onConflict?.(error);
      }
    },
  });

  const clearErrors = useCallback(() => {
    setConflictError(null);
    setAppError(null);
  }, []);

  const abandonIntent = useCallback(() => {
    keyRef.current = null;
    clearErrors();
  }, [clearErrors]);

  return {
    ...mutation,
    appError,
    conflictError,
    clearErrors,
    abandonIntent,
  };
}
