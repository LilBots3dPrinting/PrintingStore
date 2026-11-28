#!/bin/bash
# Shrinks every photo in the "images" folder (Mac). Originals are NOT touched:
# smaller copies (max 900 px wide/tall, JPEG quality 70) go into "images-small".
# Same file names, so the website needs no changes: copy images-small over images when happy.
# Run it from the folder that contains "images":   bash optimize-images.sh
set -e
mkdir -p images-small
shopt -s nullglob nocaseglob
for f in images/*.jpg images/*.jpeg images/*.png; do
  b=$(basename "$f")
  case "${b##*.}" in
    png|PNG) sips -Z 900 "$f" --out "images-small/$b" >/dev/null ;;
    *)       sips -Z 900 -s format jpeg -s formatOptions 70 "$f" --out "images-small/$b" >/dev/null ;;
  esac
done
echo "Done. Before: $(du -sh images | cut -f1)   After: $(du -sh images-small | cut -f1)"
