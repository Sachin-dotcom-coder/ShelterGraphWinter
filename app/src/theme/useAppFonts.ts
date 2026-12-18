import {
  InstrumentSans_400Regular,
  InstrumentSans_500Medium,
  InstrumentSans_700Bold,
  useFonts,
} from "@expo-google-fonts/instrument-sans";
import { JetBrainsMono_500Medium } from "@expo-google-fonts/jetbrains-mono";
import {
  NotoSansDevanagari_400Regular,
  NotoSansDevanagari_500Medium,
  NotoSansDevanagari_700Bold,
} from "@expo-google-fonts/noto-sans-devanagari";
import { useEffect, useState } from "react";
import { Platform } from "react-native";

export function useAppFonts(timeoutMs = 3000): { ready: boolean; fontsLoaded: boolean } {
  const [loaded, error] = useFonts({
    InstrumentSans_400Regular,
    InstrumentSans_500Medium,
    InstrumentSans_700Bold,
    JetBrainsMono_500Medium,
    NotoSansDevanagari_400Regular,
    NotoSansDevanagari_500Medium,
    NotoSansDevanagari_700Bold,
  });
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (Platform.OS === "web" || loaded || error) return;
    const timer = setTimeout(() => setTimedOut(true), timeoutMs);
    return () => clearTimeout(timer);
  }, [loaded, error, timeoutMs]);

  return {
    ready: Platform.OS === "web" || loaded || Boolean(error) || timedOut,
    fontsLoaded: loaded && !error,
  };
}
