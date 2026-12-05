import { HttpClient, HttpHeaders } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';


export interface Setup2FAResponse {
  qr_url: string;
  message: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class AdminTwoFactorService {

  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}2fa`;

  generarSecreto(externalUserId: number, accountLabel: string, fieldAccess = ''): Observable<Setup2FAResponse> {
    return this.http.post<Setup2FAResponse>(`${this.apiUrl}/setup/user`, {
      external_user_id: externalUserId,
      account_label: accountLabel,
      fieldAccess : fieldAccess
    });
  }

  confirmarActivacion(externalUserId: number, code: string): Observable<{ message: string }> {

    const headers = code
        ? new HttpHeaders({ 'X-2FA-Code': code })
        : new HttpHeaders();

    return this.http.post<{ message: string }>(`${this.apiUrl}/confirm`, {
      external_user_id: externalUserId,
      code
    }, {headers});
  }

  reiniciarUsuario(externalUserId: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/${externalUserId}`);
  }
}
