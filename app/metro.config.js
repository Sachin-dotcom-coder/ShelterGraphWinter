const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

const defaultResolveRequest = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  // On web, never load the real react-native-maps.
  if (platform === "web" && moduleName === "react-native-maps") {
    return {
      type: "sourceFile",
      filePath: path.resolve(__dirname, "src/shims/react-native-maps.web.js"),
    };
  }

  // Always resolve @/* path alias to src/* cleanly regardless of Metro cache / TS baseUrl.
  if (moduleName.startsWith("@/")) {
    const resolvedTarget = path.resolve(__dirname, "src", moduleName.slice(2));
    return (defaultResolveRequest ?? context.resolveRequest)(context, resolvedTarget, platform);
  }

  return (defaultResolveRequest ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = config;
