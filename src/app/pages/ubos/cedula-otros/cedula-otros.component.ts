import { Component } from '@angular/core';
import { CedulaOtrosResponse, ConceptoImpuestoRow, ConceptoOtroSimpleRow, ConceptoPlaneacionRow, GuardarCedulaOtrosPayload, UnidadOperativa } from 'src/app/core/models/ubos/cedula-otros';
import { CedulaOtrosService } from 'src/app/core/services/ubos/cedula-otros.service';

@Component({
  selector: 'app-cedula-otros',
  templateUrl: './cedula-otros.component.html',
  styleUrl: './cedula-otros.component.css'
})
export class CedulaOtrosComponent {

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

  cedula?: CedulaOtrosResponse;
  cargando: boolean = false;
  guardando: boolean = false;
  sincronizando: boolean = false;
  hayCambiosSinGuardar: boolean = false;
  mensajeExito: string = '';
  mensajeError: string = '';

  constructor(private readonly otrosService: CedulaOtrosService) {}

  ngOnInit(): void {
    this.cargarCatalogoPlantas();
  }

  cargarCatalogoPlantas(): void {
    this.otrosService.obtenerUnidadesOperativas(1).subscribe({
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

  consultarCedula(): void {
    if (!this.unidadSeleccionadaId || !this.anioSeleccionado || !this.mesSeleccionado) {
      return;
    }

    this.cargando = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    this.otrosService
      .obtenerCedulaOtros(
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
            err?.error?.message || 'Error al consultar la Cédula de Otros Rubros (C-otros).';
        },
      });
  }

  /**
   * Recalcula en vivo todas las secciones de la hoja C-otros y la cascada final:
   * 1. Provisión de Impuestos (Rubro 35: ISR 810 y PTU 812)
   * 2. Utilidad Extraordinaria (Rubro 36: Conceptos 411..417)
   * 3. Otros Ingresos por RT que No Afectan UBO (Conceptos 421..426 -> Espejo en 460)
   * 4. Gastos Prorrateados (Rubro 37 = Base Prorrateo - Conciliable UBO CAS/CAE)
   * 5. Conciliación EFE (Rubro 38 Ingresos EFE - Rubro 39 Egresos EFE = Rubro 109 EFE Neto)
   * 6. Planeación a Favor (Rubro 40: Conceptos 431..442)
   * 7. Planeación en Contra (Rubro 41: Conceptos 451..472)
   * 8. Cascada de Cierre: U.N.O. (108), RT Neto (110), Neto Contable (111) y Resultado Balance Dividendos (112..114)
   */
  recalcularEnVivo(
    sincronizarRtNoUboEnPlanContra: boolean = false,
    sincronizarProrrateoEnPlanFavor: boolean = false
  ): void {
    if (!this.cedula) {
      return;
    }

    this.hayCambiosSinGuardar = true;

    // 1. Provisión de Impuestos (Rubro 35)
    let impContable = 0;
    let impAjuste = 0;
    let impPlanFavor = 0;
    let impNeto = 0;

    for (const row of this.cedula.impuestos.conceptos) {
      row.contable = Number(row.contable) || 0;
      row.ajuste_otros = Number(row.ajuste_otros) || 0;
      row.planeacion_favor = Number(row.planeacion_favor) || 0;
      row.importe_neto = this.redondear(
        row.contable + row.ajuste_otros - row.planeacion_favor
      );

      impContable += row.contable;
      impAjuste += row.ajuste_otros;
      impPlanFavor += row.planeacion_favor;
      impNeto += row.importe_neto;
    }

    impContable = this.redondear(impContable);
    impAjuste = this.redondear(impAjuste);
    impPlanFavor = this.redondear(impPlanFavor);
    impNeto = this.redondear(impNeto);

    this.cedula.impuestos.subtotal = {
      contable: impContable,
      ajuste_otros: impAjuste,
      planeacion_favor: impPlanFavor,
      importe_neto: impNeto,
    };

    const difImp = this.redondear(
      impContable - this.cedula.impuestos.cuadre_contable.cuentas_810_812_balanza
    );
    this.cedula.impuestos.cuadre_contable = {
      ...this.cedula.impuestos.cuadre_contable,
      suma_contable_cedula: impContable,
      diferencia_vs_contabilidad: difImp,
      estatus: Math.abs(difImp) < 1.0 ? 'OK' : 'ERROR',
    };

    // 2. Utilidad Extraordinaria (Rubro 36)
    let utExtraTotal = 0;
    for (const row of this.cedula.utilidad_extraordinaria.conceptos) {
      row.importe_neto = Number(row.importe_neto) || 0;
      utExtraTotal += row.importe_neto;
    }
    utExtraTotal = this.redondear(utExtraTotal);
    this.cedula.utilidad_extraordinaria.subtotal.importe_neto = utExtraTotal;

    // 3. Otros Ingresos por RT (No Afectan UBO -> Conceptos 421..426)
    let rtNoUboTotal = 0;
    for (const row of this.cedula.otros_ingresos_rt_no_ubo.conceptos) {
      row.importe_neto = Number(row.importe_neto) || 0;
      rtNoUboTotal += row.importe_neto;
    }
    rtNoUboTotal = this.redondear(rtNoUboTotal);
    this.cedula.otros_ingresos_rt_no_ubo.subtotal.importe_neto = rtNoUboTotal;

    // Actualizar sugerido del concepto 460 (OTROS INGRESOS POR RT NO AFECTAN UBO) en Planeación en Contra
    const row460 = this.cedula.planeacion_contra.conceptos.find(
      (c) => c.concepto_id === 460
    );
    if (row460) {
      row460.sugerido_cedulas = rtNoUboTotal;
      if (sincronizarRtNoUboEnPlanContra) {
        row460.importe_neto = rtNoUboTotal;
      }
    }

    // 4. Gastos Prorrateados (Rubro 37 y Espejo en Concepto 437 de Planeación a Favor)
    const prorr = this.cedula.gastos_prorrateados;
    prorr.gastos_prorrateados_base = Number(prorr.gastos_prorrateados_base) || 0;
    prorr.conciliable_ubo_cas_cae = Number(prorr.conciliable_ubo_cas_cae) || 0;
    prorr.total_gastos_prorrateados = this.redondear(
      prorr.gastos_prorrateados_base - prorr.conciliable_ubo_cas_cae
    );

    // En el Excel, GASTOS PRORRATEADOS (#437 en Planeación a Favor) es el valor absoluto de GASTOS PRORRATEADOS BASE
    const row437 = this.cedula.planeacion_favor.conceptos.find(
      (c) => c.concepto_id === 437
    );
    if (row437) {
      const espejoProrrateo = this.redondear(Math.abs(prorr.gastos_prorrateados_base));
      row437.sugerido_cedulas = espejoProrrateo;
      if (sincronizarProrrateoEnPlanFavor) {
        row437.importe_neto = espejoProrrateo;
      }
    }

    // 5. Conciliación EFE (Rubros 38, 39 y 109)
    const efe = this.cedula.conciliacion_efe;
    efe.total_ingresos_efe_rubro_38 = Number(efe.total_ingresos_efe_rubro_38) || 0;
    efe.total_egresos_efe_rubro_39 = this.redondear(
      (Number(efe.rt_sueldos_c_gastos) || 0) + (Number(efe.egresos_efe_rubro_28) || 0)
    );
    efe.efe_neto_rubro_109 = this.redondear(
      efe.total_ingresos_efe_rubro_38
    );
    efe.diferencia_ingresos_efe = this.redondear(
      efe.total_ingresos_efe_rubro_38 - efe.reporte_efe_c_ingresos
    );
    efe.estatus_ingresos_efe =
      Math.abs(efe.diferencia_ingresos_efe) < 1.0 ? 'OK' : 'ERROR';

    // 6. Planeación a Favor (Rubro 40)
    let planFavorTotal = 0;
    let planFavorSugeridoTotal = 0;
    for (const row of this.cedula.planeacion_favor.conceptos) {
      row.importe_neto = Number(row.importe_neto) || 0;
      planFavorTotal += row.importe_neto;
      planFavorSugeridoTotal += Number(row.sugerido_cedulas) || 0;
    }
    planFavorTotal = this.redondear(planFavorTotal);
    planFavorSugeridoTotal = this.redondear(planFavorSugeridoTotal);
    this.cedula.planeacion_favor.subtotal = {
      sugerido_cedulas: planFavorSugeridoTotal,
      importe_neto: planFavorTotal,
    };

    const valPf = this.cedula.planeacion_favor.validacion_c_ingresos;
    const difPf = this.redondear(planFavorTotal - planFavorSugeridoTotal);
    this.cedula.planeacion_favor.validacion_c_ingresos = {
      ...valPf,
      total_plan_favor_c_ingresos: planFavorSugeridoTotal,
      diferencia: difPf,
      estatus: Math.abs(difPf) < 1.0 ? 'OK' : 'ERROR',
    };

    // 7. Planeación en Contra (Rubro 41)
    let planContraTotal = 0;
    let planContraSugeridoTotal = 0;
    for (const row of this.cedula.planeacion_contra.conceptos) {
      row.importe_neto = Number(row.importe_neto) || 0;
      planContraTotal += row.importe_neto;
      planContraSugeridoTotal += Number(row.sugerido_cedulas) || 0;
    }
    planContraTotal = this.redondear(planContraTotal);
    this.cedula.planeacion_contra.subtotal = {
      sugerido_cedulas: this.redondear(planContraSugeridoTotal),
      importe_neto: planContraTotal,
    };

    const valPc = this.cedula.planeacion_contra.validacion_cedulas;
    const totalSegunCedulas = this.redondear(
      valPc.plan_contra_compras_c_costo +
        valPc.plan_contra_gastos_c_gastos +
        rtNoUboTotal
    );
    const difPc = this.redondear(planContraTotal - totalSegunCedulas);
    this.cedula.planeacion_contra.validacion_cedulas = {
      ...valPc,
      otros_ingresos_rt_no_ubo: rtNoUboTotal,
      total_segun_cedulas: totalSegunCedulas,
      diferencia: difPc,
      estatus: Math.abs(difPc) < 1.0 ? 'OK' : 'ERROR',
    };

    // 8. Auditoría y Cascada de Cierre (U.N.O. 108 -> Resultado Tot Bal. Div. 114)
    const aud = this.cedula.auditoria_y_bancos;
    aud.ajuste_favor_auditoria_rubro_42 =
      Number(aud.ajuste_favor_auditoria_rubro_42) || 0;
    aud.ajuste_contra_auditoria_rubro_43 =
      Number(aud.ajuste_contra_auditoria_rubro_43) || 0;
    aud.saldo_bancos_edo_cta = Number(aud.saldo_bancos_edo_cta) || 0;

    const cascada = this.cedula.resumen_cascada_final;
    const uboNeto107 = Number(cascada.ubo_neto_107) || 0;

    // 108: U.N.O. = U.B.O. NETO (107) - Impuestos (35) + Ut. Extraordinaria (36) + Gastos Prorrateados (37)
    const uno108 = this.redondear(
      uboNeto107 - impNeto + utExtraTotal + prorr.total_gastos_prorrateados
    );

    // 110: RT Neto = EFE Neto (109) - Planeación a Favor (40) + Planeación en Contra (41)
    const rtNeto110 = this.redondear(
      efe.efe_neto_rubro_109 - planFavorTotal + planContraTotal
    );

    // 111: Neto Contable = U.N.O. (108) - RT Neto (110)
    const netoContable111 = this.redondear(uno108 - rtNeto110);

    // Cuadre contra Utilidad Neta del Estado de Resultados Contable
    const difEdoRes =
      cascada.utilidad_neta_edo_resultados !== null
        ? this.redondear(netoContable111 - cascada.utilidad_neta_edo_resultados)
        : 0;

    // 112: RESULTADO PRE BAL. DIV. = Neto Contable (111) + Ajustes Favor Aud (42) - Ajustes Contra Aud (43)
    const resPreBalDiv112 = this.redondear(
      netoContable111 +
        aud.ajuste_favor_auditoria_rubro_42 -
        aud.ajuste_contra_auditoria_rubro_43
    );

    // 113: RESULTADO REV BAL. DIV. = RT Neto (110)
    const resRevBalDiv113 = rtNeto110;

    // 114: RESULTADO TOT BAL. DIV. = RESULTADO PRE BAL. DIV. (112) + RESULTADO REV BAL. DIV. (113)
    const resTotBalDiv114 = this.redondear(resPreBalDiv112 + resRevBalDiv113);

    this.cedula.resumen_cascada_final = {
      ...cascada,
      impuestos_35: impNeto,
      utilidad_extra_36: utExtraTotal,
      gastos_prorrateados_37: prorr.total_gastos_prorrateados,
      uno_108: uno108,
      total_ingresos_efe_38: efe.total_ingresos_efe_rubro_38,
      total_egresos_efe_39: efe.total_egresos_efe_rubro_39,
      efe_neto_109: efe.efe_neto_rubro_109,
      planeacion_favor_40: planFavorTotal,
      planeacion_contra_41: planContraTotal,
      rt_neto_110: rtNeto110,
      neto_contable_111: netoContable111,
      diferencia_vs_edo_resultados: difEdoRes,
      estatus_vs_edo_resultados: Math.abs(difEdoRes) < 1.0 ? 'OK' : 'ERROR',
      ajuste_favor_aud_42: aud.ajuste_favor_auditoria_rubro_42,
      ajuste_contra_aud_43: aud.ajuste_contra_auditoria_rubro_43,
      res_pre_bal_div_112: resPreBalDiv112,
      res_rev_bal_div_113: resRevBalDiv113,
      res_tot_bal_div_114: resTotBalDiv114,
    };
  }

  igualarIngresosEfeConReporte(): void {
    if (!this.cedula) {
      return;
    }
    this.cedula.conciliacion_efe.total_ingresos_efe_rubro_38 =
      this.cedula.conciliacion_efe.reporte_efe_c_ingresos;
    this.recalcularEnVivo();
  }

  aplicarSugeridosPlanFavorEnVivo(): void {
    if (!this.cedula) {
      return;
    }
    for (const row of this.cedula.planeacion_favor.conceptos) {
      if (row.sugerido_cedulas !== 0) {
        row.importe_neto = row.sugerido_cedulas;
      }
    }
    this.recalcularEnVivo();
  }

  aplicarSugeridosPlanContraEnVivo(): void {
    if (!this.cedula) {
      return;
    }
    for (const row of this.cedula.planeacion_contra.conceptos) {
      if (row.sugerido_cedulas !== 0) {
        row.importe_neto = row.sugerido_cedulas;
      }
    }
    this.recalcularEnVivo();
  }

  sincronizarEspejosServidor(): void {
    if (!this.cedula || this.sincronizando || this.guardando) {
      return;
    }

    this.sincronizando = true;
    this.mensajeExito = '';
    this.mensajeError = '';

    this.otrosService.sincronizarDesdeCedulas(this.cedula.periodo.id).subscribe({
      next: (resp) => {
        this.cedula = resp.cedula_otros;
        this.hayCambiosSinGuardar = false;
        this.sincronizando = false;
        this.mensajeExito = resp.message;
      },
      error: (err) => {
        this.sincronizando = false;
        this.mensajeError =
          err?.error?.message ||
          'Error al sincronizar los valores espejo desde C-Ingresos, C-Costos y C-Gastos.';
      },
    });
  }

  guardarCambios(): void {
    if (!this.cedula || this.guardando) {
      return;
    }

    this.guardando = true;
    this.mensajeExito = '';
    this.mensajeError = '';

    const payload: GuardarCedulaOtrosPayload = {
      gastos_prorrateados_base:
        Number(this.cedula.gastos_prorrateados.gastos_prorrateados_base) || 0,
      total_efe_reporte_pesos:
        Number(this.cedula.conciliacion_efe.total_ingresos_efe_rubro_38) || 0,
      saldo_bancos_edo_cta:
        Number(this.cedula.auditoria_y_bancos.saldo_bancos_edo_cta) || 0,
      ajuste_favor_auditoria:
        Number(this.cedula.auditoria_y_bancos.ajuste_favor_auditoria_rubro_42) || 0,
      ajuste_contra_auditoria:
        Number(this.cedula.auditoria_y_bancos.ajuste_contra_auditoria_rubro_43) || 0,
      impuestos: this.cedula.impuestos.conceptos.map((c) => ({
        concepto_id: c.concepto_id,
        contable: Number(c.contable) || 0,
        ajuste_otros: Number(c.ajuste_otros) || 0,
        planeacion_favor: Number(c.planeacion_favor) || 0,
      })),
      utilidad_extraordinaria: this.cedula.utilidad_extraordinaria.conceptos.map(
        (c) => ({
          concepto_id: c.concepto_id,
          importe_neto: Number(c.importe_neto) || 0,
        })
      ),
      otros_rt_no_ubo: this.cedula.otros_ingresos_rt_no_ubo.conceptos.map((c) => ({
        concepto_id: c.concepto_id,
        importe_neto: Number(c.importe_neto) || 0,
      })),
      planeacion_favor: this.cedula.planeacion_favor.conceptos.map((c) => ({
        concepto_id: c.concepto_id,
        importe_neto: Number(c.importe_neto) || 0,
      })),
      planeacion_contra: this.cedula.planeacion_contra.conceptos.map((c) => ({
        concepto_id: c.concepto_id,
        importe_neto: Number(c.importe_neto) || 0,
      })),
    };

    this.otrosService
      .guardarCedulaOtros(this.cedula.periodo.id, payload)
      .subscribe({
        next: (resp) => {
          this.cedula = resp.cedula_otros;
          this.hayCambiosSinGuardar = false;
          this.guardando = false;
          this.mensajeExito = resp.message;
        },
        error: (err) => {
          this.guardando = false;
          this.mensajeError =
            err?.error?.message ||
            'Error al guardar la Cédula de Otros Rubros (C-otros).';
        },
      });
  }

  private redondear(valor: number): number {
    return Math.round((valor + Number.EPSILON) * 100) / 100;
  }

  trackByConceptoId(
    _index: number,
    item: ConceptoImpuestoRow | ConceptoOtroSimpleRow | ConceptoPlaneacionRow
  ): number {
    return item.concepto_id;
  }

}
