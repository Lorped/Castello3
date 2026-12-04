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


/*
$postdata = file_get_contents("php://input");
$request = json_decode($postdata);

$IDutente = $request->IDutente;
$IDprofessione = $request->IDprofessione;
$scan = $request->scan;
*/

require_once __DIR__ . '/query.inc.php';
$IDutente = parametro_get('IDutente', true);

$scan = parametro_get('scan', true);

// $IDprofessione = $_GET['IDprofessione'];
// $IDspecial = $_GET['IDspecial'];
// $IDbp = $_GET['IDbp'];

/*
$postdata = '1';
$IDutente = 1 ;
$IDprofessione = 1 ;
$scan = 2147483647 ;
*/


//$username = "user";
//$password = "secret";

$deltamiti=0;
$deltasan=0;
$deltapf=0;

$firsttime=0;

if ( $IDutente != "" && $scan !=""  ) {

  include ('../wsPHP/db.inc.php');
  include ('../wsPHP/messaggi.inc.php');

  $MySql = "SELECT * from personaggi WHERE IDutente=?";
  $Result = query_parametrizzata($db, $MySql, [$IDutente]);
  if ( $res = mysqli_fetch_array($Result)   ) {
    $IDprofessione = $res['IDprofessione'];
    $IDspecial = $res['IDspecial'];
    $IDbp = $res['IDbp'];

  }

  $descrizione = '' ;   //BASE
  $descrizione1 = '' ;   //PROFESSIONE
  $descrizione2 = '' ;   //SPECIAL
  $descrizione3 = '' ;   //IDBP
  $descrizione4 = '' ;   //PAIRED
  $descrizione5 = '' ;   //GRUPPO COMPLETATO

  $domanda = ''; //DOMANDA
  $r1 = ''; //RISPOSTA SI
  $r2 = ''; //RISPOSTA NO
  $rispsan = 0;
  $rispmiti = 0;
  $risppf = 0;

  $MySql = "SELECT * FROM oggetti WHERE scan = ? ";
  $Result = query_parametrizzata($db, $MySql, [$scan]);
  if ( $res = mysqli_fetch_array($Result)   ) {

    $IDoggetto = $res['IDoggetto'];
    $nome = $res['nome'];
    $descrizione = $res['descrizione'];

    $domanda = $res['domanda'];
    $r1 = $res['r1'];
    $r2 = $res['r2'];
    $rispsan = $res['rispsan'];
    $rispmiti = $res['rispmiti'];
    $risppf = $res['risppf'];

    $richiesta = $res['richiesta'];
    $password = $res['password'];
    $passwdok = $res['passwdok'];

    $MySql2 = "SELECT *  FROM logscan WHERE IDoggetto = ? AND IDutente = ? ";
    $Result2 = query_parametrizzata($db, $MySql2, [$IDoggetto, $IDutente]);

    if ( $res2 = mysqli_fetch_array($Result2)   ) {
      //già scannerizzato aggiorno logscan
      $MySql3 = "UPDATE logscan SET data = NOW() WHERE IDoggetto = ? AND IDutente = ?";
      $Result3 = query_parametrizzata($db, $MySql3, [$IDoggetto, $IDutente]);
    } else {
      // prima volta: inserisco + applico effetti

      $firsttime=1;



      $deltasan = $deltasan + $res['basesan'];
      $deltamiti = $deltamiti + $res['basemiti'];
      $deltapf = $deltapf + $res['basepf'];
    }

    //cerco descrizione estesa basata su IDprofessione

    $MySql4 = "SELECT *  FROM effetti WHERE IDoggetto = ? AND IDprofessione = ? ";
    $Result4 = query_parametrizzata($db, $MySql4, [$IDoggetto, $IDprofessione]);

    if ( $res4 = mysqli_fetch_array($Result4) ) {

      $descrizione1 = $res4['descrizione'];

      if ($firsttime==1) {
        $deltasan = $deltasan + $res4['effettosan'];
        $deltamiti = $deltamiti + $res4['effettomiti'];
        $deltapf = $deltapf + $res4['effettopf'];
      }

    }
    //cerco descrizione estesa basata su IDspecial

    $MySql4 = "SELECT *  FROM effetti WHERE IDoggetto = ? AND IDspecial = ? ";
    $Result4 = query_parametrizzata($db, $MySql4, [$IDoggetto, $IDspecial]);

    if ( $res4 = mysqli_fetch_array($Result4) ) {

      $descrizione2 =  $res4['descrizione'];

      if ($firsttime==1) {
        $deltasan = $deltasan + $res4['effettosan'];
        $deltamiti = $deltamiti + $res4['effettomiti'];
        $deltapf = $deltapf + $res4['effettopf'];
      }

    }
    //cerco descrizione estesa basata su IDbp

    $MySql4 = "SELECT *  FROM effetti WHERE IDoggetto = ? AND IDbp = ? ";
    $Result4 = query_parametrizzata($db, $MySql4, [$IDoggetto, $IDbp]);

    if ( $res4 = mysqli_fetch_array($Result4) ) {

      $descrizione3 = $res4['descrizione'];

      if ($firsttime==1) {
        $deltasan = $deltasan + $res4['effettosan'];
        $deltamiti = $deltamiti + $res4['effettomiti'];
        $deltapf = $deltapf + $res4['effettopf'];
      }

    }



    if ( $firsttime==1 ) {
      $MySql3 = "INSERT INTO logscan (IDoggetto, IDutente, DescEstesa ) VALUES (?, ?, ?) ";
      $Result3 = query_parametrizzata($db, $MySql3, [$IDoggetto, $IDutente, $descrizione]);
    }

    $MySql5 = "SELECT * FROM paired WHERE IDoggetto1 = ? OR IDoggetto2 = ? ";
    $Result5 = query_parametrizzata($db, $MySql5, [$IDoggetto, $IDoggetto]);
    if ( $res5 = mysqli_fetch_array($Result5) ) {

      // esiste un "paired"

      if ( $res5['IDoggetto1'] == $IDoggetto) { $newoggetto = $res5['IDoggetto2'] ; }
      if ( $res5['IDoggetto2'] == $IDoggetto) { $newoggetto = $res5['IDoggetto1'] ; }

      // newoggetto è stato scansionato da poco ?

      $MySql6 = "SELECT * FROM logscan WHERE
        IDoggetto = ? AND IDutente = ? AND DATE_ADD(logscan.data, INTERVAL 3 MINUTE) > NOW() ";
      $Result6 = query_parametrizzata($db, $MySql6, [$newoggetto, $IDutente]);
      if ( $res6 = mysqli_fetch_array($Result6) ) {
        // ok paired
        $descrizione4 =  $res5['pdescrizione'];

        $MySql7 = "SELECT * FROM logpaired WHERE IDutente=? AND
         ( ( IDoggetto1 = ? AND IDoggetto2 = ?) OR
           ( IDoggetto2 = ? AND IDoggetto1 = ?) ) ";
        $Result7 = query_parametrizzata($db, $MySql7, [$IDutente, $IDoggetto, $newoggetto, $IDoggetto, $newoggetto]);
        if ( $res7 = mysqli_fetch_array($Result7) ) {
          // ?? faccio qualcosa ?
          $MySql8 = "UPDATE logpaired SET data=NOW() WHERE IDutente=? AND
         ( ( IDoggetto1 = ? AND IDoggetto2 = ?) OR
           ( IDoggetto2 = ? AND IDoggetto1 = ?) ) ";
        $Result8 = query_parametrizzata($db, $MySql8, [$IDutente, $IDoggetto, $newoggetto, $IDoggetto, $newoggetto]);

        } else {
          $MySql8 = "INSERT INTO logpaired ( IDoggetto1, IDoggetto2, IDutente, PD) VALUES
            (?, ?, ?, ?)";
          $Result8 = query_parametrizzata($db, $MySql8, [$IDoggetto, $newoggetto, $IDutente, $res5['pdescrizione']]);

          $deltasan = $deltasan + $res5['effettosan'];
          $deltamiti = $deltamiti + $res5['effettomiti'];
          $deltapf = $deltapf + $res5['effettopf'];
        }

          $MySql7 = "SELECT * FROM oggetti WHERE IDoggetto = ? ";
          $Result7 = query_parametrizzata($db, $MySql7, [$IDoggetto]);
          if ( $res7 = mysqli_fetch_array($Result7) ) {
            $nome1 = $res7['nome'];
          }
          $MySql7 = "SELECT * FROM oggetti WHERE IDoggetto = ? ";
          $Result7 = query_parametrizzata($db, $MySql7, [$newoggetto]);
          if ( $res7 = mysqli_fetch_array($Result7) ) {
            $nome2 = $res7['nome'];
          }
          $testo = "Ha collegato gli oggetti: $nome1 e $nome2";
          user2master ( $IDutente , $testo, $db );
        
      }

    }

    try {
      $MySqlGroups = "SELECT g.IDgruppo, g.nomegruppo, g.pdescrizione,
          COUNT(m.IDoggetto) AS totale,
          SUM(CASE WHEN EXISTS (
            SELECT 1 FROM logscan AS ls
            WHERE ls.IDutente = ? AND ls.IDoggetto = m.IDoggetto
          ) THEN 1 ELSE 0 END) AS scansionati
        FROM gruppi_oggetti AS g
        INNER JOIN gruppi_oggetti_membri AS m ON m.IDgruppo = g.IDgruppo
        WHERE EXISTS (
          SELECT 1 FROM gruppi_oggetti_membri AS current_member
          WHERE current_member.IDgruppo = g.IDgruppo AND current_member.IDoggetto = ?
        )
        GROUP BY g.IDgruppo, g.nomegruppo, g.pdescrizione";
      $ResultGroups = query_parametrizzata($db, $MySqlGroups, [$IDutente, $IDoggetto]);

      while ($group = mysqli_fetch_array($ResultGroups, MYSQLI_ASSOC)) {
        if ((int)$group['totale'] < 2 || (int)$group['scansionati'] !== (int)$group['totale']) {
          continue;
        }

        $MySqlCompletion = "INSERT IGNORE INTO loggruppi_oggetti (IDgruppo, IDutente) VALUES (?, ?)";
        query_parametrizzata(
          $db,
          $MySqlCompletion,
          [(int)$group['IDgruppo'], (int)$IDutente],
          $righeInserite
        );

        if ($righeInserite === 1) {
          if ($descrizione5 !== '') {
            $descrizione5 .= "\n\n";
          }
          $descrizione5 .= 'Gruppo completato: ' . $group['nomegruppo'] . "\n" . $group['pdescrizione'];

          $testo = "Ha completato il gruppo " . $group['nomegruppo'] ;
          user2master ( $IDutente , $testo, $db );
        }
      }
    } catch (Throwable $error) {
      error_log('Verifica completamento gruppi fallita: ' . $error->getMessage());
      http_response_code(500);
      echo json_encode(['errore' => 'Impossibile verificare il completamento dei gruppi.'], JSON_UNESCAPED_UNICODE);
      exit;
    }

    $MySql9 = "SELECT * FROM personaggi  WHERE IDutente=?" ;
    $Result9 = query_parametrizzata($db, $MySql9, [$IDutente]);
    $res9 = mysqli_fetch_array($Result9);
    $oldsan = $res9['Sanita'];
    $oldmiti = $res9['Miti'];
    $oldpf = $res9['PF'];
    $IDspecial = $res9['IDspecial'];
    $xspecpg = $res9['xspecpg'];

    $MAXpf = 3;
    if ( $IDspecial == 9 || $xspecpg == 9 ) {  /** forze speciali o studenti con bonus **/
      $MAXpf = 5;
    }


    $newsan=$oldsan+$deltasan;
    if ($newsan > 10) {$newsan = 10; }
    if ($newsan < 0) {$newsan = 0; }
    $newmiti=$oldmiti+$deltamiti;
    if ($newmiti > 10) {$newmiti = 10; }
    if ($newmiti < 0) {$newmiti = 0; }
    if ($newsan > 10-$newmiti) { $newsan = 10 - $newmiti ;}
    $newpf=$oldpf+$deltapf;
    if ($newpf > $MAXpf) {$newpf = $MAXpf; }
    if ($newpf < 0) {$newpf=0; }

    $MySql9 = "UPDATE personaggi SET Sanita = ? , Miti = ? , pf = ? WHERE IDutente=?" ;
    query_parametrizzata($db, $MySql9, [$newsan, $newmiti, $newpf, $IDutente]);

    $newout = [
      "nome" => $nome ,
      "descrizione" => $descrizione ,
      "descrizione1" => $descrizione1 ,
      "descrizione2" => $descrizione2 ,
      "descrizione3" => $descrizione3 ,
      "descrizione4" => $descrizione4 ,
      "descrizione5" => $descrizione5 ,
      "deltasan" => $deltasan ,
      "deltamiti" => $deltamiti ,
      "deltapf" => $deltapf,
      "newsan" => $newsan,
      "newmiti" => $newmiti,
      "newpf" => $newpf,
      "domanda" => $domanda,
      "r1" => $r1,
      "r2" => $r2,
      "rispsan" => $rispsan,
      "rispmiti" => $rispmiti,
      "risppf" => $risppf,
      "richiesta" => $richiesta,
      "password" => $password,
      "passwdok" => $passwdok
    ];

      $output = json_encode($newout);
      echo $output;


  } else {
    $MySql9 = "SELECT * FROM personaggi  WHERE IDutente=?" ;
    $Result9 = query_parametrizzata($db, $MySql9, [$IDutente]);
    $res9 = mysqli_fetch_array($Result9);
    $newout = [
      "nome" => 'Oggetto non valido' ,
      "descrizione" => '' ,
      "descrizione1" => '' ,
      "descrizione2" => '' ,
      "descrizione3" => '' ,
      "descrizione4" => '' ,
      "descrizione5" => '' ,
      "deltasan" => 0 ,
      "deltamiti" => 0 ,
      "deltapf" => 0,
      "newsan" => $res9['Sanita'],
      "newmiti" => $res9['Miti'],
      "newpf" => $res9['PF'],
      "domanda" => '',
      "r1" => '',
      "r2" => '',
      "rispsan" => 0,
      "rispmiti" => 0,
      "risppf" => 0,
      "richiesta" => '',
      "password" => '',
      "passwdok" => ''
    ];
    $output = json_encode($newout);
    echo $output;
  }
} else {
    header("HTTP/1.1 401 Unauthorized");

    /*
    $sent= [
      'IDutente' => $_GET['IDutente'],
      'IDprofessione' => $_GET['IDprofessione'],
      'scan' => $_GET['scan']
    ];
    $output = json_encode($sent);
    echo $output;
    */
}
?>
