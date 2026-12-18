const fs = require("fs");
const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

// Windows OneDrive cloud-placeholder reparse points make Dirent.isSymbolicLink() return true
// even though lstat/readlink treat them as regular files (causing Metro EINVAL on readlink).
if (process.platform === "win32") {
  const PATCHED = Symbol.for("winterlink.win32OneDriveSymlinkGuard");
  if (!fs.Dirent.prototype[PATCHED]) {
    const origIsSymbolicLink = fs.Dirent.prototype.isSymbolicLink;
    fs.Dirent.prototype.isSymbolicLink = function isSymbolicLinkGuarded() {
      if (!origIsSymbolicLink.call(this)) return false;
      const parent = this.parentPath ?? this.path;
      if (!parent || !this.name) return true;
      try {
        return fs.lstatSync(path.join(parent, this.name)).isSymbolicLink();
      } catch {
        return false;
      }
    };
    fs.Dirent.prototype[PATCHED] = true;
  }
}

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
