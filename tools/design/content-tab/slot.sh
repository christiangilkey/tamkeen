#!/bin/sh
# Runs one command only when enough memory is free (3.5 GB, or MIN_MB) and nobody else has the heavy-work slot, and gives the slot
# back afterwards: sh slot.sh SLOT_FOLDER command...
slots="$1"; shift
free=$(powershell -NoProfile -Command "[int]((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1KB)" | tr -d '\r')
if [ "$free" -lt "${MIN_MB:-3584}" ]; then echo "Not started: only $free MB free"; exit 3; fi
mkdir "$slots/slot-2" 2>/dev/null || { echo "Not started: slot-2 is taken by $(cat "$slots/slot-2/who.txt" 2>/dev/null)"; exit 4; }
echo "content-tab $(date)" > "$slots/slot-2/who.txt"
trap 'rm -rf "$slots/slot-2"' EXIT
"$@"
