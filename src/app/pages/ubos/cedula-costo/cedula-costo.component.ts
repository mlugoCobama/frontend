import { Component } from '@angular/core';
import { CedulaCostoResponse, EmbarqueCompraRow, GuardarCedulaCostoPayload, GuardarEmbarqueCompraItem, ProveedorGas, SeccionCompraClave, SeccionCompraData, UnidadOperativa } from 'src/app/core/models/ubos/cedula-costo';
import { CedulaCostoService } from 'src/app/core/services/ubos/cedula-costo.service';

@Component({
  selector: 'app-cedula-costo',
  templateUrl: './cedula-costo.component.html',
  styleUrl: './cedula-costo.component.css'
})
export class CedulaCostoComponent {

  unidadesOperativas: UnidadOperativa[] = [];
  proveedoresCatalogo: ProveedorGas[] = [];
  unidadSeleccionadaId: number = 1;
  anioSeleccionado: number = new Date().getFullYear();
  mesSeleccionado: number = 1;

  readonly meses = [
    { valor: 1, nombre: 'ENERO' },
    { valor: 2, nombre: 'FEBRERO' },
    { valor: 3, nombre: 'MARZO' },
    { valor: 4, nombre: 'ABRIL' },
    { valor: 5, nombre: 'MAYO' },
    { valor: 6, nombre: 'JUNIO' },
    { valor: 7, nombre: 'JULIO' },
    { valor: 8, nombre: 'AGOSTO' },
    { valor: 9, nombre: 'SEPTIEMBRE' },
    { valor: 10, nombre: 'OCTUBRE' },
    { valor: 11, nombre: 'NOVIEMBRE' },
    { valor: 12, nombre: 'DICIEMBRE' },
  ];

  cedula?: CedulaCostoResponse;
  cargando: boolean = false;
  guardando: boolean = false;
  hayCambiosSinGuardar: boolean = false;
  mensajeExito: string = '';
  mensajeError: string = '';

  constructor(private readonly costoService: CedulaCostoService) {}

  ngOnInit(): void {
    this.cargarCatalogoPlantas();
  }

  cargarCatalogoPlantas(): void {
    this.costoService.obtenerUnidadesOperativas(1).subscribe({
      next: (plantas) => {
        this.unidadesOperativas = plantas;
        if (plantas.length > 0 && !this.unidadSeleccionadaId) {
          this.unidadSeleccionadaId = plantas[0].id;
        }
        this.consultarCedula();
      },
      error: () => {
        this.consultarCedula();
      },
    });
  }

  get nombreMesActual(): string {
    return (
      this.meses.find((m) => m.valor === Number(this.mesSeleccionado))?.nombre ??
      ''
    );
  }

  get etiquetaVolumen(): string {
    return this.cedula?.unidad_operativa?.unidad_medida || 'LT';
  }

  get proveedoresInvalleSoni(): ProveedorGas[] {
    return this.proveedoresCatalogo.filter(
      (p) => p.tipo_compra === 'INVALLE_SONI'
    );
  }

  get proveedoresTerceros(): ProveedorGas[] {
    return this.proveedoresCatalogo.filter(
      (p) => p.tipo_compra !== 'INVALLE_SONI'
    );
  }

  consultarCedula(): void {
    if (!this.unidadSeleccionadaId || !this.anioSeleccionado || !this.mesSeleccionado) {
      return;
    }

    this.cargando = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    this.costoService
      .obtenerCedulaCosto(
        Number(this.unidadSeleccionadaId),
        Number(this.anioSeleccionado),
        Number(this.mesSeleccionado)
      )
      .subscribe({
        next: (resp) => {
          this.cedula = resp;
          this.proveedoresCatalogo = resp.catalogo_proveedores || [];
          this.asegurarRenglonesIniciales();
          this.hayCambiosSinGuardar = false;
          this.cargando = false;
        },
        error: (err) => {
          this.cargando = false;
          this.mensajeError =
            err?.error?.message || 'Error al consultar la Cédula de Costo de Ventas.';
        },
      });
  }

  /**
   * Si alguna sección principal viene vacía al abrir un periodo nuevo,
   * agrega un renglón en blanco listo para captura inmediata.
   */
  private asegurarRenglonesIniciales(): void {
    if (!this.cedula) {
      return;
    }
    const sec = this.cedula.secciones_compras;
    if (sec.compras_invalle_soni.renglones.length === 0) {
      this.agregarRenglon('COMPRAS_INVALLE_SONI', false);
    }
    if (sec.compras_terceros.renglones.length === 0) {
      this.agregarRenglon('COMPRAS_TERCEROS', false);
    }
  }

