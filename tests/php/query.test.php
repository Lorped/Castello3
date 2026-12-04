<?php

if (extension_loaded('mysqli')) {
    fwrite(STDERR, "Eseguire con php -n tests/php/query.test.php\n");
    exit(1);
}

if (!extension_loaded('mysqli')) {
    function mysqli_prepare($db, $sql) {
        $db->statement = (object) ['sql' => $sql, 'values' => [], 'closed' => false, 'fail' => $db->fail ?? false, 'affectedRows' => $db->affectedRows ?? 0];
        return $db->statement;
    }

    function mysqli_stmt_bind_param($stmt, $types, &...$values) {
        $stmt->types = $types;
        $stmt->values = $values;
        return true;
    }

    function mysqli_stmt_execute($stmt) {
        return !$stmt->fail;
    }

    function mysqli_stmt_field_count($stmt) {
        return str_starts_with($stmt->sql, 'SELECT') ? 1 : 0;
    }

    function mysqli_stmt_get_result($stmt) {
        return ['row'];
    }

    function mysqli_stmt_affected_rows($stmt) {
        if ($stmt->closed) {
            throw new RuntimeException('Statement gia chiuso');
        }
        return $stmt->affectedRows ?? 0;
    }

    function mysqli_stmt_close($stmt) {
        $stmt->closed = true;
    }

    function mysqli_stmt_error($stmt) {
        return 'errore simulato';
    }

    function mysqli_error($db) {
        return 'errore simulato';
    }
}

require_once __DIR__ . '/../../wsPHPapp/query.inc.php';

function verifica($condizione, $messaggio) {
    if (!$condizione) {
        throw new RuntimeException($messaggio);
    }
}

$_GET['IDutente'] = '123';
verifica(parametro_get('IDutente', true) === '123', 'ID valido rifiutato');

$db = new stdClass();
$payload = "' OR 1=1 -- ";
$result = query_parametrizzata($db, 'SELECT * FROM utenti WHERE email = ? AND password = ?', [$payload, "p'ass"]);
verifica($result === ['row'], 'Risultato SELECT non restituito');
verifica($db->statement->sql === 'SELECT * FROM utenti WHERE email = ? AND password = ?', 'SQL modificato');
verifica($db->statement->types === 'ss' && $db->statement->values === [$payload, "p'ass"], 'Parametri non associati');
verifica($db->statement->closed, 'Statement SELECT non chiuso');

$result = query_parametrizzata($db, 'UPDATE utenti SET email = ? WHERE IDutente = ?', [$payload, '123']);
verifica($result === true && $db->statement->closed, 'Statement UPDATE non completato');
verifica($db->statement->values === [$payload, '123'], 'Parametri UPDATE non associati');

$righeModificate = null;
$db->affectedRows = 1;
query_parametrizzata($db, 'INSERT IGNORE INTO loggruppi_oggetti VALUES (?, ?)', ['1', '123'], $righeModificate);
verifica($righeModificate === 1 && $db->statement->closed, 'Inserimento non rilevato prima della chiusura');
$db->affectedRows = 0;
query_parametrizzata($db, 'INSERT IGNORE INTO loggruppi_oggetti VALUES (?, ?)', ['1', '123'], $righeModificate);
verifica($righeModificate === 0 && $db->statement->closed, 'Righe modificate non rilevate prima della chiusura');

$db->fail = true;
try {
    query_parametrizzata($db, 'UPDATE utenti SET email = ?', [$payload]);
    throw new LogicException('Errore di esecuzione non rilevato');
} catch (RuntimeException $error) {
    verifica($error->getMessage() === 'Errore database', 'Errore non segnalato');
}
verifica($db->statement->closed, 'Statement non chiuso dopo errore');

echo "Test query parametrizzate superati\n";
