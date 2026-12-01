import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  CatalogoInterciasResponse,
  CatInterciaAliasItem,
  CatInterciaEmpresaItem,
  CatInterciaTipoCuentaItem,
  GiroOption,
  GrupoNegocioIntercia,
  ResumenInterciasResponse,
  TipoCuentaIntercia,
  UnidadOperativaOption,
} from '../../models/ubos/portal-intercias';
import { environment } from 'src/environments/environment';

export interface FiltrosInterciasQuery {
  anio: number;
  mes: number;
  giro_id?: number | null;
  unidad_operativa_id?: number | null;
  intercia_empresa_id?: number | null;
  tipo_cuenta?: string | null;
  solo_tipo_cta?: boolean;
  incluir_misma_empresa?: boolean;
  ocultar_sin_movimiento?: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class PortalInterciasService {
    private readonly baseUrl = environment.apiUrl + 'ubo';

  constructor(private readonly http: HttpClient) {}

  obtenerGiros(): Observable<GiroOption[]> {
    const params = new HttpParams().set('activo', 1);
    return this.http.get<GiroOption[]>(`${this.baseUrl}/catalogos/giros`, { params });
  }

  obtenerUnidadesOperativas(giroId?: number | null): Observable<UnidadOperativaOption[]> {
    let params = new HttpParams().set('activo', 1);
    if (giroId && giroId > 0) {
      params = params.set('giro_id', giroId);
    }
    return this.http.get<UnidadOperativaOption[]>(
      `${this.baseUrl}/catalogos/unidades-operativas`,
      { params }
    );
  }

  obtenerResumen(filtros: FiltrosInterciasQuery): Observable<ResumenInterciasResponse> {
    let params = new HttpParams()
      .set('anio', filtros.anio)
      .set('mes', filtros.mes)
      .set('solo_tipo_cta', filtros.solo_tipo_cta ? 1 : 0)
      .set('incluir_misma_empresa', filtros.incluir_misma_empresa ? 1 : 0)
      .set('ocultar_sin_movimiento', filtros.ocultar_sin_movimiento ? 1 : 0);

    if (filtros.giro_id && filtros.giro_id > 0) {
      params = params.set('giro_id', filtros.giro_id);
    }
    if (filtros.unidad_operativa_id && filtros.unidad_operativa_id > 0) {
      params = params.set('unidad_operativa_id', filtros.unidad_operativa_id);
    }
    if (filtros.intercia_empresa_id && filtros.intercia_empresa_id > 0) {
      params = params.set('intercia_empresa_id', filtros.intercia_empresa_id);
    }
    if (filtros.tipo_cuenta) {
      params = params.set('tipo_cuenta', filtros.tipo_cuenta);
    }

    return this.http.get<ResumenInterciasResponse>(
      `${this.baseUrl}/intercias/resumen`,
      { params }
    );
  }

  analizarBalanzasCsv(
    archivos: File[],
    opciones: {
      solo_tipo_cta: boolean;
      incluir_misma_empresa: boolean;
      ocultar_sin_movimiento: boolean;
      tipo_cuenta?: string | null;
    }
  ): Observable<ResumenInterciasResponse> {
    const formData = new FormData();
    for (const file of archivos) {
      formData.append('archivos[]', file, file.name);
    }
    formData.append('solo_tipo_cta', opciones.solo_tipo_cta ? '1' : '0');
    formData.append('incluir_misma_empresa', opciones.incluir_misma_empresa ? '1' : '0');
    formData.append('ocultar_sin_movimiento', opciones.ocultar_sin_movimiento ? '1' : '0');
    if (opciones.tipo_cuenta) {
      formData.append('tipo_cuenta', opciones.tipo_cuenta);
    }

    return this.http.post<ResumenInterciasResponse>(
      `${this.baseUrl}/intercias/analizar-csv`,
      formData
    );
  }

  obtenerCatalogo(): Observable<CatalogoInterciasResponse> {
    return this.http.get<CatalogoInterciasResponse>(`${this.baseUrl}/intercias/catalogo`);
  }

  crearEmpresa(payload: {
    nombre_canonico: string;
    grupo_negocio: GrupoNegocioIntercia;
    alias_inicial?: string;
  }): Observable<CatInterciaEmpresaItem> {
    return this.http.post<CatInterciaEmpresaItem>(
      `${this.baseUrl}/intercias/catalogo/empresas`,
      payload
    );
  }

  eliminarEmpresa(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(
      `${this.baseUrl}/intercias/catalogo/empresas/${id}`
    );
  }

  crearAlias(payload: {
    intercia_empresa_id: number;
    nombre_alias: string;
    solo_prefijo_cuenta?: string;
  }): Observable<CatInterciaAliasItem> {
    return this.http.post<CatInterciaAliasItem>(
      `${this.baseUrl}/intercias/catalogo/alias`,
      payload
    );
  }

  eliminarAlias(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(
      `${this.baseUrl}/intercias/catalogo/alias/${id}`
    );
  }

  guardarTipoCuenta(payload: {
    prefijo_cuenta: string;
    tipo_cuenta: TipoCuentaIntercia;
  }): Observable<CatInterciaTipoCuentaItem> {
    return this.http.post<CatInterciaTipoCuentaItem>(
      `${this.baseUrl}/intercias/catalogo/tipos-cuenta`,
      payload
    );
  }

  eliminarTipoCuenta(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(
      `${this.baseUrl}/intercias/catalogo/tipos-cuenta/${id}`
    );
  }

  importarCatalogoCsv(archivo: File): Observable<{
    message: string;
    resumen: {
      tipos_cuenta_procesados: number;
      empresas_creadas: number;
      alias_procesados: number;
    };
  }> {
    const formData = new FormData();
    formData.append('archivo_csv', archivo, archivo.name);
    return this.http.post<{
      message: string;
      resumen: {
        tipos_cuenta_procesados: number;
        empresas_creadas: number;
        alias_procesados: number;
      };
    }>(`${this.baseUrl}/intercias/catalogo/importar-csv`, formData);
  }
}
