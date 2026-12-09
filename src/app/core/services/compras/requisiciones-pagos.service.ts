import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from 'src/environments/environment';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class RequisicionesPagosService {
  private readonly baseUrl = `${environment.apiUrl}compras/RequisicionesPagos`;

  constructor(private http: HttpClient) { }

  /**
   * Lista las requisiciones de pago (GET /compras/RequisicionesPagos).
   * Permite filtrar opcionalmente por empresa.
   */
  public getAll(empresa?: string | number): Observable<any> {
    let params = new HttpParams();
    if (empresa !== undefined && empresa !== null && empresa !== '') {
      params = params.set('empresa', String(empresa));
    }
    return this.http.get(this.baseUrl, { params });
  }

  public getCortes(): Observable<any> {
    return this.http.get(`${this.baseUrl}/cortes`);
  }

  /**
   * Obtiene el detalle de una requisición de pago por ID (GET /compras/RequisicionesPagos/{id}).
   */
  public getById(id: number | string): Observable<any> {
    return this.http.get(`${this.baseUrl}/${id}`);
  }

  /**
   * Guarda una nueva requisición de pago (POST /compras/RequisicionesPagos).
   */
  public create(data: any): Observable<any> {
    return this.http.post(this.baseUrl, data);
  }

  /**
   * Actualiza una requisición de pago existente (PUT /compras/RequisicionesPagos/{id}).
   */
  public update(id: number | string, data: any): Observable<any> {
    return this.http.put(`${this.baseUrl}/${id}`, data);
  }

  /**
   * Elimina una requisición de pago por ID (DELETE /compras/RequisicionesPagos/{id}).
   */
  public delete(id: number | string): Observable<any> {
    return this.http.delete(`${this.baseUrl}/${id}`);
  }
}
