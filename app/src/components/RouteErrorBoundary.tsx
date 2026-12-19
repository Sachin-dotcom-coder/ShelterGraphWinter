import { useEffect, useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import type { ErrorBoundaryProps } from "expo-router";
import { ButtonPrimary, ButtonText } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Card } from "@/components/ui/ListRow";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { Text } from "@/components/ui/Text";
import { logError, redactLogText } from "@/lib/logger";
import { space } from "@/theme/tokens";

export function RouteErrorBoundary({ error, retry }: ErrorBoundaryProps): ReactElement {
  const { t } = useTranslation();
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    logError("route", error);
  }, [error]);

  const detailText = redactLogText(`${error.name}: ${error.message}`);

  return (
    <PaperBackground>
      <View style={styles.wrap}>
        <Card style={styles.card}>
          <Icon name="warning-circle" size={32} colorToken="alert" />
          <Text variant="headlineMd" align="center">
            {t("msg.somethingWrong")}
          </Text>
          <ButtonPrimary label={t("btn.tryAgain")} onPress={() => void retry()} />
          <ButtonText
            label={t("btn.copyDetails")}
            onPress={() => setShowDetails((prev) => !prev)}
          />
          {showDetails ? (
            <Text variant="dataSm" tone="muted" selectable>
              {detailText}
            </Text>
          ) : null}
        </Card>
      </View>
    </PaperBackground>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    justifyContent: "center",
    padding: space.gutter,
  },
  card: {
    alignItems: "center",
    gap: space.md,
  },
});
