#!/bin/sh
set -eu

(
  while :; do
    sleep 6h
    if /usr/local/bin/configure-nginx && nginx -t; then
      nginx -s reload
    fi
  done
) &
