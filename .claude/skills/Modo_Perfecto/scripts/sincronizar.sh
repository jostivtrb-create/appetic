#!/usr/bin/env bash
# /Modo_Perfecto · sincronizar.sh
# Junta la copia personal (~/.claude/skills/Modo_Perfecto) con la del proyecto
# (<proyecto>/.claude/skills/Modo_Perfecto) para que las dos queden iguales.
#
#   - gustos-aprendidos.md: se UNEN las reglas de las dos copias (lo aprendido en una sesión remota
#     llega a la personal y al revés), sin repetidas y ordenadas por fecha.
#   - Todo lo demás: gana la copia personal (es la fuente de verdad).
#
# Uso: sincronizar.sh [carpeta-del-proyecto]   (por defecto, la raíz git de donde se corre)
# Solo toca la carpeta Modo_Perfecto. No hace commit.
set -euo pipefail

GLOBAL="$HOME/.claude/skills/Modo_Perfecto"
PROY="${1:-$(git rev-parse --show-toplevel 2>/dev/null || pwd)}"
LOCAL="$PROY/.claude/skills/Modo_Perfecto"

if [ ! -d "$GLOBAL" ] && [ -d "$LOCAL" ]; then
  # Este equipo no tiene la copia personal (p. ej. una sesión remota nueva): se crea desde el proyecto.
  mkdir -p "$(dirname "$GLOBAL")"; cp -r "$LOCAL" "$GLOBAL"
  echo "Copia personal creada desde $LOCAL"; exit 0
fi

mkdir -p "$LOCAL"
GG="$GLOBAL/references/gustos-aprendidos.md"
GL="$LOCAL/references/gustos-aprendidos.md"

if [ -f "$GL" ]; then
  python3 - "$GG" "$GL" <<'PY'
import sys, re
g, l = sys.argv[1], sys.argv[2]
txt_g = open(g, encoding='utf-8').read()
cab, _, cuerpo_g = txt_g.partition('## Reglas')
reglas = []
for f in (g, l):
    cuerpo = open(f, encoding='utf-8').read().partition('## Reglas')[2]
    for linea in cuerpo.splitlines():
        if linea.startswith('- ') and linea.strip() not in [r.strip() for r in reglas]:
            reglas.append(linea)
fecha = lambda r: (re.search(r'\d{4}-\d{2}-\d{2}', r) or [''])[0]
reglas.sort(key=fecha)
open(g, 'w', encoding='utf-8').write(cab + '## Reglas\n\n' + '\n'.join(reglas) + '\n')
print(f'Gustos aprendidos unidos: {len(reglas)} reglas')
PY
fi

rsync -a --delete "$GLOBAL/" "$LOCAL/"
echo "Proyecto al día: $LOCAL"
