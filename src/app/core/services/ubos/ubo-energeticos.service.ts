import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ComparativoUboResponse, DrillDownUboResponse, SabanaAnualUboResponse, TipoComparativoUbo, UnidadOperativa } from '../../models/ubos/ubo-energeticos';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root'
})
export class UboEnergeticosService {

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

  obtenerComparativoPlanta(
    unidadOperativaId: number,
    anio: number,
    mes: number,
    tipo: TipoComparativoUbo = 'MES_ANTERIOR',
    recalcular: boolean = false
  ): Observable<ComparativoUboResponse> {
    let params = new HttpParams()
      .set('anio', anio)
      .set('mes', mes)
      .set('tipo', tipo);

    if (recalcular) {
      params = params.set('recalcular', 1);
    }

    return this.http.get<ComparativoUboResponse>(
      `${this.baseUrl}/reportes/comparativo/${unidadOperativaId}`,
      { params }
    );
  }

  recalcularUboPlanta(
    unidadOperativaId: number,
    anio: number,
    mes: number,
    tipo: TipoComparativoUbo = 'MES_ANTERIOR'
  ): Observable<{ message: string; comparativo: ComparativoUboResponse }> {
    return this.http.post<{ message: string; comparativo: ComparativoUboResponse }>(
      `${this.baseUrl}/reportes/recalcular/${unidadOperativaId}`,
      { anio, mes, tipo }
    );
  }

  obtenerSabanaAnualPlanta(
    unidadOperativaId: number,
    anio: number,
    recalcular: boolean = false
  ): Observable<SabanaAnualUboResponse> {
    let params = new HttpParams().set('anio', anio);
    if (recalcular) {
      params = params.set('recalcular', 1);
    }

    return this.http.get<SabanaAnualUboResponse>(
      `${this.baseUrl}/reportes/sabana-anual/${unidadOperativaId}`,
      { params }
    );
  }

  obtenerDrillDownRubro(
    unidadOperativaId: number,
    rubroId: number,
    anio: number,
    mes: number
  ): Observable<DrillDownUboResponse> {
    const params = new HttpParams()
      .set('anio', anio)
      .set('mes', mes);

    return this.http.get<DrillDownUboResponse>(
      `${this.baseUrl}/reportes/drill-down/${unidadOperativaId}/${rubroId}`,
      { params }
    );
  }
}
