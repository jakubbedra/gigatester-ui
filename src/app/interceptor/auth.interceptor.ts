import { Injectable } from '@angular/core';
import { HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../service/auth.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {

  private redirecting = false;

  constructor(private authService: AuthService, private router: Router) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const token = this.authService.getToken();
    if (token) {
      req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
    }
    return next.handle(req).pipe(
      catchError(err => {
        // A rejected login/registration is a 401 too, but that is just a wrong password, not an expired session.
        const isAuthCall = req.url.includes('/api/v1/auth/');
        if (err instanceof HttpErrorResponse && err.status === 401 && token && !isAuthCall) {
          this.sessionExpired();
        }
        return throwError(() => err);
      })
    );
  }

  private sessionExpired() {
    if (this.redirecting) return;
    this.redirecting = true;
    const returnUrl = this.router.url;
    this.authService.logout();
    this.router.navigate(['/login'], { queryParams: { expired: '1', returnUrl } })
      .finally(() => this.redirecting = false);
  }
}
