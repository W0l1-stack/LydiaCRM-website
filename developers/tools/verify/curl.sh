# body.json holds the raw request body, byte for byte.
# TIMESTAMP and SIGNATURE hold the X-Lydia-Timestamp and X-Lydia-Signature headers.
expected="sha256=$( { printf '%s.' "$TIMESTAMP"; cat body.json; } \
  | openssl dgst -sha256 -hmac "$LYDIA_SIGNING_SECRET" -r | cut -d' ' -f1)"
age=$(( $(date +%s) - TIMESTAMP ))
if [ "$expected" = "$SIGNATURE" ] && [ "${age#-}" -le 300 ]; then
  echo "genuine"
else
  echo "reject"
fi
