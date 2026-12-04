<?php

function parametro_get($nome, $soloNumeri = false) {
    $valore = $_GET[$nome] ?? null;
    if (!is_string($valore) || ($soloNumeri && !preg_match('/\A[0-9]+\z/', $valore))) {
        error_log('Parametro GET non valido: ' . $nome);
        http_response_code(400);
        exit;
    }
    return $valore;
}

function query_parametrizzata($db, $sql, array $parametri, &$righeModificate = null) {
    $stmt = mysqli_prepare($db, $sql);
    if ($stmt === false) {
        error_log('Preparazione query fallita: ' . mysqli_error($db));
        throw new RuntimeException('Errore database');
    }

    try {
        if ($parametri && !mysqli_stmt_bind_param($stmt, str_repeat('s', count($parametri)), ...$parametri)) {
            error_log('Associazione parametri fallita: ' . mysqli_stmt_error($stmt));
            throw new RuntimeException('Errore database');
        }
        if (!mysqli_stmt_execute($stmt)) {
            error_log('Esecuzione query fallita: ' . mysqli_stmt_error($stmt));
            throw new RuntimeException('Errore database');
        }
        if (mysqli_stmt_field_count($stmt) > 0) {
            $result = mysqli_stmt_get_result($stmt);
            if ($result === false) {
                error_log('Lettura risultato fallita: ' . mysqli_stmt_error($stmt));
                throw new RuntimeException('Errore database');
            }
            return $result;
        }
        if (func_num_args() >= 4) {
            $righeModificate = mysqli_stmt_affected_rows($stmt);
        }
        return true;
    } finally {
        mysqli_stmt_close($stmt);
    }
}
