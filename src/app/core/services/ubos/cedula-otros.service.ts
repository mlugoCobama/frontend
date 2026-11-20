import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { CedulaOtrosResponse, GuardarCedulaOtrosPayload, UnidadOperativa } from '../../models/ubos/cedula-otros';

@Injectable({
  providedIn: 'root'
})
export class CedulaOtrosService {

  // URL base de los endpoints UBO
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

  obtenerCedulaOtros(
    unidadOperativaId: number,
    anio: number,
    mes: number
  ): Observable<CedulaOtrosResponse> {
    const params = new HttpParams()
      .set('unidad_operativa_id', unidadOperativaId)
      .set('anio', anio)
      .set('mes', mes);

    return this.http.get<CedulaOtrosResponse>(
      `${this.baseUrl}/periodos/cedula-otros`,
      { params }
    );
  }

  guardarCedulaOtros(
    periodoId: number,
    payload: GuardarCedulaOtrosPayload
  ): Observable<{ message: string; cedula_otros: CedulaOtrosResponse }> {
    return this.http.put<{ message: string; cedula_otros: CedulaOtrosResponse }>(
      `${this.baseUrl}/periodos/${periodoId}/cedula-otros`,
      payload
    );
  }

  sincronizarDesdeCedulas(
    periodoId: number
  ): Observable<{ message: string; cedula_otros: CedulaOtrosResponse }> {
    return this.http.post<{ message: string; cedula_otros: CedulaOtrosResponse }>(
      `${this.baseUrl}/periodos/${periodoId}/cedula-otros/sincronizar`,
      {}
    );
  }
}