  agregarRenglon(seccion: SeccionCompraClave, marcarCambio: boolean = true): void {
    const secObj = this.obtenerSeccionData(seccion);
    if (!secObj) {
      return;
    }

    let proveedorDefault: number | null = null;
    let descDefault = '';

    if (seccion === 'COMPRAS_INVALLE_SONI' && this.proveedoresInvalleSoni.length > 0) {
      proveedorDefault = this.proveedoresInvalleSoni[0].id;
      descDefault = `${this.proveedoresInvalleSoni[0].nombre} `;
    } else if (seccion === 'COMPRAS_TERCEROS' && this.proveedoresTerceros.length > 0) {
      proveedorDefault = this.proveedoresTerceros[0].id;
      descDefault = this.proveedoresTerceros[0].nombre;
    }

    secObj.renglones.push({
      proveedor_id: proveedorDefault,
      seccion,
      descripcion: descDefault,
      folio_embarque: null,
      precio_unitario: 0,
      flete: 0,
      margen: 0,
      sobre_precio: 0,
      total_pv: 0,
      volumen_kg_lt: 0,
      importe_pesos: 0,
      es_reverso_automatico: false,
    });

    if (marcarCambio) {
      this.hayCambiosSinGuardar = true;
    }
  }

  eliminarRenglon(seccion: SeccionCompraClave, index: number): void {
    const secObj = this.obtenerSeccionData(seccion);
    if (!secObj) {
      return;
    }
    const fila = secObj.renglones[index];
    if (fila?.es_reverso_automatico) {
      return;
    }
    secObj.renglones.splice(index, 1);
    this.recalcularEnVivo();
  }

  onCambioProveedor(fila: EmbarqueCompraRow): void {
    const prov = this.proveedoresCatalogo.find(
      (p) => p.id === Number(fila.proveedor_id)
    );
    if (prov && (!fila.descripcion || fila.descripcion.trim() === '')) {
      fila.descripcion = prov.nombre;
    }
    this.recalcularEnVivo();
  }

  /**
   * Al cambiar Tarifa Base (LT/KG), Flete, Margen, Sobre-Precio o Volumen (LTS/KGS):
   * Calcula TOTAL PV = Precio Unitario + Flete + Margen + Sobre-Precio
   * y si Volumen != 0 y TOTAL PV != 0, actualiza IMPORTE = TOTAL PV * Volumen.
   */
  onCambioTarifaOVolumen(fila: EmbarqueCompraRow): void {
    fila.precio_unitario = Number(fila.precio_unitario) || 0;
    fila.flete = Number(fila.flete) || 0;
    fila.margen = Number(fila.margen) || 0;
    fila.sobre_precio = Number(fila.sobre_precio) || 0;
    fila.volumen_kg_lt = Number(fila.volumen_kg_lt) || 0;

    fila.total_pv = this.redondear6(
      fila.precio_unitario + fila.flete + fila.margen + fila.sobre_precio
    );

    if (fila.volumen_kg_lt !== 0 && fila.total_pv !== 0) {
      fila.importe_pesos = this.redondear4(fila.total_pv * fila.volumen_kg_lt);
    }

    this.recalcularEnVivo();
  }

  /**
   * Para la sección NOTAS DE CRÉDITO / COMPRAS:
   * Columnas: ORIGEN (descripcion), LTS (volumen_kg_lt), DESC. (precio_unitario), IMPORTE (importe_pesos)
   */
  onCambioNotaCreditoCompra(fila: EmbarqueCompraRow): void {
    fila.volumen_kg_lt = Number(fila.volumen_kg_lt) || 0;
    fila.precio_unitario = Number(fila.precio_unitario) || 0;
    fila.total_pv = fila.precio_unitario;

    if (fila.volumen_kg_lt !== 0 && fila.precio_unitario !== 0) {
      fila.importe_pesos = this.redondear2(
        fila.volumen_kg_lt * fila.precio_unitario
      );
    }

    this.recalcularEnVivo();
  }

  /**
   * Permite editar directamente el Importe ($) (por ejemplo en OTROS AJUSTES o NOTA CREDITO TRAGAMEX).
   */
  onCambioImporteDirecto(fila: EmbarqueCompraRow): void {
    fila.importe_pesos = Number(fila.importe_pesos) || 0;
    this.recalcularEnVivo();
  }

