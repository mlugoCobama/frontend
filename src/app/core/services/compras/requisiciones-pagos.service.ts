import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { environment } from 'src/environments/environment';
import { Observable } from 'rxjs';
import { TipoGerenciaAutorizacion } from 'src/app/core/models/compras/requisicion-pago';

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

  public getCortes(empresa?: string | number): Observable<any> {
    let params = new HttpParams();
    if (empresa !== undefined && empresa !== null && empresa !== '') {
      params = params.set('empresa', String(empresa));
    }
    return this.http.get(`${this.baseUrl}/cortes`, { params });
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
   * Registra una nueva solicitud de pago con archivos PDF/XML
   * (POST /compras/RequisicionesPagos/solicitud-pago).
   */
  public storeSolicitudPago(entrada: any): Observable<any> {
    const { factura_pdf, factura_xml, ...datos } = entrada;

    const formData = new FormData();
    formData.append('data', JSON.stringify(datos));

    if (factura_pdf instanceof File) {
      formData.append('factura_pdf', factura_pdf, factura_pdf.name);
    }

    if (factura_xml instanceof File) {
      formData.append('factura_xml', factura_xml, factura_xml.name);
    }

    return this.http.post(`${this.baseUrl}/solicitud-pago`, formData);
  }

  /**
   * Rechaza/cancela una obligación de pago (POST /compras/RequisicionesPagos/{id}/rechazar).
   */
  public rechazarPago(id: number | string, observaciones: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/${id}/rechazar`, { observaciones });
  }

  /**
   * Autoriza un corte de pago como Gerencia Administrativa o Gerencia General con código 2FA
   * (POST /compras/RequisicionesPagos/{id}/autorizar).
   */
  public autorizarCorte(
    id: number | string,
    gerencia: TipoGerenciaAutorizacion,
    otpCode?: string
  ): Observable<any> {
    const headers = otpCode
      ? new HttpHeaders({ 'X-2FA-Code': otpCode })
      : new HttpHeaders();

    return this.http.post(
      `${this.baseUrl}/${id}/autorizar`,
      { gerencia },
      { headers }
    );
  }

  /**
   * Devuelve una partida de un corte autorizado a pagos pendientes (EN_ESPERA)
   * (POST /compras/RequisicionesPagos/{id}/devolver-partida).
   */
  public devolverPartida(
    corteId: number | string,
    detalleId: number,
    observaciones: string
  ): Observable<any> {
    return this.http.post(`${this.baseUrl}/${corteId}/devolver-partida`, {
      detalle_id: detalleId,
      observaciones
    });
  }

  /**
   * Envía a pago un corte autorizado con comentarios de Tesorería (pasa a ENVIADO A PAGO)
   * (POST /compras/RequisicionesPagos/{id}/enviar-pago).
   */
  public enviarAPago(
    corteId: number | string,
    observacionesTesoreria: string | null
  ): Observable<any> {
    return this.http.post(`${this.baseUrl}/${corteId}/enviar-pago`, {
      observaciones_tesoreria: observacionesTesoreria
    });
  }

  /**
   * Registra como pagada una partida individual de un corte ENVIADO A PAGO
   * (POST /compras/RequisicionesPagos/{id}/registrar-pago-partida).
   */
  public registrarPagoPartida(
    corteId: number | string,
    detalleId: number,
    referenciaBancaria?: string | null
  ): Observable<any> {
    return this.http.post(`${this.baseUrl}/${corteId}/registrar-pago-partida`, {
      detalle_id: detalleId,
      referencia_bancaria: referenciaBancaria || null
    });
  }

  /**
   * Marca todas las partidas activas restantes de un corte ENVIADO A PAGO como pagadas
   * (POST /compras/RequisicionesPagos/{id}/aplicar-pago).
   */
  public aplicarPago(
    corteId: number | string,
    observacionesTesoreria: string | null = null
  ): Observable<any> {
    return this.http.post(`${this.baseUrl}/${corteId}/aplicar-pago`, {
      observaciones_tesoreria: observacionesTesoreria
    });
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
