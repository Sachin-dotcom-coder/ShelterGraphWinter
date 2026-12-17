import { usePreventScreenCapture } from "expo-screen-capture";

export function useScreenCaptureGuard(): void {
  usePreventScreenCapture();
}