  /**
   * Recalcula en vivo toda la hoja c-costos con las fórmulas exactas del Excel:
   * 1. Subtotales por sección y TOTAL COMPRAS (Rubro 13 UBO)
   * 2. Desglose por Proveedor (Rubros 45 al 50 UBO)
   * 3. Determinación del Costo de Venta UBO (Inv Inicial + Compras - Nota Crédito - Desctos 706 - Autoconsumo = Disponible - Inv Final = Costo de Venta)
   * 4. Validación contra Contabilidad (Cta 802 y Cta 706)
   * 5. Eficiencia Operativa vs Informe Diario y Diferencia (= Rto EFE)
   */
  recalcularEnVivo(): void {
    if (!this.cedula) {
      return;
    }

    this.hayCambiosSinGuardar = true;
    const sec = this.cedula.secciones_compras;

    // 1. Recalcular las 7 secciones de compras/embarques
    this.recalcularSubtotalSeccion(sec.compras_invalle_soni);
    this.recalcularSubtotalSeccion(sec.compras_terceros);
    this.recalcularSubtotalSeccion(sec.otros_ajustes);
    this.recalcularSubtotalSeccion(sec.nota_credito_tragamex);
    this.recalcularSubtotalSeccion(sec.compras_en_transito);
    this.recalcularSubtotalSeccion(sec.plan_en_contra);
    this.recalcularSubtotalSeccion(sec.notas_credito_compras);

    const totalComprasVol = this.redondear4(
      sec.compras_invalle_soni.subtotal.volumen_kg_lt +
        sec.compras_terceros.subtotal.volumen_kg_lt +
        sec.otros_ajustes.subtotal.volumen_kg_lt +
        sec.nota_credito_tragamex.subtotal.volumen_kg_lt +
        sec.compras_en_transito.subtotal.volumen_kg_lt
    );

    const totalComprasPesos = this.redondear4(
      sec.compras_invalle_soni.subtotal.importe_pesos +
        sec.compras_terceros.subtotal.importe_pesos +
        sec.otros_ajustes.subtotal.importe_pesos +
        sec.nota_credito_tragamex.subtotal.importe_pesos +
        sec.compras_en_transito.subtotal.importe_pesos
    );

    sec.total_compras = {
      volumen_kg_lt: totalComprasVol,
      importe_pesos: totalComprasPesos,
      unitario:
        totalComprasVol !== 0
          ? this.redondear6(totalComprasPesos / totalComprasVol)
          : 0,
    };

    // 2. Actualizar resumen por proveedor (Rubros 45..50)
    const todasLasFilas = [
      ...sec.compras_invalle_soni.renglones,
      ...sec.compras_terceros.renglones,
      ...sec.otros_ajustes.renglones,
      ...sec.nota_credito_tragamex.renglones,
      ...sec.compras_en_transito.renglones,
    ];

    for (const rp of this.cedula.resumen_por_proveedor) {
      let sumVol = 0;
      let sumPesos = 0;
      for (const f of todasLasFilas) {
        if (Number(f.proveedor_id) === rp.proveedor_id) {
          sumVol += Number(f.volumen_kg_lt) || 0;
          sumPesos += Number(f.importe_pesos) || 0;
        }
      }
      rp.volumen_kg_lt = this.redondear4(sumVol);
      rp.importe_pesos = this.redondear2(sumPesos);
      rp.unitario =
        rp.volumen_kg_lt !== 0
          ? this.redondear6(sumPesos / rp.volumen_kg_lt)
          : 0;
    }

    // 3. Determinación del Costo de Venta UBO
    const det = this.cedula.determinacion_costo;

    det.inventario_inicial.pesos = Number(det.inventario_inicial.pesos) || 0;
    det.inventario_inicial.vol = Number(det.inventario_inicial.vol) || 0;
    det.inventario_inicial.uni =
      det.inventario_inicial.vol !== 0
        ? this.redondear6(
            det.inventario_inicial.pesos / det.inventario_inicial.vol
          )
        : 0;

    det.notas_credito_pesos = this.redondear2(
      sec.notas_credito_compras.subtotal.importe_pesos
    );
    det.descuentos_compra_pesos = Number(det.descuentos_compra_pesos) || 0;

    det.compras.compras_brutas_pesos = this.redondear2(totalComprasPesos);
    det.compras.vol = totalComprasVol;
    det.compras.pesos = this.redondear2(
      totalComprasPesos - det.notas_credito_pesos - det.descuentos_compra_pesos
    );
    det.compras.uni =
      det.compras.vol !== 0
        ? this.redondear6(det.compras.pesos / det.compras.vol)
        : 0;

    det.autoconsumo.pesos = Number(det.autoconsumo.pesos) || 0;
    det.autoconsumo.vol = Number(det.autoconsumo.vol) || 0;
    det.autoconsumo.uni =
      det.autoconsumo.vol !== 0
        ? this.redondear6(det.autoconsumo.pesos / det.autoconsumo.vol)
        : 0;

    const dispPesos =
      det.inventario_inicial.pesos + det.compras.pesos - det.autoconsumo.pesos;
    const dispVol =
      det.inventario_inicial.vol + det.compras.vol - det.autoconsumo.vol;

    det.disponible = {
      pesos: this.redondear2(dispPesos),
      vol: this.redondear4(dispVol),
      uni: dispVol !== 0 ? this.redondear6(dispPesos / dispVol) : 0,
    };

    det.inventario_final.pesos = Number(det.inventario_final.pesos) || 0;
    det.inventario_final.vol = Number(det.inventario_final.vol) || 0;
    det.inventario_final.uni =
      det.inventario_final.vol !== 0
        ? this.redondear6(det.inventario_final.pesos / det.inventario_final.vol)
        : 0;

    const costoVentaPesos = dispPesos - det.inventario_final.pesos;
    const costoVentaVol = dispVol - det.inventario_final.vol;

    det.costo_de_venta = {
      pesos: this.redondear2(costoVentaPesos),
      vol: this.redondear4(costoVentaVol),
      uni:
        costoVentaVol !== 0
          ? this.redondear6(costoVentaPesos / costoVentaVol)
          : 0,
    };

    // 4. Validación contra Contabilidad (802.0 y 706.0)
    const valCont = det.validacion_contabilidad;
    valCont.compras_plan_en_contra_pesos = this.redondear2(
      sec.plan_en_contra.subtotal.importe_pesos
    );
    valCont.costo_segun_contabilidad_802 =
      Number(valCont.costo_segun_contabilidad_802) || 0;
    valCont.descuentos_compra_706_pesos = det.descuentos_compra_pesos;

    valCont.diferencia_vs_contabilidad = this.redondear2(
      det.costo_de_venta.pesos +
        valCont.compras_plan_en_contra_pesos -
        valCont.costo_segun_contabilidad_802 +
        valCont.descuentos_compra_706_pesos
    );
    valCont.estatus =
      Math.abs(valCont.diferencia_vs_contabilidad) < 5.0 ? 'OK' : 'ERROR';

    // 5. Eficiencia Operativa
    const ef = this.cedula.eficiencia_operativa;
    ef.segun_informe_diario = Number(ef.segun_informe_diario) || 0;
    ef.eficiencia_vol = this.redondear4(
      ef.total_ventas_vol - det.costo_de_venta.vol
    );
    ef.eficiencia_porcentaje =
      ef.total_ventas_vol !== 0
        ? this.redondear6(ef.segun_informe_diario / ef.total_ventas_vol)
        : 0;
    ef.diferencia_final = this.redondear4(
      ef.eficiencia_vol - ef.segun_informe_diario - ef.diferencia_rto_efe
    );
    ef.estatus = Math.abs(ef.diferencia_final) < 5.0 ? 'OK' : 'ERROR';
  }

