<?php

if (extension_loaded('mysqli')) {
    fwrite(STDERR, "Eseguire con php -n tests/php/scanoggetti-gruppi.test.php\n");
    exit(1);
}

const MYSQLI_ASSOC = 1;

if (!extension_loaded('mysqli')) {
function mysqli_prepare($db, $sql) {
    return (object) ['db' => $db, 'sql' => $sql, 'values' => [], 'rows' => [], 'affected' => 0];
}

function mysqli_stmt_bind_param($stmt, $types, &...$values) {
    $stmt->values = $values;
    return true;
}

function mysqli_stmt_execute($stmt) {
    $db = $stmt->db;
    $sql = $stmt->sql;
    $values = $stmt->values;

    if (str_starts_with($sql, 'SELECT * from personaggi') || str_starts_with($sql, 'SELECT * FROM personaggi')) {
        $stmt->rows = [[
            'IDprofessione' => 1, 'IDspecial' => 1, 'IDbp' => 1, 'xspecpg' => 0,
            'Sanita' => 10, 'Miti' => 0, 'PF' => 3,
        ]];
    } elseif (str_starts_with($sql, 'SELECT * FROM oggetti WHERE scan')) {
        $stmt->rows = [[
            'IDoggetto' => (int)$values[0], 'nome' => 'Oggetto', 'descrizione' => 'Base',
            'domanda' => '', 'r1' => '', 'r2' => '', 'rispsan' => 0, 'rispmiti' => 0,
            'risppf' => 0, 'richiesta' => '', 'password' => '', 'passwdok' => '',
            'basesan' => 0, 'basemiti' => 0, 'basepf' => 0,
        ]];
    } elseif (str_starts_with($sql, 'SELECT *  FROM logscan')) {
        $stmt->rows = isset($db->scans[$values[1]][$values[0]]) ? [['IDoggetto' => $values[0]]] : [];
    } elseif (str_starts_with($sql, 'INSERT INTO logscan')) {
        $db->scans[$values[1]][$values[0]] = true;
    } elseif (str_starts_with($sql, 'SELECT g.IDgruppo')) {
        foreach ($db->groups as $group) {
            if (!in_array((int)$values[1], $group['members'], true)) {
                continue;
            }
            $scanned = 0;
            foreach ($group['members'] as $member) {
                $scanned += isset($db->scans[$values[0]][$member]) ? 1 : 0;
            }
            $stmt->rows[] = $group + ['totale' => count($group['members']), 'scansionati' => $scanned];
        }
    } elseif (str_starts_with($sql, 'INSERT IGNORE INTO loggruppi_oggetti')) {
        [$group, $user] = $values;
        if (!isset($db->completions[$user][$group])) {
            $db->completions[$user][$group] = true;
            $stmt->affected = 1;
        }
    } elseif (!str_starts_with($sql, 'SELECT *  FROM effetti')
        && !str_starts_with($sql, 'SELECT * FROM paired')
        && !str_starts_with($sql, 'UPDATE logscan')
        && !str_starts_with($sql, 'UPDATE personaggi')) {
        throw new RuntimeException('Query non prevista: ' . $sql);
    }

    return true;
}

function mysqli_stmt_field_count($stmt) {
    return str_starts_with($stmt->sql, 'SELECT') ? 1 : 0;
}

function mysqli_stmt_get_result($stmt) {
    return (object) ['rows' => $stmt->rows, 'index' => 0];
}

function mysqli_fetch_array($result, $mode = null) {
    return $result->rows[$result->index++] ?? null;
}

function mysqli_stmt_affected_rows($stmt) {
    return $stmt->affected;
}

function mysqli_stmt_close($stmt) {
    $stmt->db->affected = -1;
}

function mysqli_affected_rows($db) {
    return $db->affected;
}
}

function verifica($condition, $message) {
    if (!$condition) {
        throw new RuntimeException($message);
    }
}

$fakeDb = (object) [
    'scans' => [],
    'completions' => [],
    'groups' => [
        ['IDgruppo' => 1, 'nomegruppo' => 'Primo', 'pdescrizione' => 'Premio', 'members' => [1, 2]],
        ['IDgruppo' => 2, 'nomegruppo' => 'Secondo', 'pdescrizione' => 'Indizio', 'members' => [1, 2]],
        ['IDgruppo' => 3, 'nomegruppo' => 'Terzo', 'pdescrizione' => 'Altro', 'members' => [2, 3]],
        ['IDgruppo' => 4, 'nomegruppo' => 'Singolo', 'pdescrizione' => 'Non valido', 'members' => [1]],
    ],
];

$directory = sys_get_temp_dir() . '/scanoggetti-test-' . bin2hex(random_bytes(8));
mkdir($directory);
mkdir($directory . '/app');
mkdir($directory . '/wsPHP');
file_put_contents($directory . '/wsPHP/db.inc.php', '<?php $db = $GLOBALS["fakeDb"];');
file_put_contents($directory . '/wsPHP/messaggi.inc.php', '<?php');
$previousDirectory = getcwd();
chdir($directory . '/app');

try {
    $_SERVER['REQUEST_METHOD'] = 'GET';
    $_GET['IDutente'] = '42';
    foreach ([
        [1, ''],
        [2, "Gruppo completato: Primo\nPremio\n\nGruppo completato: Secondo\nIndizio"],
        [2, ''],
        [3, "Gruppo completato: Terzo\nAltro"],
    ] as [$scan, $expected]) {
        $_GET['scan'] = (string)$scan;
        ob_start();
        include __DIR__ . '/../../wsPHPapp/scanoggetti.php';
        $response = json_decode(ob_get_clean(), true, 512, JSON_THROW_ON_ERROR);
        verifica($response['descrizione5'] === $expected, 'Descrizione errata per la scansione ' . $scan);
    }
    verifica(count($fakeDb->completions[42]) === 3, 'Completamenti non registrati correttamente');
} finally {
    chdir($previousDirectory);
    unlink($directory . '/wsPHP/db.inc.php');
    unlink($directory . '/wsPHP/messaggi.inc.php');
    rmdir($directory . '/app');
    rmdir($directory . '/wsPHP');
    rmdir($directory);
}

echo "Test scansione gruppi superati\n";
