export interface UnidadOperativa {
  id: number;
  empresa_id: number;
  giro_id: number;
  codigo: string;
  nombre: string;
  unidad_medida: 'KG' | 'LT' | 'UNIDADES';
}

export interface PeriodoResumen {
  id: number;
  anio: number;
  mes: number;
  estatus: 'ABIERTO' | 'CERRADO' | 'AUDITADO';
}

export interface ConceptoImpuestoRow {
  concepto_id: number;
  codigo_cuenta: string;
  concepto_nombre: string;
  rubro_ubo_id: number;
  contable: number;
  ajuste_otros: number;
  planeacion_favor: number;
  importe_neto: number;
}

export interface ImpuestosSection {
  rubro_ubo_id: number;
  grupo_nombre: string;
  conceptos: ConceptoImpuestoRow[];
  subtotal: {
    contable: number;
    ajuste_otros: number;
    planeacion_favor: number;
    importe_neto: number;
  };
  cuadre_contable: {
    suma_contable_cedula: number;
    cuentas_810_812_balanza: number;
    diferencia_vs_contabilidad: number;
    estatus: 'OK' | 'ERROR';
  };
}

export interface ConceptoOtroSimpleRow {
  concepto_id: number;
  concepto_nombre: string;
  rubro_ubo_id?: number;
  importe_neto: number;
}

export interface UtilidadExtraordinariaSection {
  rubro_ubo_id: number;
  grupo_nombre: string;
  conceptos: ConceptoOtroSimpleRow[];
  subtotal: {
    importe_neto: number;
  };
}

export interface OtrosRtNoUboSection {
  grupo_nombre: string;
  concepto_espejo_id: number;
  conceptos: ConceptoOtroSimpleRow[];
  subtotal: {
    importe_neto: number;
  };
}

export interface GastosProrrateadosSection {
  rubro_ubo_id: number;
  gastos_prorrateados_base: number;
  conciliable_ubo_cas_cae: number;
  total_gastos_prorrateados: number;
  formula_texto: string;
}

export interface ConciliacionEfeSection {
  total_ingresos_efe_rubro_38: number;
  ventas_efe_c_ingresos: number;
  reporte_efe_c_ingresos: number;
  diferencia_ingresos_efe: number;
  estatus_ingresos_efe: 'OK' | 'ERROR';
  rt_sueldos_c_gastos: number;
  egresos_efe_rubro_28: number;
  total_egresos_efe_rubro_39: number;
  efe_neto_rubro_109: number;
}

export interface ConceptoPlaneacionRow {
  concepto_id: number;
  concepto_nombre: string;
  rubro_ubo_id: number;
  sugerido_cedulas: number;
  importe_neto: number;
  origen_espejo: string | null;
}

export interface PlaneacionFavorSection {
  rubro_ubo_id: number;
  grupo_nombre: string;
  conceptos: ConceptoPlaneacionRow[];
  subtotal: {
    sugerido_cedulas: number;
    importe_neto: number;
  };
  validacion_c_ingresos: {
    plan_favor_otros_ingresos_0704: number;
    plan_favor_ventas_intercias: number;
    total_plan_favor_c_ingresos: number;
    diferencia: number;
    estatus: 'OK' | 'ERROR';
  };
}

export interface PlaneacionContraSection {
  rubro_ubo_id: number;
  grupo_nombre: string;
  conceptos: ConceptoPlaneacionRow[];
  subtotal: {
    sugerido_cedulas: number;
    importe_neto: number;
  };
  validacion_cedulas: {
    plan_contra_compras_c_costo: number;
    plan_contra_gastos_c_gastos: number;
    otros_ingresos_rt_no_ubo: number;
    total_segun_cedulas: number;
    diferencia: number;
    estatus: 'OK' | 'ERROR';
  };
}

export interface AuditoriaYBancosSection {
  ajuste_favor_auditoria_rubro_42: number;
  ajuste_contra_auditoria_rubro_43: number;
  saldo_bancos_edo_cta: number;
}

export interface ResumenCascadaFinalSection {
  ubo_106: number;
  ubo_neto_107: number;
  impuestos_35: number;
  utilidad_extra_36: number;
  gastos_prorrateados_37: number;
  uno_108: number;
  total_ingresos_efe_38: number;
  total_egresos_efe_39: number;
  efe_neto_109: number;
  planeacion_favor_40: number;
  planeacion_contra_41: number;
  rt_neto_110: number;
  neto_contable_111: number;
  utilidad_neta_edo_resultados: number | null;
  diferencia_vs_edo_resultados: number;
  estatus_vs_edo_resultados: 'OK' | 'ERROR';
  ajuste_favor_aud_42: number;
  ajuste_contra_aud_43: number;
  res_pre_bal_div_112: number;
  res_rev_bal_div_113: number;
  res_tot_bal_div_114: number;
}

export interface CedulaOtrosResponse {
  unidad_operativa: UnidadOperativa;
  periodo: PeriodoResumen;
  impuestos: ImpuestosSection;
  utilidad_extraordinaria: UtilidadExtraordinariaSection;
  otros_ingresos_rt_no_ubo: OtrosRtNoUboSection;
  gastos_prorrateados: GastosProrrateadosSection;
  conciliacion_efe: ConciliacionEfeSection;
  planeacion_favor: PlaneacionFavorSection;
  planeacion_contra: PlaneacionContraSection;
  auditoria_y_bancos: AuditoriaYBancosSection;
  resumen_cascada_final: ResumenCascadaFinalSection;
}

export interface GuardarCedulaOtrosPayload {
  gastos_prorrateados_base: number;
  total_efe_reporte_pesos: number;
  saldo_bancos_edo_cta: number;
  ajuste_favor_auditoria: number;
  ajuste_contra_auditoria: number;
  impuestos: Array<{
    concepto_id: number;
    contable?: number;
    ajuste_otros: number;
    planeacion_favor: number;
  }>;
  utilidad_extraordinaria: Array<{
    concepto_id: number;
    importe_neto: number;
  }>;
  otros_rt_no_ubo: Array<{
    concepto_id: number;
    importe_neto: number;
  }>;
  planeacion_favor: Array<{
    concepto_id: number;
    importe_neto: number;
  }>;
  planeacion_contra: Array<{
    concepto_id: number;
    importe_neto: number;
  }>;
}
