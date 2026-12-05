// Feature flags: one env var per feature, all OFF by default. Public on GET /features so the web app and the extension follow the server.
import { FEATURE_NAMES, type FeatureName, type Features } from "../../shared/types.ts";

export const flagVar = (f: FeatureName) => `FEATURE_${f.replace(/[A-Z]/g, (c) => `_${c}`).toUpperCase()}`;
export const featureOn = (f: FeatureName, env: NodeJS.ProcessEnv = process.env): boolean => /^(1|true|on)$/i.test(env[flagVar(f)] ?? "");
export const features = (env: NodeJS.ProcessEnv = process.env): Features =>
  Object.fromEntries(FEATURE_NAMES.map((f) => [f, featureOn(f, env)])) as Features;
