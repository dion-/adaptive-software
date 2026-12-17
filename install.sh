#!/bin/sh
# Install Adaptive Software into a project:  sh install.sh /path/to/project
# Copies the skills where Claude Code, Codex, Cursor and OpenCode look for them, the templates into .adaptive/,
# and the decisions tool into .adaptive/decisions. Re-running updates the skills and the tool, never your filled files.
set -eu
src=$(cd "$(dirname "$0")" && pwd)
dest=${1:?usage: sh install.sh /path/to/project}
dest=$(cd "$dest" && pwd)

for dir in .claude/skills .agents/skills; do
  mkdir -p "$dest/$dir"
  for skill in adaptive-loop adaptive-setup; do
    rm -rf "$dest/$dir/$skill"
    cp -R "$src/skills/$skill" "$dest/$dir/$skill"
  done
done

mkdir -p "$dest/.adaptive"
for file in PROFILE.md PLAYBOOK.md BACKLOG.md LESSONS.md; do
  [ -e "$dest/.adaptive/$file" ] || cp "$src/templates/$file" "$dest/.adaptive/$file"
done
[ -e "$dest/.adaptive/PROMPT.md" ] || cp "$src/schedule/PROMPT.md" "$dest/.adaptive/PROMPT.md"

rm -rf "$dest/.adaptive/decisions"
mkdir -p "$dest/.adaptive/decisions"
cp -R "$src/decisions/src" "$src/decisions/page" "$dest/.adaptive/decisions/"
cp "$src/adapt" "$dest/.adaptive/adapt"
chmod +x "$dest/.adaptive/adapt"

if ! grep -qs '^\.adaptive/data/' "$dest/.gitignore"; then
  printf '\n.adaptive/data/\n' >> "$dest/.gitignore"
fi

echo "Installed Adaptive Software in $dest"
echo "Next: open the project in your agent and say \"set up adaptive software\"."
