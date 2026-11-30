import { Injectable } from '@angular/core';
import { User } from './global';
import { HttpClient } from '@angular/common/http';
import { takeUntil } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class UserService {

  constructor(public http: HttpClient, public user: User) { }

  login(email: string, password: string) {
    return this.http.post<any>('https://www.roma-by-night.it/Castello/wsPHPapp/login.php', {
      email: email,
      password: password
    }).pipe(takeUntil(this.user.sessioneTerminata));
  }

  scanoggetto(barcode: string) {
    return this.http.get<any>('https://www.roma-by-night.it/Castello/wsPHPapp/scanoggetti.php?IDutente=' + this.user.IDutente + '&scan=' + barcode).pipe(takeUntil(this.user.sessioneTerminata));
  }

  scanmagia(barcode: string) {
    return this.http.get<any>('https://www.roma-by-night.it/Castello/wsPHPapp/scanmagia.php?IDutente=' + this.user.IDutente + '&scan=' + barcode).pipe(takeUntil(this.user.sessioneTerminata));
  }

  usamagia(barcode: string) {
    return this.http.get<any>('https://www.roma-by-night.it/Castello/wsPHPapp/usamagia.php?IDutente=' + this.user.IDutente + '&scan=' + barcode).pipe(takeUntil(this.user.sessioneTerminata));
  }

  scanlist() {
    return this.http.get<any>('https://www.roma-by-night.it/Castello/wsPHPapp/getscanlist.php?IDutente=' + this.user.IDutente ).pipe(takeUntil(this.user.sessioneTerminata));
  }

  getuser() {
    return this.http.get<any>('https://www.roma-by-night.it/Castello/wsPHPapp/getusr.php?IDutente=' + this.user.IDutente ).pipe(takeUntil(this.user.sessioneTerminata));
  }

  risposta(risp: number, IDoggetto: string) {
    return this.http.get<any>('https://www.roma-by-night.it/Castello/wsPHPapp/risposta.php?IDutente=' + this.user.IDutente + '&Risposta=' + risp + '&IDoggetto=' + IDoggetto).pipe(takeUntil(this.user.sessioneTerminata));
  }
  risposta2(risp: number, IDoggetto: string) {
    return this.http.get<any>('https://www.roma-by-night.it/Castello/wsPHPapp/risposta2.php?IDutente=' + this.user.IDutente + '&Risposta=' + risp + '&IDoggetto=' + IDoggetto).pipe(takeUntil(this.user.sessioneTerminata));
  }

}
