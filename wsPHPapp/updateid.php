<?php

//http://stackoverflow.com/questions/18382740/cors-not-working-php
if (isset($_SERVER['HTTP_ORIGIN'])) {
  header("Access-Control-Allow-Origin: {$_SERVER['HTTP_ORIGIN']}");
  header('Access-Control-Allow-Credentials: true');
  header('Access-Control-Max-Age: 86400');    // cache for 1 day
}

// Access-Control headers are received during OPTIONS requests
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {

	if (isset($_SERVER['HTTP_ACCESS_CONTROL_REQUEST_METHOD']))
		header("Access-Control-Allow-Methods: GET, POST, OPTIONS");

	if (isset($_SERVER['HTTP_ACCESS_CONTROL_REQUEST_HEADERS']))
		header("Access-Control-Allow-Headers: {$_SERVER['HTTP_ACCESS_CONTROL_REQUEST_HEADERS']}");
	exit(0);
}


// header('Content-type: text/xml; charset="utf-8"');
// header('Content-Type: text/html; charset=utf-8');

include ('../wsPHP/db.inc.php');
require_once __DIR__ . '/query.inc.php';


$id=parametro_get('id');

$userid=parametro_get('userid', true);

if ($userid == 0) {
	$MySql = "UPDATE master SET registrationID=? " ;
	$Result = query_parametrizzata($db, $MySql, [$id]);
} else {
	$MySql = "UPDATE personaggi SET registrationID=? WHERE IDutente=?" ;
	$Result = query_parametrizzata($db, $MySql, [$id, $userid]);
}





?>
