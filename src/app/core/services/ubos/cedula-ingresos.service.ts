import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  CedulaIngresosResponse,
  GuardarCedulaIngresosPayload,
  UnidadOperativa,
} from '../../../core/models/ubos/cedula-ingresos';
import { environment } from 'src/environments/environment';

const token = localStorage.getItem('token');

const headers = new HttpHeaders({
  'Authorization': `Bearer ${token}`
});

@Injectable({
  providedIn: 'root'
})
export class CedulaIngresosService {

  // Ajusta la URL base según tu environment (ej. environment.apiUrl + '/ubo')
  private readonly baseUrl = environment.apiUrl + 'ubo';

  constructor(private readonly http: HttpClient) {}

  obtenerUnidadesOperativas(giroId: number = 1): Observable<UnidadOperativa[]> {
    const params = new HttpParams()
      .set('giro_id', giroId)
      .set('activo', 1);
    return this.http.get<UnidadOperativa[]>(
      `${this.baseUrl}/catalogos/unidades-operativas`,
      { params }
    );
  }

  obtenerCedulaIngresos(
    unidadOperativaId: number,
    anio: number,
    mes: number
  ): Observable<CedulaIngresosResponse> {
    const params = new HttpParams()
      .set('unidad_operativa_id', unidadOperativaId)
      .set('anio', anio)
      .set('mes', mes);

    return this.http.get<CedulaIngresosResponse>(
      `${this.baseUrl}/periodos/cedula-ingresos`,
      { params }
    );
  }

  guardarCedulaIngresos(
    periodoId: number,
    payload: GuardarCedulaIngresosPayload
  ): Observable<{ message: string; cedula_ingresos: CedulaIngresosResponse }> {
    return this.http.put<{ message: string; cedula_ingresos: CedulaIngresosResponse }>(
      `${this.baseUrl}/periodos/${periodoId}/cedula-ingresos`,
      payload
    );
  }
}
