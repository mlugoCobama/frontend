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

export interface ParametrosMesIngresos {
  dias_habiles: number;
  precio_publico_c_iva: number;
  precio_publico_s_iva: number;
}

export interface CanalVentaRow {
  rubro_ubo_id: number;
  es_efe: boolean;
  concepto: string;
  importe_pesos: number;
  volumen_kg_lt: number;
  unitario: number;
  calidad_vta: number;
}

export interface SubtotalVentaCanal {
  importe_pesos: number;
  volumen_kg_lt: number;
  unitario: number;
  calidad_vta: number;
}

export interface CuadreContableVentas {
  ingreso_pago_coms_rt: number;
  desctos_bonif_804: number;
  ingresos_venta_contado_0702_1: number;
  ingresos_venta_credito_0702_2: number;
  diferencia_vs_contabilidad: number;
}

export interface ValidacionReporteEfe {
  total_efe_segun_reporte: number;
  diferencia_vs_reporte: number;
  estatus: 'OK' | 'ERROR';
}

export interface VentasNormalesSection {
  canales: CanalVentaRow[];
  subtotal: SubtotalVentaCanal;
  cuadre_contable: CuadreContableVentas;
}

export interface VentasEfeSection {
  canales: CanalVentaRow[];
  subtotal: SubtotalVentaCanal;
  validacion_reporte: ValidacionReporteEfe;
}

export interface VentasIntercompaniasSection {
  intercias: CanalVentaRow;
  ventas_intercias_plan_favor: number;
  cuenta_0702_8000_contable: number;
  diferencia_vs_contabilidad: number;
}

export interface CuadreVolumenOperativo {
  total_venta_vol: number;
  venta_segun_informe_diario_vol: number;
  diferencia_rto_vol: number;
  diferencia_vs_efe_vol: number;
  estatus: 'OK' | 'ERROR';
}

export interface ConceptoOtroIngresoRow {
  concepto_id: number;
  codigo_cuenta: string;
  concepto_nombre: string;
  rubro_ubo_id: number;
  contable: number;
  ajuste_otros_ingresos: number;
  plan_a_favor: number;
  total: number;
}

export interface SubtotalOtrosIngresos {
  contable: number;
  ajuste_otros_ingresos: number;
  plan_a_favor: number;
  total: number;
}

export interface CuadreContable704 {
  suma_contable_cedula: number;
  cuenta_704_balanza: number;
  diferencia_vs_contabilidad: number;
  estatus: 'OK' | 'ERROR';
}

export interface OtrosIngresosSection {
  conceptos_varios: ConceptoOtroIngresoRow[];
  subtotal_varios: SubtotalOtrosIngresos;
  productos_financieros: ConceptoOtroIngresoRow;
  cuadre_contable_704: CuadreContable704;
}

export interface CedulaIngresosResponse {
  unidad_operativa: UnidadOperativa;
  periodo: PeriodoResumen;
  parametros_mes: ParametrosMesIngresos;
  ventas_normales: VentasNormalesSection;
  ventas_efe: VentasEfeSection;
  ventas_intercompanias: VentasIntercompaniasSection;
  cuadre_volumen_operativo: CuadreVolumenOperativo;
  otros_ingresos: OtrosIngresosSection;
}

export interface GuardarVentaCanalItem {
  rubro_ubo_id: number;
  es_efe: boolean;
  importe_pesos: number;
  volumen_kg_lt: number;
}

export interface GuardarOtroIngresoItem {
  concepto_id: number;
  contable?: number;
  ajuste_otros_ingresos: number;
  plan_a_favor: number;
}

export interface GuardarCedulaIngresosPayload {
  dias_habiles: number;
  precio_publico_c_iva: number;
  ingreso_pago_coms_rt: number;
  total_efe_segun_reporte: number;
  ventas_intercias_plan_favor: number;
  venta_informe_diario_vol: number;
  ventas: GuardarVentaCanalItem[];
  otros_ingresos: GuardarOtroIngresoItem[];
}
