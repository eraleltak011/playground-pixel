#!/bin/sh
# Re-render every Blender scene into game/, then regenerate game/src/blender-art.js.
#   ./build.sh            all rooms
#   ./build.sh hallway    one scene (entry | hallway | hero)  — hero is the shelved test figure
set -e
cd "$(dirname "$0")"
BLENDER=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}
for s in ${@:-entry hallway changing bath outdoor sauna}; do
  echo "== $s"
  "$BLENDER" --background --python "blender/$s.py" 2>&1 | grep -E "Error|Traceback|DONE" || true
done
python3 blender/apply_meta.py > /dev/null
echo "ok: game/public/art, game/public/maps, game/src/blender-art.js updated"
