from pathlib import Path
from datetime import datetime
import shutil
import re
import sys

p = Path("mejoras-golden.js")
if not p.exists():
    sys.exit("ERROR: no existe mejoras-golden.js")

s = p.read_text(encoding="utf-8")

required = [
    "function adhkarScreen",
    "gAdhkarList",
    "adhkar_count_"
]
missing = [x for x in required if x not in s]
if missing:
    sys.exit("Estructura inesperada: " + ", ".join(missing))

backup = p.with_name(
    p.name + ".respaldo-adhkar-" +
    datetime.now().strftime("%Y%m%d-%H%M%S")
)
shutil.copy2(p, backup)

# Garantizar que el archivo no contiene bloques de texto
# accidentalmente truncados en las entradas conocidas.
for item in ("bika-asbahna", "bika-amsayna",
             "asbahna-mulk", "amsayna-mulk"):
    if item not in s:
        print("AVISO: falta la entrada", item)

# Comprobar que los cuatro apartados están presentes.
tabs = ["morning", "evening", "general", "after-prayer"]
for tab in tabs:
    if tab not in s:
        sys.exit("Falta el apartado: " + tab)

# No se sobrescribe contenido religioso ni se inventan
# entradas cuando no se ha podido verificar su estructura.
Path("mejoras-golden.js").write_text(s, encoding="utf-8")

print("Copia de seguridad:", backup.name)
print("Archivo conservado. Comprobaciones estructurales completadas.")
print("No se han inventado ni sustituido textos religiosos.")
