#!/bin/bash
# My own orders for a browser stand back until the two oldest of the helpers' have had their turn (or half an hour is over).
mine="12095 1278 9987"
kill -STOP $mine
trap 'kill -CONT $mine 2>/dev/null' EXIT
for k in $(seq 1 900); do kill -0 28980 2>/dev/null || kill -0 4445 2>/dev/null || break; sleep 2; done
