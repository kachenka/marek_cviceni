<?php
// Přihlášení, profily a ukládání záznamů do JSON. Vše je ve složce data/, která vznikne sama.
// Soubory v ní mají příponu .php a první řádek, který je při otevření přes adresu zastaví. Pod ním je čistý JSON.
declare(strict_types=1);
ini_set('display_errors', '0');
const DIR = __DIR__ . '/data';
const GUARD = "<?php http_response_code(404); exit; ?>\n";
const DNI = 180;          // jak dlouho přihlášení vydrží
const COOKIE = 'kettlebell';
const MAX_TELO = 1000000;

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function konec(array $o, int $kod = 200): void {
  http_response_code($kod);
  echo json_encode(['kettlebell' => 1] + $o, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}
function chyba(string $t, int $kod = 400, array $vic = []): void { konec(['chyba' => $t] + $vic, $kod); }
set_exception_handler(function ($e) { error_log('kettlebell: ' . $e->getMessage()); chyba('Na serveru se něco pokazilo.', 500); });

function nacti(string $jm) {
  $f = DIR . "/$jm.php";
  if (!is_file($f)) return null;
  $s = file_get_contents($f);
  if ($s === false || strncmp($s, GUARD, strlen(GUARD)) !== 0) throw new Exception("nečitelný soubor $jm");
  $o = json_decode(substr($s, strlen(GUARD)));
  if ($o === null) throw new Exception("poškozený soubor $jm");
  return $o;
}
function uloz(string $jm, $o): void {
  $f = DIR . "/$jm.php"; $t = $f . '.' . bin2hex(random_bytes(4)) . '.tmp.php';
  $s = GUARD . json_encode($o, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
  if (file_put_contents($t, $s) !== strlen($s) || !rename($t, $f)) { @unlink($t); throw new Exception("nejde zapsat $jm"); }
  if (function_exists('opcache_invalidate')) @opcache_invalidate($f, true);
}
function delka(string $s): int { return preg_match_all('/./us', $s); }
function text($v, int $max): string { return is_string($v) && preg_match('//u', $v) ? implode('', array_slice(preg_split('//u', trim($v), -1, PREG_SPLIT_NO_EMPTY), 0, $max)) : ''; }

// ---------- Příprava ----------
if (!is_dir(DIR) && !@mkdir(DIR, 0750, true)) chyba('Server nedovolil vytvořit složku data. Nastav složce s aplikací právo k zápisu.', 500);
if (!is_writable(DIR)) chyba('Do složky data nejde zapisovat. Nastav jí právo k zápisu.', 500);
if (!is_file(DIR . '/.htaccess')) @file_put_contents(DIR . '/.htaccess', "<IfModule mod_authz_core.c>\nRequire all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\nDeny from all\n</IfModule>\n");
if (!is_file(DIR . '/index.php')) @file_put_contents(DIR . '/index.php', GUARD);
$zamek = fopen(DIR . '/zamek.php', 'c');
if (!$zamek || !flock($zamek, LOCK_EX)) throw new Exception('zámek');

$a = (string)($_GET['a'] ?? '');
$post = $_SERVER['REQUEST_METHOD'] === 'POST';
$vstup = new stdClass;
if ($post) {
  // Hlavička, kterou cizí stránka nepošle, chrání před podvrženými požadavky.
  if (($_SERVER['HTTP_X_KETTLEBELL'] ?? '') !== '1') chyba('Neplatný požadavek.', 403);
  $telo = file_get_contents('php://input', false, null, 0, MAX_TELO + 1);
  if (strlen($telo) > MAX_TELO) chyba('Data jsou moc velká.', 413);
  $vstup = json_decode($telo);
  if (!is_object($vstup)) chyba('Neplatný požadavek.');
}
$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https' || (int)($_SERVER['SERVER_PORT'] ?? 0) === 443;
$doma = in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true);

// ---------- Lidé a přihlášení ----------
$lide = nacti('uzivatele') ?? [];
function najdi(string $id) { global $lide; foreach ($lide as $u) if ($u->id === $id) return $u; return null; }
function klic(string $jmeno): string { return function_exists('mb_strtolower') ? mb_strtolower($jmeno, 'UTF-8') : strtolower($jmeno); }
function verejne($u): array { return ['id' => $u->id, 'jmeno' => $u->jmeno, 'spravce' => $u->spravce]; }
function prihlaseni(): array { $t = time(); return array_filter((array)(nacti('prihlaseni') ?? []), fn($x) => $x->do > $t); }
function susenka(string $hodnota, int $do): void {
  global $https;
  setcookie(COOKIE, $hodnota, ['expires' => $do, 'path' => rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'])), '/') . '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Strict']);
}
function otisk(): string { return hash('sha256', (string)($_COOKIE[COOKIE] ?? '')); }
function prihlas($u): void {
  $token = bin2hex(random_bytes(32)); $do = time() + DNI * 86400; $vse = prihlaseni();
  $vse[hash('sha256', $token)] = (object)['kdo' => $u->id, 'do' => $do];
  uloz('prihlaseni', (object)$vse); susenka($token, $do);
}
function odhlasVse(string $id, string $krome = ''): void { uloz('prihlaseni', (object)array_filter(prihlaseni(), fn($x, $k) => $x->kdo !== $id || $k === $krome, ARRAY_FILTER_USE_BOTH)); }
function heslo($v): string {
  if (!is_string($v) || delka($v) < 8) chyba('Heslo musí mít aspoň 8 znaků.');
  if (strlen($v) > 72) chyba('Heslo je moc dlouhé.');
  return password_hash($v, PASSWORD_DEFAULT);
}
function novy(string $jmeno, $h, bool $spravce) {
  global $lide;
  if ($jmeno === '') chyba('Napiš jméno.');
  foreach ($lide as $u) if (klic($u->jmeno) === klic($jmeno)) chyba('Tohle jméno už někdo má.');
  if (count($lide) >= 30) chyba('Víc profilů už přidat nejde.');
  $u = (object)['id' => bin2hex(random_bytes(6)), 'jmeno' => $jmeno, 'heslo' => heslo($h), 'spravce' => $spravce];
  $lide[] = $u; uloz('uzivatele', $lide);
  return $u;
}

// ---------- Profil ----------
function profil(string $id) { return nacti("profil-$id") ?? (object)['rev' => 0, 'data' => null]; }
function data($d) { if (!is_object($d) || !isset($d->ex) || !is_array($d->ex) || !$d->ex) chyba('Neplatná data.'); return $d; }
function ulozProfil(string $id, $p): void {
  // Každý den si necháme jednu zálohu, posledních 14.
  if ($p->rev > 0 && is_file(DIR . "/profil-$id.php")) {
    $z = DIR . "/zaloha-$id-" . date('Y-m-d') . '.php';
    if (!is_file($z)) { @copy(DIR . "/profil-$id.php", $z); $v = glob(DIR . "/zaloha-$id-*.php") ?: []; sort($v); foreach (array_slice($v, 0, -14) as $f) @unlink($f); }
  }
  $p->rev++; uloz("profil-$id", $p);
}
function cvik($c) {
  if (!is_object($c)) chyba('Neplatný cvik.');
  $id = text($c->id ?? '', 40); $n = text($c->n ?? '', 60);
  if (!preg_match('/^[\w-]+$/', $id) || $n === '') chyba('Neplatný cvik.');
  $v = is_string($c->v ?? null) && preg_match('/^[\w-]{11}$/', $c->v) ? $c->v : '';
  $o = ['id' => $id, 'n' => $n, 'm' => text($c->m ?? '', 60), 'cue' => text($c->cue ?? '', 160), 'v' => $v, 't' => empty($c->t) ? 0 : 1, 'f' => preg_match('/^\w{1,20}$/', (string)($c->f ?? '')) ? $c->f : 'none'];
  if (!empty($c->f2)) $o['f2'] = 1;
  return (object)$o;
}

$ja = null;
if (!empty($_COOKIE[COOKIE])) { $p = prihlaseni()[otisk()] ?? null; if ($p) $ja = najdi($p->kdo); }
function musi($ja): void { if (!$ja) chyba('Přihlas se znovu.', 401); }
function spravce($ja): void { musi($ja); if (!$ja->spravce) chyba('Na tohle nemáš oprávnění.', 403); }
function bezpecne(): void { global $https, $doma; if (!$https && !$doma) chyba('Přihlášení funguje jen přes https. Otevři stránku s adresou, která začíná https://.', 403); }

// ---------- Čtení ----------
if (!$post) {
  if ($a === 'stav') konec(['nastaveno' => (bool)$lide, 'ja' => $ja ? verejne($ja) : null]);
  if ($a === 'data') { musi($ja); $p = profil($ja->id); konec(['rev' => $p->rev, 'data' => $p->data, 'knihovna' => nacti('knihovna') ?? []]); }
  // Správce vidí u ostatních jen jména a sestavu cviků, ne kalendář, poznámky ani statistiky.
  if ($a === 'lide') { spravce($ja); konec(['lide' => array_map(fn($u) => verejne($u) + ['cviky' => array_map(fn($x) => $x->id ?? '', profil($u->id)->data->ex ?? [])], $lide)]); }
  chyba('Neznámý požadavek.', 404);
}

// ---------- Změny ----------
switch ($a) {
  case 'zalozit': // první otevření na serveru: kdo ho nastaví, je správce
    bezpecne(); if ($lide) chyba('Aplikace už je nastavená. Přihlas se.', 403);
    $d = data($vstup->data ?? null); $u = novy(text($vstup->jmeno ?? '', 30), $vstup->heslo ?? null, true);
    uloz('prihlaseni', new stdClass); ulozProfil($u->id, (object)['rev' => 0, 'data' => $d]); prihlas($u);
    konec(['ja' => verejne($u)]);
  case 'prihlasit':
    bezpecne(); $jm = text($vstup->jmeno ?? '', 30); $t = time();
    // Po 10 špatných pokusech z jedné adresy (nebo 30 na jedno jméno) je čtvrt hodiny pauza.
    $pok = array_filter((array)(nacti('pokusy') ?? []), fn($x) => $x->do > $t);
    $kl = ['a' . hash('sha256', (string)($_SERVER['REMOTE_ADDR'] ?? '')) => 10, 'j' . hash('sha256', klic($jm)) => 30];
    foreach ($kl as $k => $max) if (($pok[$k]->n ?? 0) >= $max) chyba('Moc špatných pokusů. Zkus to za čtvrt hodiny.', 429);
    $u = null; foreach ($lide as $x) if (klic($x->jmeno) === klic($jm)) $u = $x;
    $hes = is_string($vstup->heslo ?? null) ? $vstup->heslo : '';
    $sedi = password_verify($hes, $u->heslo ?? '$2y$10$nHMLwcE2hhPnwsQMx/VRBeZJL6g29QUghTNcgij2522bqVmLFLb92');
    if (!$u || !$sedi) {
      foreach ($kl as $k => $max) $pok[$k] = (object)['n' => ($pok[$k]->n ?? 0) + 1, 'do' => $t + 900];
      uloz('pokusy', (object)$pok); chyba('Jméno nebo heslo nesedí.', 401);
    }
    foreach ($kl as $k => $max) unset($pok[$k]); uloz('pokusy', (object)$pok);
    prihlas($u); konec(['ja' => verejne($u)]);
  case 'odhlasit':
    $vse = prihlaseni(); unset($vse[otisk()]); uloz('prihlaseni', (object)$vse); susenka('', 1); konec([]);
  case 'ulozit':
    musi($ja); $p = profil($ja->id);
    if (($vstup->rev ?? null) !== $p->rev) chyba('Mezitím se něco změnilo jinde.', 409, ['rev' => $p->rev, 'data' => $p->data]);
    $p->data = data($vstup->data ?? null); ulozProfil($ja->id, $p); konec(['rev' => $p->rev]);
  case 'heslo':
    musi($ja); bezpecne(); if (!password_verify((string)($vstup->stare ?? ''), $ja->heslo)) { sleep(1); chyba('Staré heslo nesedí.'); }
    $ja->heslo = heslo($vstup->nove ?? null); uloz('uzivatele', $lide); odhlasVse($ja->id, otisk()); konec([]);
  case 'cvik': // vlastní cvik do společné knihovny
    musi($ja); $c = cvik($vstup->cvik ?? null); $k = array_values(array_filter(nacti('knihovna') ?? [], fn($x) => $x->id !== $c->id));
    if (count($k) >= 200) chyba('Knihovna je plná.');
    foreach (nacti('knihovna') ?? [] as $x) if ($x->id === $c->id && ($x->kdo ?? '') !== $ja->id && !$ja->spravce) chyba('Tenhle cvik může měnit jen ten, kdo ho přidal.', 403);
    $c->kdo = $ja->id; $k[] = $c; uloz('knihovna', $k); konec(['knihovna' => $k]);
  case 'cviksmazat':
    musi($ja); $k = nacti('knihovna') ?? []; $n = [];
    foreach ($k as $x) { if ($x->id !== ($vstup->id ?? '')) $n[] = $x; elseif (($x->kdo ?? '') !== $ja->id && !$ja->spravce) chyba('Tenhle cvik může smazat jen ten, kdo ho přidal.', 403); }
    uloz('knihovna', $n); konec(['knihovna' => $n]);
  case 'priradit': // cvik do vybraných profilů, z ostatních ho odebere
    spravce($ja); $c = cvik($vstup->cvik ?? null); $kam = is_array($vstup->profily ?? null) ? $vstup->profily : chyba('Neplatný požadavek.');
    $plan = [];
    foreach ($lide as $u) {
      $p = profil($u->id); if (!$p->data) continue;
      $ma = (bool)array_filter($p->data->ex, fn($x) => ($x->id ?? '') === $c->id); $chci = in_array($u->id, $kam, true);
      if ($ma === $chci) continue;
      if ($chci) { if (count($p->data->ex) >= 50) chyba("Profil {$u->jmeno} má cviků už moc."); $p->data->ex[] = $c; }
      else { $p->data->ex = array_values(array_filter($p->data->ex, fn($x) => ($x->id ?? '') !== $c->id)); if (!$p->data->ex) chyba("V profilu {$u->jmeno} by nezbyl žádný cvik."); }
      $plan[] = [$u->id, $p];
    }
    foreach ($plan as [$id, $p]) ulozProfil($id, $p);
    konec(['zmeneno' => count($plan)]);
  case 'pridat':
    spravce($ja); bezpecne(); $d = data($vstup->data ?? null); $u = novy(text($vstup->jmeno ?? '', 30), $vstup->heslo ?? null, false);
    ulozProfil($u->id, (object)['rev' => 0, 'data' => $d]); konec(['ja' => verejne($u)]);
  case 'noveheslo':
    spravce($ja); bezpecne(); $u = najdi((string)($vstup->id ?? '')); if (!$u) chyba('Profil neexistuje.', 404);
    $u->heslo = heslo($vstup->heslo ?? null); uloz('uzivatele', $lide); odhlasVse($u->id, $u->id === $ja->id ? otisk() : ''); konec([]);
  case 'smazat':
    spravce($ja); $u = najdi((string)($vstup->id ?? '')); if (!$u) chyba('Profil neexistuje.', 404);
    if ($u->id === $ja->id) chyba('Vlastní profil smazat nejde.');
    $lide = array_values(array_filter($lide, fn($x) => $x->id !== $u->id)); uloz('uzivatele', $lide); odhlasVse($u->id);
    foreach (array_merge([DIR . "/profil-{$u->id}.php"], glob(DIR . "/zaloha-{$u->id}-*.php") ?: []) as $f) @unlink($f);
    konec([]);
}
chyba('Neznámý požadavek.', 404);