  private recalcularSubtotalSeccion(secData: SeccionCompraData): void {
    let sumVol = 0;
    let sumPesos = 0;

    for (const r of secData.renglones) {
      r.precio_unitario = Number(r.precio_unitario) || 0;
      r.flete = Number(r.flete) || 0;
      r.margen = Number(r.margen) || 0;
      r.sobre_precio = Number(r.sobre_precio) || 0;
      r.total_pv = this.redondear6(
        r.precio_unitario + r.flete + r.margen + r.sobre_precio
      );
      r.volumen_kg_lt = Number(r.volumen_kg_lt) || 0;
      r.importe_pesos = Number(r.importe_pesos) || 0;

      sumVol += r.volumen_kg_lt;
      sumPesos += r.importe_pesos;
    }

    secData.subtotal = {
      volumen_kg_lt: this.redondear4(sumVol),
      importe_pesos: this.redondear4(sumPesos),
    };
  }

  private obtenerSeccionData(
    seccion: SeccionCompraClave
  ): SeccionCompraData | undefined {
    if (!this.cedula) {
      return undefined;
    }
    const s = this.cedula.secciones_compras;
    switch (seccion) {
      case 'COMPRAS_INVALLE_SONI':
        return s.compras_invalle_soni;
      case 'COMPRAS_TERCEROS':
        return s.compras_terceros;
      case 'OTROS_AJUSTES':
        return s.otros_ajustes;
      case 'NOTA_CREDITO_TRAGAMEX':
        return s.nota_credito_tragamex;
      case 'COMPRAS_EN_TRANSITO':
        return s.compras_en_transito;
      case 'PLAN_EN_CONTRA':
        return s.plan_en_contra;
      case 'NOTAS_CREDITO_COMPRAS':
        return s.notas_credito_compras;
    }
  }

