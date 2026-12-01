# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Spentra Mobile - Expo SDK 58 / React Native 0.88 Metro dev server
#
#   docker build -t spentra-mobile ./mobile
#
# NOTE: this image runs the JavaScript bundler only. The SMS reader, alarm
# scheduler, FCM service and biometric prompt are native Kotlin modules in
# `mobile/android`, so they stay inactive when the bundle is loaded by Expo Go -
# use `spentra-release.apk` / `run_on_phone.ps1` (or `expo run:android`) when
# you need those features.
# ---------------------------------------------------------------------------
FROM node:22-bookworm-slim AS base

ENV CI=1 \
    EXPO_NO_TELEMETRY=1 \
    NPM_CONFIG_FUND=false \
    NPM_CONFIG_AUDIT=false

WORKDIR /app

# Dependency layer: only re-runs when the lockfile changes.
COPY package.json package-lock.json ./
RUN npm ci

# Application sources (node_modules / build output excluded via .dockerignore).
COPY . .

EXPOSE 8081 19000 19001 19002

# `--lan` makes the manifest advertise REACT_NATIVE_PACKAGER_HOSTNAME so a phone
# on the same network can download the bundle.
CMD ["npx", "expo", "start", "--lan", "--port", "8081"]

# ---------------------------------------------------------------------------
# bundle - validates the whole module graph compiles (same as `npm run
# bundle:android`). Useful as a CI gate:  docker build --target bundle .
# ---------------------------------------------------------------------------
FROM base AS bundle

RUN npx expo export --platform android --output-dir /app/dist

CMD ["ls", "-la", "/app/dist"]
