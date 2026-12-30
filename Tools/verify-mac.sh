#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
xcodebuild -version
xcodebuild -list -project AcornMath.xcodeproj
swift test --package-path .
xcodebuild -project AcornMath.xcodeproj -scheme AcornMath \
  -configuration Debug -destination 'generic/platform=iOS Simulator' \
  -derivedDataPath "$PWD/.build/acorn-derived" CODE_SIGNING_ALLOWED=NO build
if [[ $# -gt 0 ]]; then
  xcodebuild -project AcornMath.xcodeproj -scheme AcornMath \
    -configuration Debug -destination "platform=iOS Simulator,id=$1" \
    -derivedDataPath "$PWD/.build/acorn-derived" test
fi
