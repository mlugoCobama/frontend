import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, switchMap } from 'rxjs';
import { FilaBalanza, SincronizarBalanzaResponse, UnidadOperativa } from '../../models/ubos/poliza-comprobacion';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root'
})
export class PolizaComprobacionService {

  // URL base de los endpoints UBO
  private readonly baseUrl = environment.apiUrl + 'ubo';

  // Ajusta aquí la ruta del endpoint que creaste en el backend que devuelve el JSON de la balanza desde BD
  private readonly endpointBalanzaBdUrl = '/api/contabilidad/balanza';

  constructor(private readonly http: HttpClient) {}

  obtenerUnidadesOperativas(giroId: number = 1): Observable<UnidadOperativa[]> {
    const params = new HttpParams().set('giro_id', giroId).set('activo', 1);
    return this.http.get<UnidadOperativa[]>(
      `${this.baseUrl}/catalogos/unidades-operativas`,
      { params }
    );
  }

  /**
   * Consulta la balanza ya sincronizada y guardada en UBOS para la Planta + Año + Mes
   */
  consultarBalanzaGuardada(
    unidadOperativaId: number,
    anio: number,
    mes: number
  ): Observable<SincronizarBalanzaResponse> {
    const params = new HttpParams()
      .set('unidad_operativa_id', unidadOperativaId)
      .set('anio', anio)
      .set('mes', mes);

    return this.http.get<SincronizarBalanzaResponse>(
      `${this.baseUrl}/periodos/balanza`,
      { params }
    );
  }

  /**
   * Ejecuta en el backend la consulta a A3 (`a3web.co_com_balanza_comprobacion` si la entidad
   * tiene configurado el campo `consolidado` en BD, o `a3web.co_rep_balanza_comprobacion` en caso contrario),
   * importa las cuentas en UBOS, actualiza C-Costos, C-Gastos y C-Ingresos,
   * recalcula la cascada UBO y devuelve la balanza lista para mostrar en pantalla.
   */
  sincronizarDesdeA3(
    unidadOperativaId: number,
    codigo: string,
    anio: number,
    mes: number,
    empresaId?: number
  ): Observable<SincronizarBalanzaResponse> {
    return this.http.post<SincronizarBalanzaResponse>(
      `${this.baseUrl}/periodos/sincronizar-balanza`,
      {
        unidad_operativa_id: unidadOperativaId,
        codigo,
        empresa_id: empresaId,
        anio,
        mes,
      }
    );
  }
}