  guardarCambios(): void {
    if (!this.cedula || this.guardando) {
      return;
    }

    this.guardando = true;
    this.mensajeExito = '';
    this.mensajeError = '';

    const sec = this.cedula.secciones_compras;
    const todasLasSecciones: SeccionCompraData[] = [
      sec.compras_invalle_soni,
      sec.compras_terceros,
      sec.otros_ajustes,
      sec.nota_credito_tragamex,
      sec.compras_en_transito,
      sec.plan_en_contra,
      sec.notas_credito_compras,
    ];

    const embarquesPayload: GuardarEmbarqueCompraItem[] = [];

    for (const grupo of todasLasSecciones) {
      for (const r of grupo.renglones) {
        // Los reversos automáticos del mes anterior los gestiona el backend; sólo enviamos capturas manuales
        if (r.es_reverso_automatico) {
          continue;
        }
        const descLimpia = (r.descripcion || '').trim();
        const tieneValores =
          Number(r.volumen_kg_lt) !== 0 || Number(r.importe_pesos) !== 0;

        if (!descLimpia && !tieneValores) {
          continue;
        }

        embarquesPayload.push({
          proveedor_id: r.proveedor_id ? Number(r.proveedor_id) : null,
          seccion: grupo.seccion,
          descripcion: descLimpia || 'SIN DESCRIPCIÓN',
          folio_embarque: r.folio_embarque || null,
          precio_unitario: Number(r.precio_unitario) || 0,
          flete: Number(r.flete) || 0,
          margen: Number(r.margen) || 0,
          sobre_precio: Number(r.sobre_precio) || 0,
          volumen_kg_lt: Number(r.volumen_kg_lt) || 0,
          importe_pesos: Number(r.importe_pesos) || 0,
        });
      }
    }

    const det = this.cedula.determinacion_costo;
    const ef = this.cedula.eficiencia_operativa;

    const payload: GuardarCedulaCostoPayload = {
      inv_inicial_vol: Number(det.inventario_inicial.vol) || 0,
      inv_inicial_pesos: Number(det.inventario_inicial.pesos) || 0,
      descuentos_compra_pesos: Number(det.descuentos_compra_pesos) || 0,
      autoconsumo_vol: Number(det.autoconsumo.vol) || 0,
      autoconsumo_pesos: Number(det.autoconsumo.pesos) || 0,
      inv_final_vol: Number(det.inventario_final.vol) || 0,
      inv_final_pesos: Number(det.inventario_final.pesos) || 0,
      costo_contable_802:
        Number(det.validacion_contabilidad.costo_segun_contabilidad_802) || 0,
      eficiencia_informe_diario_vol: Number(ef.segun_informe_diario) || 0,
      embarques: embarquesPayload,
    };

    this.costoService
      .guardarCedulaCosto(this.cedula.periodo.id, payload)
      .subscribe({
        next: (resp) => {
          this.cedula = resp.cedula_costo;
          this.asegurarRenglonesIniciales();
          this.hayCambiosSinGuardar = false;
          this.guardando = false;
          this.mensajeExito = resp.message;
        },
        error: (err) => {
          this.guardando = false;
          this.mensajeError =
            err?.error?.message ||
            'Error al guardar la Cédula de Costo de Ventas.';
        },
      });
  }

  private redondear2(valor: number): number {
    return Math.round((valor + Number.EPSILON) * 100) / 100;
  }

  private redondear4(valor: number): number {
    return Math.round((valor + Number.EPSILON) * 10000) / 10000;
  }

  private redondear6(valor: number): number {
    return Math.round((valor + Number.EPSILON) * 1000000) / 1000000;
  }

}
