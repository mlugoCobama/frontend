import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { DashboardDireccionResponse } from '../../models/ubos/reporte-ener';
import { environment } from 'src/environments/environment';
import { DrillDownUboResponse } from '../../models/ubos/ubo-energeticos';

@Injectable({
  providedIn: 'root'
})
export class ReporteEnerService {

    // URL base de los endpoints UBO
    private readonly baseUrl = environment.apiUrl + 'ubo';

  constructor(private readonly http: HttpClient) {}

  obtenerDashboardDireccion(
    anio: number,
    mes: number,
    unidadOperativaId: number | null = null,
    tipoComparativo: 'MES_ANTERIOR' | 'ANIO_ANTERIOR' = 'MES_ANTERIOR',
    giroId: number = 1
  ): Observable<DashboardDireccionResponse> {
    let params = new HttpParams()
      .set('giro_id', giroId)
      .set('anio', anio)
      .set('mes', mes)
      .set('tipo_comparativo', tipoComparativo);

    if (unidadOperativaId && unidadOperativaId > 0) {
      params = params.set('unidad_operativa_id', unidadOperativaId);
    }

    return this.http.get<DashboardDireccionResponse>(
      `${this.baseUrl}/reportes/dashboard-direccion`,
      { params }
    );
  }

  obtenerDrillDownRubro(
    unidadOperativaId: number,
    rubroId: number,
    anio: number,
    mes: number
  ): Observable<DrillDownUboResponse> {
    const params = new HttpParams().set('anio', anio).set('mes', mes);
    return this.http.get<DrillDownUboResponse>(
      `${this.baseUrl}/reportes/drill-down/${unidadOperativaId}/${rubroId}`,
      { params }
    );
  }

}
