import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { CedulaCostoResponse, GuardarCedulaCostoPayload, ProveedorGas, UnidadOperativa } from '../../models/ubos/cedula-costo';

@Injectable({
  providedIn: 'root'
})
export class CedulaCostoService {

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

  obtenerProveedoresGas(giroId: number = 1): Observable<ProveedorGas[]> {
    const params = new HttpParams()
      .set('giro_id', giroId)
      .set('activo', 1);
    return this.http.get<ProveedorGas[]>(
      `${this.baseUrl}/catalogos/proveedores-gas`,
      { params }
    );
  }

  obtenerCedulaCosto(
    unidadOperativaId: number,
    anio: number,
    mes: number
  ): Observable<CedulaCostoResponse> {
    const params = new HttpParams()
      .set('unidad_operativa_id', unidadOperativaId)
      .set('anio', anio)
      .set('mes', mes);

    return this.http.get<CedulaCostoResponse>(
      `${this.baseUrl}/periodos/cedula-costo`,
      { params }
    );
  }

  guardarCedulaCosto(
    periodoId: number,
    payload: GuardarCedulaCostoPayload
  ): Observable<{ message: string; cedula_costo: CedulaCostoResponse }> {
    return this.http.put<{ message: string; cedula_costo: CedulaCostoResponse }>(
      `${this.baseUrl}/periodos/${periodoId}/cedula-costo`,
      payload
    );
  }

}
