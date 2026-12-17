import type { ReactElement } from "react";
import { formatLocalTime, formatRelative } from "@/lib/format";
import { Text } from "@/components/ui/Text";

export interface FreshnessCaptionProps {
  updatedAt?: string | number | Date | null;
  isStale?: boolean;
  isCached?: boolean;
  prefix?: string;
  testID?: string;
}

export function FreshnessCaption({
  updatedAt,
  isStale = false,
  isCached = false,
  prefix = "UPDATED",
  testID,
}: FreshnessCaptionProps): ReactElement {
  if (isStale) {
    return (
      <Text variant="caption" tone="muted" testID={testID} accessibilityLiveRegion="polite">
        STALE · RETRYING
      </Text>
    );
  }
  const timeText = formatLocalTime(updatedAt);
  const relText = updatedAt ? formatRelative(updatedAt) : undefined;
  const label = isCached
    ? `CACHED · UPDATED ${timeText}`
    : `${prefix} ${timeText}${relText ? ` · ${relText}` : ""}`;

  return (
    <Text variant="caption" tone="muted" testID={testID}>
      {label}
    </Text>
  );
}
