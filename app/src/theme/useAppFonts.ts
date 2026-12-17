import {
  InstrumentSans_400Regular,
  InstrumentSans_500Medium,
  InstrumentSans_700Bold,
  useFonts,
} from "@expo-google-fonts/instrument-sans";
import { JetBrainsMono_500Medium } from "@expo-google-fonts/jetbrains-mono";
import { useEffect, useState } from "react";

export function useAppFonts(timeoutMs = 3000): { ready: boolean; fontsLoaded: boolean } {
  const [loaded, error] = useFonts({
    InstrumentSans_400Regular,
    InstrumentSans_500Medium,
    InstrumentSans_700Bold,
    JetBrainsMono_500Medium,
  });
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (loaded || error) return;
    const timer = setTimeout(() => setTimedOut(true), timeoutMs);
    return () => clearTimeout(timer);
  }, [loaded, error, timeoutMs]);

  return {
    ready: loaded || Boolean(error) || timedOut,
    fontsLoaded: loaded && !error,
  };
}
