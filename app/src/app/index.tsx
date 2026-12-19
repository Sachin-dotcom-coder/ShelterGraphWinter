import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../auth/AuthProvider";
import { useMembership } from "../auth/MembershipProvider";
import { roleHome, type Role } from "../auth/roleRouting";
import { DataGrid } from "../components/domain/DataGrid";
import {
  ButtonPrimary,
  ButtonSecondary,
  ButtonText,
  ScreenRedGuardProvider,
} from "../components/ui/Button";
import { ChipStrip } from "../components/ui/ChipStrip";
import { TopAppBar } from "../components/ui/NavigationChrome";
import { NoticeBanner } from "../components/ui/NoticeBanner";
import { PaperBackground } from "../components/ui/PaperBackground";
import { Text } from "../components/ui/Text";
import { environment } from "../config/environment";
import { useDevScenarioStore } from "../state/stores";
import { TEST_IDS } from "../testing/ids";
import { color, getElevationStyle, radius, space } from "../theme/tokens";

const ROLE_KEY_MAP: Record<Role, string> = {
  COMMUNITY: "role.community",
  COORDINATOR: "role.coordinator",
  RESPONDER: "role.responder",
};

export default function WelcomeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const auth = useAuth();
  const { membership, unavailable } = useMembership();
  const scenario = useDevScenarioStore();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [devOpen, setDevOpen] = useState(false);

  const realHome = roleHome(membership?.role);
  const showDevSection = environment.enableDevPanel || scenario.useMocks;
  const activeRoleValue = membership?.role ?? scenario.activeRole;

  async function signIn() {
    setError("");
    setBusy(true);
    try {
      await auth.login();
    } catch {
      setError(t("msg.signInFailed"));
    } finally {
      setBusy(false);
    }
  }

  const openRoleWorkspace = (role: Role) => {
    // A live build (EXPO_PUBLIC_USE_MOCKS=false) must never fall back to demo data.
    if (!environment.useMocks) return;
    scenario.setUseMocks(true);
    scenario.setActiveRole(role);
    const target = roleHome(role);
    if (target) router.push(target);
  };

  const cognitoBlock = (
    <View style={styles.section}>
      <Text variant="label" tone="muted">
        {t("label.signInSection")}
      </Text>
      {!auth.configured ? <NoticeBanner variant="info" message={t("hint.connectCognito")} /> : null}
      {auth.status === "signed-in" ? (
        <View style={styles.btnStack}>
          {realHome ? (
            <ButtonSecondary label={t("btn.openWorkspace")} onPress={() => router.push(realHome)} />
          ) : null}
          <ButtonSecondary
            label={t("btn.signOut")}
            onPress={() => {
              void auth.logout().catch(() => setError(t("msg.signOutFailed")));
            }}
          />
        </View>
      ) : (
        <ButtonSecondary
          label={t("btn.signInCognito")}
          disabled={!auth.configured || busy || auth.status === "loading"}
          loading={busy}
          onPress={() => void signIn()}
        />
      )}
      {error ? <NoticeBanner variant="error" message={error} /> : null}
      {auth.status === "signed-in" && unavailable ? (
        <NoticeBanner variant="error" message={t("msg.noWorkspaceAccess")} />
      ) : null}
    </View>
  );

  return (
    <ScreenRedGuardProvider>
      <PaperBackground>
        <ScrollView style={styles.root} contentContainerStyle={styles.content}>
          <TopAppBar title={t("title.app")} />
          <View style={styles.bannerPad}>
            <NoticeBanner
              testID={TEST_IDS.disclaimerBanner}
              variant="disclaimer"
              message={t("msg.disclaimerSlim")}
            />
          </View>

          <View style={styles.heroCard}>
            <Text variant="displayMd">{t("title.chooseRole")}</Text>
          </View>

          <View style={styles.gridWrap}>
            <DataGrid
              items={[
                {
                  label: t("label.mode"),
                  value: scenario.useMocks ? t("label.demoData") : t("label.liveApi"),
                },
                {
                  label: t("label.activeRole"),
                  value: t(ROLE_KEY_MAP[activeRoleValue]),
                },
              ]}
            />
          </View>

          {showDevSection ? (
            <View style={styles.section}>
              <Text variant="labelMd" tone="muted">
                {t("label.demoConsole")}
              </Text>
              <ChipStrip<Role>
                value={scenario.activeRole}
                onChange={(r) => scenario.setActiveRole(r)}
                options={[
                  { value: "COMMUNITY", label: t("role.community") },
                  { value: "COORDINATOR", label: t("role.coordinator") },
                  { value: "RESPONDER", label: t("role.responder") },
                ]}
              />
              <ButtonPrimary
                label={t("btn.openRole", { role: t(ROLE_KEY_MAP[scenario.activeRole]) })}
                icon="home-2"
                onPress={() => openRoleWorkspace(scenario.activeRole)}
              />
            </View>
          ) : null}

          {auth.configured ? cognitoBlock : null}

          {showDevSection ? (
            <View style={[styles.devCard, getElevationStyle("card")]}>
              <ButtonText
                label={t("label.developerOptions")}
                icon={devOpen ? "alt-arrow-up" : "alt-arrow-down"}
                onPress={() => setDevOpen((v) => !v)}
              />
              {devOpen ? (
                <View style={styles.devBody}>
                  {!auth.configured ? cognitoBlock : null}
                  <ButtonSecondary
                    label={t("btn.devPanel")}
                    icon="test-tube"
                    onPress={() => router.push("/dev/panel")}
                  />
                </View>
              ) : null}
            </View>
          ) : null}
        </ScrollView>
      </PaperBackground>
    </ScreenRedGuardProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "transparent",
  },
  content: {
    paddingBottom: space.xxl,
    gap: space.md,
  },
  bannerPad: {
    paddingHorizontal: space.gutter,
  },
  heroCard: {
    paddingHorizontal: space.gutter,
    paddingTop: space.xs,
  },
  gridWrap: {
    paddingHorizontal: space.gutter,
  },
  section: {
    paddingHorizontal: space.gutter,
    gap: space.sm,
  },
  btnStack: {
    gap: space.sm,
  },
  devCard: {
    marginHorizontal: space.gutter,
    backgroundColor: color.surfaceAlt,
    borderRadius: radius.lg,
    padding: space.sm,
  },
  devBody: {
    gap: space.md,
    paddingTop: space.xs,
  },
});
