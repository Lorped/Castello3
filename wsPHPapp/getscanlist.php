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

include ('../wsPHP/db.inc.php');
require_once __DIR__ . '/query.inc.php';


$IDutente=parametro_get('IDutente', true);


$MySql = "SELECT * from personaggi WHERE IDutente=?";
  $Result = query_parametrizzata($db, $MySql, [$IDutente]);
  if ( $res = mysqli_fetch_array($Result)   ) {
    $IDprofessione = $res['IDprofessione'];
    $IDspecial = $res['IDspecial'];
    $IDbp = $res['IDbp'];

}




$out2 = [];
$MySql="SELECT  scan , DATE_FORMAT( data , '%H:%i - %d %b %Y') AS datascan, UNIX_TIMESTAMP(data) AS timestamp  , oggetti.nome, oggetti.descrizione, logscan.IDoggetto FROM logscan
	LEFT JOIN oggetti ON oggetti.IDoggetto = logscan.IDoggetto
	WHERE IDutente=? order by data desc";
$Result=query_parametrizzata($db, $MySql, [$IDutente]);
while ($res=mysqli_fetch_array($Result,MYSQLI_ASSOC) ){

			$IDoggetto = $res['IDoggetto'];
			$descrizioneEXT = '';

			//cerco descrizione estesa basata su IDprofessione
			$MySql4 = "SELECT *  FROM effetti WHERE IDoggetto = ? AND IDprofessione = ? ";
			$Result4 = query_parametrizzata($db, $MySql4, [$IDoggetto, $IDprofessione]);
			if ( $res4 = mysqli_fetch_array($Result4) ) {
				$descrizioneEXT = $res4['descrizione'];
			}

			//cerco descrizione estesa basata su IDspecial
			$MySql4 = "SELECT *  FROM effetti WHERE IDoggetto = ? AND IDspecial = ? ";
			$Result4 = query_parametrizzata($db, $MySql4, [$IDoggetto, $IDspecial]);
			if ( $res4 = mysqli_fetch_array($Result4) ) {
				$descrizioneEXT = $descrizioneEXT." ".$res4['descrizione'];
			}

			//cerco descrizione estesa basata su IDbp

			$MySql4 = "SELECT *  FROM effetti WHERE IDoggetto = ? AND IDbp = ? ";
			$Result4 = query_parametrizzata($db, $MySql4, [$IDoggetto, $IDbp]);
			if ( $res4 = mysqli_fetch_array($Result4) ) {
				$descrizioneEXT = $descrizioneEXT." ".$res4['descrizione'];
			}




	$res['descrizione'] = $res['descrizione']." ".$descrizioneEXT;
	$out2[] = $res;
}

/**
$out3 = [];
$MySql="SELECT T1.nome as nome1, T2.nome as nome2, data, PD	FROM logpaired
	LEFT JOIN oggetti AS T1 ON T1.IDoggetto = logpaired.IDoggetto1
	LEFT JOIN oggetti AS T2 ON T2.IDoggetto = logpaired.IDoggetto2
	 WHERE IDutente = $IDutente";
$Result=mysqli_query($db, $MySql);
while ($res=mysqli_fetch_array($Result,MYSQLI_ASSOC) ){
	$out3[] = $res;
}
**/


$MySql="SELECT concat(T1.nome ,  ' + ' , T2.nome ) as nome , DATE_FORMAT( data , '%H:%i - %d %b %Y') AS datascan, UNIX_TIMESTAMP(data) AS timestamp  , PD	AS descrizione FROM logpaired
	LEFT JOIN oggetti AS T1 ON T1.IDoggetto = logpaired.IDoggetto1
	LEFT JOIN oggetti AS T2 ON T2.IDoggetto = logpaired.IDoggetto2
	 WHERE IDutente = ?";
$Result=query_parametrizzata($db, $MySql, [$IDutente]);
while ($res=mysqli_fetch_array($Result,MYSQLI_ASSOC) ){
	$out2[] = $res;
}


$MySql="SELECT concat('Magia Lanciata: ',DescEstesa) as nome , DATE_FORMAT( data , '%H:%i - %d %b %Y') AS datascan, UNIX_TIMESTAMP(data) AS timestamp , magie.descrizione as descrizione from logmagia 
	left join magie on magie.IDmagia = logmagia.IDmagia
	WHERE IDutente = ?";
$Result=query_parametrizzata($db, $MySql, [$IDutente]);
while ($res=mysqli_fetch_array($Result,MYSQLI_ASSOC) ){
	$out2[] = $res;
}


$MySql="SELECT concat('Magia Compresa: ',DescEstesa) as nome , DATE_FORMAT( data , '%H:%i - %d %b %Y') AS datascan, UNIX_TIMESTAMP(data) AS timestamp , magie.descrizione as descrizione from logscanmagia
	left join magie on magie.IDmagia = logscanmagia.IDmagia
	WHERE IDutente = ? and compreso = 'Y'";
$Result=query_parametrizzata($db, $MySql, [$IDutente]);
while ($res=mysqli_fetch_array($Result,MYSQLI_ASSOC) ){
	$out2[] = $res;
}


$MySql="SELECT concat('Gruppo Completato: ',nomegruppo) as nome , DATE_FORMAT( data , '%H:%i - %d %b %Y') AS datascan, UNIX_TIMESTAMP(data) AS timestamp , pdescrizione as descrizione from loggruppi_oggetti
	left join gruppi_oggetti on gruppi_oggetti.IDgruppo = loggruppi_oggetti.IDgruppo
	WHERE IDutente = ?";
$Result=query_parametrizzata($db, $MySql, [$IDutente]);
while ($res=mysqli_fetch_array($Result,MYSQLI_ASSOC) ){
	$out2[] = $res;
}

$out3 = [];
$MySql="SELECT DATE_FORMAT( data , '%H:%i - %d %b %Y') AS data, UNIX_TIMESTAMP(data) AS timestamp , testo , url from messaggi
	WHERE destinatario = ? order by data desc";
$Result=query_parametrizzata($db, $MySql, [$IDutente]);
while ($res=mysqli_fetch_array($Result,MYSQLI_ASSOC) ){
	$out3[] = $res;
}



$out = [
	'scan' => $out2,
	'messaggi' => $out3
];


header("HTTP/1.1 200 OK");
echo json_encode ($out, JSON_UNESCAPED_UNICODE);

?>
