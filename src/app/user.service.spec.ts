import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { vi } from 'vitest';

import { UserService } from './user.service';
import { User } from './global';

describe('UserService', () => {
  let service: UserService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), User],
    });
    service = TestBed.inject(UserService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('cancels pending session requests and permits requests in the next session', () => {
    const user = TestBed.inject(User);
    const http = TestBed.inject(HttpTestingController);
    user.IDutente = 42;
    const received = vi.fn();
    const completed = vi.fn();
    const requests = [
      service.login('player', 'password'),
      service.scanoggetto('O1'),
      service.scanmagia('M1'),
      service.usamagia('M1'),
      service.scanlist(),
      service.getuser(),
      service.risposta(1, 'O1'),
      service.risposta2(0, 'O1'),
    ];
    requests.forEach((request) => request.subscribe({ next: received, complete: completed }));
    const pending = http.match(() => true);
    expect(pending).toHaveLength(requests.length);

    user.reset();

    expect(pending.every((request) => request.cancelled)).toBe(true);
    expect(completed).toHaveBeenCalledTimes(requests.length);
    expect(received).not.toHaveBeenCalled();
    user.IDutente = 43;
    service.getuser().subscribe(received);
    http.expectOne((request) => request.url.includes('getusr.php?IDutente=43')).flush({ PF: 2 });
    expect(received).toHaveBeenCalledWith({ PF: 2 });
    http.verify();
  });
});
