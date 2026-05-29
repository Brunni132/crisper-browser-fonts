#!/bin/sh
# Go to https://addons.mozilla.org/en-US/developers/addon/api/key/ to get the credentials
# It is OK to revoke & regenerate them each time.

# Should contain:
# export WEB_EXT_API_KEY="user:........:675"
# export WEB_EXT_API_SECRET="0232daac................................................5be649fd"
source firefox-credentials.local.sh

npm run sign:firefox
mkdir -p ./precompiled
cp ./dist/signed/* ./precompiled/
