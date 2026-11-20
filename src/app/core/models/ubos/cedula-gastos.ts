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

export interface CuadreContableSuperior {
  cuenta_806_gastos_oper: number;
  cuenta_808_gastos_financ: number;
  total_gastos_segun_cedula: number;
  diferencia_contable: number;
  estatus_contable: 'OK' | 'ERROR';
  total_columna_rt_cedula: number;
  total_gastos_rt_efe: number;
  total_ingresos_rt_efe: number;
  diferencia_rt: number;
  estatus_rt: 'OK' | 'ERROR';
}

export interface ConceptoGastoRow {
  concepto_id: number;
  cedula:
    | 'CEDULA_GASTOS_OPERATIVOS'
    | 'CEDULA_GASTOS_RT_EGRESOS'
    | 'CEDULA_GASTOS_RT_INGRESOS'
    | 'CEDULA_GASTOS_POST_UBO';
  codigo_cuenta: string | null;
  concepto_nombre: string;
  rubro_ubo_id: number;
  naturaleza_contable?: string;
  grupo_rubro_clave: string;
  grupo_rubro_nombre: string;
  contable: number;
  ajuste_gastos: number;
  conciliable_ubo: number;
  planeacion_contra: number;
  rt: number;
  total: number;
}

export interface SubtotalSeisColumnas {
  contable: number;
  ajuste_gastos: number;
  conciliable_ubo: number;
  planeacion_contra: number;
  rt: number;
  total: number;
}

export interface GrupoGastoCedula {
  rubro_ubo_id: number;
  grupo_clave?: string;
  grupo_nombre: string;
  conceptos: ConceptoGastoRow[];
  subtotal: SubtotalSeisColumnas;
}

export interface TotalesGastosUbo {
  contable: number;
  ajuste_gastos: number;
  conciliable_ubo: number;
  planeacion_contra: number;
  rt: number;
  total_ubo: number;
}

export interface GastosDespuesDeUboSection {
  grupos: GrupoGastoCedula[];
  subtotal: SubtotalSeisColumnas;
}

export interface CedulaGastosResponse {
  unidad_operativa: UnidadOperativa;
  periodo: PeriodoResumen;
  cuadre_contable_superior: CuadreContableSuperior;
  grupos_gastos_operativos: GrupoGastoCedula[];
  egresos_efe_rt: GrupoGastoCedula;
  otros_ingresos_efe_rt: GrupoGastoCedula;
  totales_gastos_ubo: TotalesGastosUbo;
  gastos_despues_de_ubo: GastosDespuesDeUboSection;
}

export interface GuardarConceptoGastoItem {
  concepto_id: number;
  contable?: number;
  ajuste_gastos: number;
  conciliable_ubo: number;
  planeacion_contra: number;
  rt: number;
}

export interface GuardarCedulaGastosPayload {
  total_gastos_rt_efe?: number;
  total_ingresos_rt_efe?: number;
  gastos: GuardarConceptoGastoItem[];
}
