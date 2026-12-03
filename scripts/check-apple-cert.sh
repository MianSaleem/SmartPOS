#!/usr/bin/env bash
# Checks a Developer ID .p12 the same way the macOS release build does, so a bad
# certificate or password is caught before it is uploaded as a GitHub secret.
#
# Usage:
#   scripts/check-apple-cert.sh path/to/cert.p12 ["Developer ID Application: Name (TEAMID)"]
#
# The password is read from APPLE_CERTIFICATE_PASSWORD, or prompted for if unset.
# On success it can copy the base64 value for the APPLE_CERTIFICATE secret.
set -euo pipefail

if [ "$(uname)" != "Darwin" ]; then
  echo "This check uses the macOS 'security' tool and must run on a Mac." >&2
  exit 1
fi

P12="${1:-}"
EXPECTED_IDENTITY="${2:-${APPLE_SIGNING_IDENTITY:-}}"

if [ -z "$P12" ] || [ ! -f "$P12" ]; then
  echo "Usage: $0 path/to/cert.p12 [\"Developer ID Application: Name (TEAMID)\"]" >&2
  exit 1
fi

PASS="${APPLE_CERTIFICATE_PASSWORD:-}"
if [ -z "$PASS" ]; then
  read -r -s -p "Password used when exporting the .p12: " PASS
  echo
fi
if [ -z "$PASS" ]; then
  echo "✗ An empty password can't be stored as a GitHub secret. Export the .p12 again with a password." >&2
  exit 1
fi

KEYCHAIN="$(mktemp -d)/check-apple-cert.keychain-db"
cleanup() { security delete-keychain "$KEYCHAIN" >/dev/null 2>&1 || true; rm -rf "$(dirname "$KEYCHAIN")"; }
trap cleanup EXIT

# 1. The file must contain a private key, not just the certificate.
#    -noout keeps the key itself out of the output; -info lists the bags on stderr.
if command -v openssl >/dev/null 2>&1; then
  export PASS
  INFO="$(openssl pkcs12 -in "$P12" -passin env:PASS -info -noout 2>&1 || true)"
  # OpenSSL 3 needs -legacy to read files exported by Keychain Access (3DES/RC2).
  if ! echo "$INFO" | grep -qi "keybag"; then
    LEGACY="$(openssl pkcs12 -legacy -in "$P12" -passin env:PASS -info -noout 2>&1 || true)"
    if echo "$LEGACY" | grep -qi "keybag"; then INFO="$LEGACY"; fi
  fi
  if echo "$INFO" | grep -qiE "mac verify|invalid password"; then
    echo "✗ Wrong password: OpenSSL could not verify the .p12 with it." >&2
    exit 1
  fi
  if ! echo "$INFO" | grep -qi "keybag"; then
    echo "✗ No private key found in the .p12. Export it from Keychain Access > My Certificates," >&2
    echo "  with the private key under the certificate included, not from the Certificates tab." >&2
    echo "  OpenSSL said:" >&2
    echo "$INFO" | head -n 5 | sed 's/^/    /' >&2
    exit 1
  fi
  echo "✓ .p12 opens with this password and contains a private key"
fi

# 2. The same import Tauri runs during the build.
security create-keychain -p check "$KEYCHAIN"
security unlock-keychain -p check "$KEYCHAIN"
if ! IMPORT_OUT="$(security import "$P12" -k "$KEYCHAIN" -f pkcs12 -P "$PASS" -T /usr/bin/codesign 2>&1)"; then
  echo "✗ 'security import' rejected the .p12 (this is the error the build hits):" >&2
  echo "  $IMPORT_OUT" >&2
  echo "  Check the password. If the file was made with OpenSSL 3, re-export it with -legacy" >&2
  echo "  or export it from Keychain Access instead." >&2
  exit 1
fi
echo "✓ macOS 'security import' accepts the .p12"

# 3. It must hold a valid code signing identity.
IDENTITIES="$(security find-identity -v -p codesigning "$KEYCHAIN")"
FOUND="$(echo "$IDENTITIES" | sed -n 's/.*"\(.*\)".*/\1/p')"
if [ -z "$FOUND" ]; then
  echo "✗ No valid code signing identity in the .p12:" >&2
  echo "$IDENTITIES" >&2
  echo "  The certificate may be expired, or its Apple intermediate certificate missing." >&2
  exit 1
fi
echo "✓ Code signing identity found:"
echo "$FOUND" | sed 's/^/    /'

if ! echo "$FOUND" | grep -q "^Developer ID Application:"; then
  echo "! None of these is a 'Developer ID Application' identity, which is needed to distribute outside the App Store." >&2
fi

if [ -n "$EXPECTED_IDENTITY" ]; then
  if echo "$FOUND" | grep -qxF "$EXPECTED_IDENTITY"; then
    echo "✓ Matches APPLE_SIGNING_IDENTITY"
  else
    echo "✗ APPLE_SIGNING_IDENTITY \"$EXPECTED_IDENTITY\" is not in the .p12. Use one of the names above." >&2
    exit 1
  fi
fi

echo
echo "All checks passed. Set these GitHub secrets:"
echo "  APPLE_CERTIFICATE           base64 of the .p12"
echo "  APPLE_CERTIFICATE_PASSWORD  the password you just entered"
echo "  APPLE_SIGNING_IDENTITY      $(echo "$FOUND" | head -n1)"
if command -v pbcopy >/dev/null 2>&1; then
  read -r -p "Copy the APPLE_CERTIFICATE base64 to the clipboard? [y/N] " ANSWER
  if [ "$ANSWER" = "y" ] || [ "$ANSWER" = "Y" ]; then
    base64 -i "$P12" | tr -d '\n' | pbcopy
    echo "Copied."
  fi
fi
