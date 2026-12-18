import { useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Text } from "@/components/ui/Text";
import { formatLocalTime, formatRelative, type FormatLang } from "@/lib/format";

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
  testID,
}: FreshnessCaptionProps): ReactElement {
  const { t, i18n: activeI18n } = useTranslation();
  const lang: FormatLang = activeI18n.language === "hi" ? "hi" : "en";
  const [renderNowMs] = useState(() => Date.now());

  if (isStale) {
    return (
      <Text variant="caption" tone="muted" testID={testID} accessibilityLiveRegion="polite">
        {t("msg.staleRetrying")}
      </Text>
    );
  }
  const timeText = formatLocalTime(updatedAt);
  const relText = updatedAt ? formatRelative(updatedAt, renderNowMs, lang) : undefined;
  const baseLabel = t("label.updatedAt", { time: timeText });
  const label = isCached
    ? `${baseLabel} · ${relText ?? ""}`.trim()
    : relText
      ? `${baseLabel} · ${relText}`
      : baseLabel;

  return (
    <Text variant="caption" tone="muted" testID={testID}>
      {label}
    </Text>
  );
}
