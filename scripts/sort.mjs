// Ordre de tri des scripts : par code de caractère, indépendant de la langue de
// la machine, pour que les fichiers générés soient les mêmes partout.
export function byCode(a, b) {
  if (a < b) return -1;
  return a > b ? 1 : 0;
}
