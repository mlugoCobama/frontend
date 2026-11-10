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
   * Envía directamente el arreglo JSON de movimientos al proceso de importación y cálculo UBO
   */
  sincronizarDesdeA3(
    unidadOperativaId: number,
    codigo: number,
    anio: number,
    mes: number,
    empresaId?: number
  ): Observable<SincronizarBalanzaResponse> {

    console.log(unidadOperativaId);
    console.log(codigo);
    console.log(anio);
    console.log(mes);
    console.log(empresaId);
    

    return this.http.post<SincronizarBalanzaResponse>(
      `${this.baseUrl}/periodos/sincronizar-balanza`,
      {
        unidad_operativa_id: unidadOperativaId,
        codigo: codigo,
        empresa_id: empresaId,
        anio: anio,
        mes: mes,
      }
    );
  }
}
