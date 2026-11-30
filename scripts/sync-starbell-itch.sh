#!/usr/bin/env bash
set -euo pipefail

target=morrowwishgames/starbell-echoes:html5
api='https://api.itch.io/wharf/latest?game_id=5480086&channel_name=html5'
live='https://morrowwish.vercel.app/starbell/release-version.json'

get_json() {
  curl --fail-with-body --silent --show-error --max-time 20 "$1"
}

pin=$(jq -er '.sha | select(test("^[0-9a-f]{40}$"))' scripts/starbell-production-pin.json)
if [[ $(get_json "$live" | jq -er .sha) != "$pin" ]]; then
  echo 'Latest main pin is not live yet. The matching successful deploy will trigger sync.'
  exit 0
fi

latest_version() {
  get_json "$api" | jq -er '.latest | select(type == "string")'
}

channel=$(curl --silent --show-error --max-time 20 "$api")
latest=$(jq -r '.latest // ""' <<< "$channel")
if [[ -z "$latest" ]] && ! jq -e '.errors == ["invalid channel"]' <<< "$channel" >/dev/null; then
  echo '::error::Unexpected response from itch.io channel verification.'
  exit 1
fi
if [[ -z "$latest" && "${STARBELL_ITCH_BOOTSTRAP:-false}" != true ]]; then
  echo '::error::Active Butler channel could not be verified. Run the one-time bootstrap if the channel does not exist.'
  exit 1
fi
if [[ -n "$latest" && ! "$latest" =~ ^[0-9a-f]{40}\.[0-9a-f]{64}$ ]]; then
  echo '::error::Unexpected Butler channel version. Check the existing build before updating.'
  exit 1
fi
if [[ "${latest%%.*}" == "$pin" ]]; then
  echo "Already synced: $pin"
  exit 0
fi

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
if ! command -v ffmpeg >/dev/null || ! command -v ffprobe >/dev/null; then
  sudo apt-get update -qq
  sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq ffmpeg >/dev/null
fi
node scripts/package-starbell-itch.mjs "$work" --butler
fingerprint=$(jq -er '.runtimeSha256 | select(test("^[0-9a-f]{64}$"))' "$work/itch-build.json")
if [[ "${latest#*.}" == "$fingerprint" ]]; then
  echo 'The playable game content is unchanged.'
  exit 0
fi

: "${BUTLER_API_KEY:?Configure the BUTLER_API_KEY repository secret}"
curl --fail --silent --show-error --location --retry 2 --max-time 90 \
  https://broth.itch.zone/butler/linux-amd64/15.24.0/archive/default --output "$work/butler.zip"
unzip -q "$work/butler.zip" -d "$work/cli"
chmod +x "$work/cli/butler"
"$work/cli/butler" version
if [[ $(get_json "$live" | jq -er .sha) != "$pin" ]]; then
  echo 'A newer release went live during packaging. Skipping the superseded build.'
  exit 0
fi
if [[ -n "$latest" && $(latest_version) != "$latest" ]]; then
  echo '::error::The target channel changed during packaging. Rerun against the latest state.'
  exit 1
fi
version="$pin.$fingerprint"
set +x
flags=(--userversion "$version")
# Butler 15.24 has no --hidden flag. A new channel must be marked browser-playable in itch.io project settings after the first push.
"$work/cli/butler" push "$work/starbell" "$target" "${flags[@]}"
for ((attempt=1; attempt<=20; attempt++)); do
  if [[ $(latest_version || true) == "$version" ]]; then
    echo "itch.io accepted Starbell source $pin (runtime $fingerprint)"
    exit 0
  fi
  sleep 10
done
echo '::error::Butler push returned, but itch.io did not confirm the processed version.'
exit 1
