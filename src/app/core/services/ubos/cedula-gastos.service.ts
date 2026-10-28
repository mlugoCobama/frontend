import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

import {
  CedulaGastosResponse,
  GuardarCedulaGastosPayload,
  UnidadOperativa,
} from '../../../core/models/ubos/cedula-gastos';

const token = localStorage.getItem('token');

const headers = new HttpHeaders({
  'Authorization': `Bearer ${token}`
});

@Injectable({
  providedIn: 'root'
})
export class CedulaGastosService {

  constructor(private http: HttpClient) { }

  private readonly baseUrl = environment.apiUrl + 'ubo';
  
  /*
   * Recupera todos los datos de biometricos
   * @returns colección de datos de biometricos
  public getAll(): Observable<any> {
    return this.http.get(environment.apiUrl + 'ubo/periodos/cedula-gastos?unidad_operativa_id=1&anio=2026&mes=9', {headers});
  } 
  */
  obtenerUnidadesOperativas(giroId: number = 1): Observable<UnidadOperativa[]> {
    const params = new HttpParams()
      .set('giro_id', giroId)
      .set('activo', 1);
    return this.http.get<UnidadOperativa[]>(
      `${this.baseUrl}/catalogos/unidades-operativas`,
      { params }
    );
  }

  obtenerCedulaGastos(
    unidadOperativaId: number,
    anio: number,
    mes: number
  ): Observable<CedulaGastosResponse> {
    const params = new HttpParams()
      .set('unidad_operativa_id', unidadOperativaId)
      .set('anio', anio)
      .set('mes', mes);

    return this.http.get<CedulaGastosResponse>(
      `${this.baseUrl}/periodos/cedula-gastos`,
      { params }
    );
  }

  guardarCedulaGastos(
    periodoId: number,
    payload: GuardarCedulaGastosPayload
  ): Observable<{ message: string; cedula_gastos: CedulaGastosResponse }> {
    return this.http.put<{ message: string; cedula_gastos: CedulaGastosResponse }>(
      `${this.baseUrl}/periodos/${periodoId}/cedula-gastos`,
      payload
    );
  }

}
