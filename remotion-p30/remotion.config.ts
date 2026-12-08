import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
// 3D: Three.js needs SwiftShader-on-ANGLE for WebGL in headless Chromium.
// Root cause found 2026-12-04 in @remotion/renderer 4.0.481 open-browser.js:
// gl:'angle' maps to ONLY '--use-gl=angle' (Chrome then picks a default ANGLE
// backend that cannot create a context here), while gl:'swangle' maps to
// '--use-gl=angle --use-angle=swiftshader' — the exact flags verified to render
// the three.js cube in chrome-headless-shell on this VM. 'swangle' is also the
// Lambda/Cloud Run default, so the GitHub Actions path gets the same flags.
Config.setChromiumOpenGlRenderer("swangle");
// P24 stills carry a PMREM env + 2048 shadow maps + ContactShadows — the
// still page-ready can exceed the 30 s default (realism-sample lesson 5).
Config.setDelayRenderTimeoutInMilliseconds(120000);
