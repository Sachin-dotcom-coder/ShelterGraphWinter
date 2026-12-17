const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ["dist/**", ".expo/**", "web-build/**", "src/api/types.ts", "assets/icons/solar/**"],
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/theme/**", "src/features/map/mapStyles.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "Literal[value=/^#[0-9a-fA-F]{3,8}$/]",
          message: "Use design tokens from @/theme/tokens instead of raw hex color literals.",
        },
        {
          selector: "Property[key.name='borderRadius'][value.type='Literal'][value.value!=0]",
          message: "Use radius.none or radius.full tokens instead of raw borderRadius numbers.",
        },
        {
          selector:
            "Property[key.name=/^(shadowColor|shadowOffset|shadowOpacity|shadowRadius|elevation|textShadowColor|textShadowOffset|textShadowRadius)$/]",
          message: "Shadows and elevations are prohibited by design.md (flat hairline grid only).",
        },
        {
          selector: "Property[key.name=/^(fontWeight|fontFamily)$/]",
          message: "Use @/theme/typography variants instead of raw fontWeight/fontFamily literals.",
        },
        {
          selector: "JSXAttribute[name.name='android_ripple']",
          message: "android_ripple is banned by design.md; use pressed-state inversion.",
        },
        {
          selector: "Property[key.name='android_ripple']",
          message: "android_ripple is banned by design.md; use pressed-state inversion.",
        },
        {
          selector: "CallExpression[callee.object.name='console'][callee.property.name='log']",
          message:
            "console.log is forbidden in src/ to prevent leaking sensitive coordinates or payloads.",
        },
      ],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/**/*.native.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "react-native-maps",
              allowTypeImports: true,
              message:
                "react-native-maps is native-only. Import it only in *.native.tsx files (see tasks.md).",
            },
            {
              name: "expo-screen-capture",
              allowTypeImports: true,
              message:
                "expo-screen-capture is native-only. Import it only in *.native.ts(x) files.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/components/**/*.{ts,tsx}", "src/features/**/*.{ts,tsx}"],
    ignores: ["src/features/lab/**", "src/features/responder/useSimulatedVehicle.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "react-native",
              importNames: ["Animated", "LayoutAnimation"],
              message: "Animations are banned by design.md (duration-0 instant states only).",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/features/lab/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/coordinator/mutations*", "**/features/coordinator/mutations*"],
              message: "Resilience Lab must never import operational coordinator mutations (H1).",
            },
          ],
        },
      ],
    },
  },
]);
