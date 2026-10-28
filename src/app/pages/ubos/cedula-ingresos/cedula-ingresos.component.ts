import { Component } from '@angular/core';


import {
  CanalVentaRow,
  CedulaIngresosResponse,
  ConceptoOtroIngresoRow,
  GuardarCedulaIngresosPayload,
  GuardarOtroIngresoItem,
  GuardarVentaCanalItem,
  UnidadOperativa,
} from '../../../core/models/ubos/cedula-ingresos';
import { CedulaIngresosService } from 'src/app/core/services/ubos/cedula-ingresos.service';

@Component({
  selector: 'app-cedula-ingresos',
  templateUrl: './cedula-ingresos.component.html',
  styleUrl: './cedula-ingresos.component.css'
})
export class CedulaIngresosComponent {

  unidadesOperativas: UnidadOperativa[] = [];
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

  cedula?: CedulaIngresosResponse;
  cargando: boolean = false;
  guardando: boolean = false;
  hayCambiosSinGuardar: boolean = false;
  mensajeExito: string = '';
  mensajeError: string = '';

  constructor(private readonly ingresosService: CedulaIngresosService) {}

  ngOnInit(): void {
    this.cargarCatalogoPlantas();
  }

  cargarCatalogoPlantas(): void {
    this.ingresosService.obtenerUnidadesOperativas(1).subscribe({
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
    return this.cedula?.unidad_operativa?.unidad_medida || 'Lt';
  }

  consultarCedula(): void {
    if (!this.unidadSeleccionadaId || !this.anioSeleccionado || !this.mesSeleccionado) {
      return;
    }

    this.cargando = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    this.ingresosService
      .obtenerCedulaIngresos(
        Number(this.unidadSeleccionadaId),
        Number(this.anioSeleccionado),
        Number(this.mesSeleccionado)
      )
      .subscribe({
        next: (resp) => {
          this.cedula = resp;
          this.hayCambiosSinGuardar = false;
          this.cargando = false;
        },
        error: (err) => {
          this.cargando = false;
          this.mensajeError =
            err?.error?.message || 'Error al consultar la Cédula de Ingresos.';
        },
      });
  }

  /**
   * Se dispara en cada cambio de celda (ngModelChange).
   * Recalcula en vivo con las fórmulas exactas de la hoja c-ingresos del Excel:
   * 1. Precio Público S/IVA = Precio Público C/IVA / 1.16
   * 2. Ventas Normales: Unitario = Importe / Vol, Calidad Vta (%) = Unitario / Precio S/IVA
   * 3. Cuadre Contable Ventas = Subtotal Normales + Coms RT + Desctos 804 - 0702-0001 - 0702-0002
   * 4. Ventas EFE: Unitario = Importe / Vol, Calidad Vta (%) = Unitario / Precio C/IVA
   * 5. Validación EFE vs Reporte
   * 6. Ventas Intercompañías vs 0702-8000
   * 7. Cuadre Volumen Total vs Informe Diario (= Rto EFE)
   * 8. Otros Ingresos: Total = Contable + Ajuste - Plan a Favor, y Cuadre vs Cta 704
   */
  recalcularEnVivo(): void {
    if (!this.cedula) {
      return;
    }

    this.hayCambiosSinGuardar = true;

    // 1. Parámetros del Mes
    const pMes = this.cedula.parametros_mes;
    pMes.dias_habiles = Number(pMes.dias_habiles) || 0;
    pMes.precio_publico_c_iva = Number(pMes.precio_publico_c_iva) || 0;
    pMes.precio_publico_s_iva =
      pMes.precio_publico_c_iva > 0
        ? this.redondear6(pMes.precio_publico_c_iva / 1.16)
        : 0;

    const precioConIva = pMes.precio_publico_c_iva;
    const precioSinIva = pMes.precio_publico_s_iva;

    // 2. Ventas Normales (Rubros 2..5, es_efe = false)
    let subNormalPesos = 0;
    let subNormalVol = 0;

    for (const c of this.cedula.ventas_normales.canales) {
      c.importe_pesos = Number(c.importe_pesos) || 0;
      c.volumen_kg_lt = Number(c.volumen_kg_lt) || 0;
      c.unitario =
        c.volumen_kg_lt !== 0
          ? this.redondear6(c.importe_pesos / c.volumen_kg_lt)
          : 0;
      c.calidad_vta =
        precioSinIva > 0 ? this.redondear6(c.unitario / precioSinIva) : 0;

      subNormalPesos += c.importe_pesos;
      subNormalVol += c.volumen_kg_lt;
    }

    const subNormalUni =
      subNormalVol !== 0 ? this.redondear6(subNormalPesos / subNormalVol) : 0;
    const subNormalCal =
      precioSinIva > 0 ? this.redondear6(subNormalUni / precioSinIva) : 0;

    this.cedula.ventas_normales.subtotal = {
      importe_pesos: this.redondear2(subNormalPesos),
      volumen_kg_lt: this.redondear2(subNormalVol),
      unitario: subNormalUni,
      calidad_vta: subNormalCal,
    };

    // 3. Cuadre Contable Ventas (804, 0702-0001, 0702-0002)
    const cuadreVta = this.cedula.ventas_normales.cuadre_contable;
    cuadreVta.ingreso_pago_coms_rt = Number(cuadreVta.ingreso_pago_coms_rt) || 0;
    cuadreVta.diferencia_vs_contabilidad = this.redondear2(
      this.cedula.ventas_normales.subtotal.importe_pesos +
        cuadreVta.ingreso_pago_coms_rt +
        cuadreVta.desctos_bonif_804 -
        cuadreVta.ingresos_venta_contado_0702_1 -
        cuadreVta.ingresos_venta_credito_0702_2
    );

    // 4. Ventas EFE (Rubros 2..5, es_efe = true) -> Calidad Vta se divide entre Precio C/IVA
    let subEfePesos = 0;
    let subEfeVol = 0;

    for (const c of this.cedula.ventas_efe.canales) {
      c.importe_pesos = Number(c.importe_pesos) || 0;
      c.volumen_kg_lt = Number(c.volumen_kg_lt) || 0;
      c.unitario =
        c.volumen_kg_lt !== 0
          ? this.redondear6(c.importe_pesos / c.volumen_kg_lt)
          : 0;
      c.calidad_vta =
        precioConIva > 0 ? this.redondear6(c.unitario / precioConIva) : 0;

      subEfePesos += c.importe_pesos;
      subEfeVol += c.volumen_kg_lt;
    }

    const subEfeUni =
      subEfeVol !== 0 ? this.redondear6(subEfePesos / subEfeVol) : 0;
    const subEfeCal =
      precioConIva > 0 ? this.redondear6(subEfeUni / precioConIva) : 0;

    this.cedula.ventas_efe.subtotal = {
      importe_pesos: this.redondear2(subEfePesos),
      volumen_kg_lt: this.redondear2(subEfeVol),
      unitario: subEfeUni,
      calidad_vta: subEfeCal,
    };

    // 5. Validación EFE vs Reporte
    const valEfe = this.cedula.ventas_efe.validacion_reporte;
    valEfe.total_efe_segun_reporte = Number(valEfe.total_efe_segun_reporte) || 0;
    valEfe.diferencia_vs_reporte = this.redondear2(
      this.cedula.ventas_efe.subtotal.importe_pesos -
        valEfe.total_efe_segun_reporte
    );
    valEfe.estatus = Math.abs(valEfe.diferencia_vs_reporte) < 1.0 ? 'OK' : 'ERROR';

    // 6. Ventas Intercompañías (Rubro 9)
    const secInter = this.cedula.ventas_intercompanias;
    const rowInter = secInter.intercias;
    rowInter.importe_pesos = Number(rowInter.importe_pesos) || 0;
    rowInter.volumen_kg_lt = Number(rowInter.volumen_kg_lt) || 0;
    rowInter.unitario =
      rowInter.volumen_kg_lt !== 0
        ? this.redondear6(rowInter.importe_pesos / rowInter.volumen_kg_lt)
        : 0;
    rowInter.calidad_vta =
      precioSinIva > 0 ? this.redondear6(rowInter.unitario / precioSinIva) : 0;

    secInter.ventas_intercias_plan_favor =
      Number(secInter.ventas_intercias_plan_favor) || 0;
    secInter.diferencia_vs_contabilidad = this.redondear2(
      rowInter.importe_pesos +
        secInter.ventas_intercias_plan_favor -
        secInter.cuenta_0702_8000_contable
    );

    // 7. Cuadre de Volumen Total vs Informe Diario
    const cuadreVol = this.cedula.cuadre_volumen_operativo;
    cuadreVol.venta_segun_informe_diario_vol =
      Number(cuadreVol.venta_segun_informe_diario_vol) || 0;
    cuadreVol.total_venta_vol = this.redondear2(
      this.cedula.ventas_normales.subtotal.volumen_kg_lt +
        this.cedula.ventas_efe.subtotal.volumen_kg_lt +
        rowInter.volumen_kg_lt
    );
    cuadreVol.diferencia_rto_vol = this.redondear2(
      cuadreVol.total_venta_vol - cuadreVol.venta_segun_informe_diario_vol
    );
    cuadreVol.diferencia_vs_efe_vol = this.redondear2(
      cuadreVol.diferencia_rto_vol -
        this.cedula.ventas_efe.subtotal.volumen_kg_lt
    );
    cuadreVol.estatus =
      Math.abs(cuadreVol.diferencia_vs_efe_vol) < 5.0 ? 'OK' : 'ERROR';

    // 8. Otros Ingresos (Rubro 11 Varios y Rubro 10 Productos Financieros)
    let varContable = 0;
    let varAjuste = 0;
    let varPlan = 0;
    let varTotal = 0;

    for (const oi of this.cedula.otros_ingresos.conceptos_varios) {
      oi.contable = Number(oi.contable) || 0;
      oi.ajuste_otros_ingresos = Number(oi.ajuste_otros_ingresos) || 0;
      oi.plan_a_favor = Number(oi.plan_a_favor) || 0;
      oi.total = this.redondear2(
        oi.contable + oi.ajuste_otros_ingresos - oi.plan_a_favor
      );

      varContable += oi.contable;
      varAjuste += oi.ajuste_otros_ingresos;
      varPlan += oi.plan_a_favor;
      varTotal += oi.total;
    }

    this.cedula.otros_ingresos.subtotal_varios = {
      contable: this.redondear2(varContable),
      ajuste_otros_ingresos: this.redondear2(varAjuste),
      plan_a_favor: this.redondear2(varPlan),
      total: this.redondear2(varTotal),
    };

    const pf = this.cedula.otros_ingresos.productos_financieros;
    pf.contable = Number(pf.contable) || 0;
    pf.ajuste_otros_ingresos = Number(pf.ajuste_otros_ingresos) || 0;
    pf.plan_a_favor = Number(pf.plan_a_favor) || 0;
    pf.total = this.redondear2(
      pf.contable + pf.ajuste_otros_ingresos - pf.plan_a_favor
    );

    const cuadre704 = this.cedula.otros_ingresos.cuadre_contable_704;
    cuadre704.suma_contable_cedula = this.redondear2(varContable + pf.contable);
    cuadre704.diferencia_vs_contabilidad = this.redondear2(
      cuadre704.suma_contable_cedula - cuadre704.cuenta_704_balanza
    );
    cuadre704.estatus =
      Math.abs(cuadre704.diferencia_vs_contabilidad) < 1.0 ? 'OK' : 'ERROR';
  }

  /**
   * Auto-iguala el campo "TOTAL (EFE) SEGÚN REPORTE" con el subtotal EFE calculado
   */
  sincronizarReporteEfeConSubtotal(): void {
    if (!this.cedula) {
      return;
    }
    this.cedula.ventas_efe.validacion_reporte.total_efe_segun_reporte =
      this.cedula.ventas_efe.subtotal.importe_pesos;
    this.recalcularEnVivo();
  }

  guardarCambios(): void {
    if (!this.cedula || this.guardando) {
      return;
    }

    this.guardando = true;
    this.mensajeExito = '';
    this.mensajeError = '';

    const ventasItems: GuardarVentaCanalItem[] = [];

    for (const c of this.cedula.ventas_normales.canales) {
      ventasItems.push({
        rubro_ubo_id: c.rubro_ubo_id,
        es_efe: false,
        importe_pesos: Number(c.importe_pesos) || 0,
        volumen_kg_lt: Number(c.volumen_kg_lt) || 0,
      });
    }

    for (const c of this.cedula.ventas_efe.canales) {
      ventasItems.push({
        rubro_ubo_id: c.rubro_ubo_id,
        es_efe: true,
        importe_pesos: Number(c.importe_pesos) || 0,
        volumen_kg_lt: Number(c.volumen_kg_lt) || 0,
      });
    }

    const inter = this.cedula.ventas_intercompanias.intercias;
    ventasItems.push({
      rubro_ubo_id: 9,
      es_efe: false,
      importe_pesos: Number(inter.importe_pesos) || 0,
      volumen_kg_lt: Number(inter.volumen_kg_lt) || 0,
    });

    const otrosItems: GuardarOtroIngresoItem[] = [];
    for (const oi of this.cedula.otros_ingresos.conceptos_varios) {
      otrosItems.push({
        concepto_id: oi.concepto_id,
        contable: Number(oi.contable) || 0,
        ajuste_otros_ingresos: Number(oi.ajuste_otros_ingresos) || 0,
        plan_a_favor: Number(oi.plan_a_favor) || 0,
      });
    }

    const pf = this.cedula.otros_ingresos.productos_financieros;
    otrosItems.push({
      concepto_id: pf.concepto_id,
      contable: Number(pf.contable) || 0,
      ajuste_otros_ingresos: Number(pf.ajuste_otros_ingresos) || 0,
      plan_a_favor: Number(pf.plan_a_favor) || 0,
    });

    const payload: GuardarCedulaIngresosPayload = {
      dias_habiles: Number(this.cedula.parametros_mes.dias_habiles) || 0,
      precio_publico_c_iva:
        Number(this.cedula.parametros_mes.precio_publico_c_iva) || 0,
      ingreso_pago_coms_rt:
        Number(this.cedula.ventas_normales.cuadre_contable.ingreso_pago_coms_rt) || 0,
      total_efe_segun_reporte:
        Number(this.cedula.ventas_efe.validacion_reporte.total_efe_segun_reporte) || 0,
      ventas_intercias_plan_favor:
        Number(this.cedula.ventas_intercompanias.ventas_intercias_plan_favor) || 0,
      venta_informe_diario_vol:
        Number(this.cedula.cuadre_volumen_operativo.venta_segun_informe_diario_vol) || 0,
      ventas: ventasItems,
      otros_ingresos: otrosItems,
    };

    this.ingresosService
      .guardarCedulaIngresos(this.cedula.periodo.id, payload)
      .subscribe({
        next: (resp) => {
          this.cedula = resp.cedula_ingresos;
          this.hayCambiosSinGuardar = false;
          this.guardando = false;
          this.mensajeExito = resp.message;
        },
        error: (err) => {
          this.guardando = false;
          this.mensajeError =
            err?.error?.message || 'Error al guardar la Cédula de Ingresos.';
        },
      });
  }

  private redondear2(valor: number): number {
    return Math.round((valor + Number.EPSILON) * 100) / 100;
  }

  private redondear6(valor: number): number {
    return Math.round((valor + Number.EPSILON) * 1000000) / 1000000;
  }

  trackByRubroCanal(_index: number, item: CanalVentaRow): string {
    return `${item.rubro_ubo_id}_${item.es_efe ? '1' : '0'}`;
  }

  trackByConceptoOtro(_index: number, item: ConceptoOtroIngresoRow): number {
    return item.concepto_id;
  }


}
