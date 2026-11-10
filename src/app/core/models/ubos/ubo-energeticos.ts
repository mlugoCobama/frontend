export interface UnidadOperativa {
  id: number;
  empresa_id: number;
  giro_id: number;
  codigo: string;
  nombre: string;
  unidad_medida: 'KG' | 'LT' | 'UNIDADES';
  empresa?: {
    id: number;
    codigo: string;
    razon_social: string;
  };
}

export type TipoComparativoUbo = 'MES_ANTERIOR' | 'ANIO_ANTERIOR' | 'ACUMULADO';

export type SeccionRubroUbo =
  | 'ENCABEZADO'
  | 'VENTAS'
  | 'OTROS_INGRESOS'
  | 'COSTO'
  | 'UTILIDAD_BRUTA'
  | 'GASTOS'
  | 'UBO'
  | 'POST_UBO'
  | 'UBO_NETO'
  | 'OTROS'
  | 'UNO'
  | 'EFE'
  | 'PLANEACION'
  | 'RT_NETO'
  | 'NETO_CONTABLE'
  | 'AUDITORIA'
  | 'BALANCE_DIV'
  | 'COMPRAS_PROVEEDOR';

export type TipoRenglonUbo =
  | 'KPI_ENCABEZADO'
  | 'CAPTURA_O_CEDULA'
  | 'SUBTOTAL_SECCION'
  | 'TOTAL_CASCADA'
  | 'PROVEEDOR_DESGLOSE'
  | 'INDICADOR_ESPECIAL';

export interface ValoresUboCelda {
  pesos: number;
  volumen: number;
  uni: number;
}

export interface DiferenciaUboCelda extends ValoresUboCelda {
  porcentaje_pesos: number;
  porcentaje_volumen: number;
}

export interface RenglonComparativoUbo {
  rubro_id: number;
  codigo_bd_excel: number | null;
  codigo_kg_excel?: string | null;
  codigo_bd_texto?: string | null;
  etiqueta_seccion?: string | null;
  signo_cascada?: string | null;
  signo_rubro?: string | null;
  clave: string;
  nombre: string;
  seccion: SeccionRubroUbo;
  tipo_renglon: TipoRenglonUbo;
  signo: string;
  maneja_volumen: boolean;
  es_porcentaje_volumen?: boolean;
  denominador_uni: 'VOLUMEN_PROPIO' | 'SUBTOTAL_VENTAS_VOL' | 'DIAS_MES' | 'NINGUNO';
  orden_visual: number;
  actual: ValoresUboCelda;
  comparado: ValoresUboCelda;
  diferencia: DiferenciaUboCelda;
  acumulado_actual: ValoresUboCelda;
  acumulado_comparado: ValoresUboCelda;
  promedio_acumulado?: ValoresUboCelda;
}

export interface EncabezadoDiasUbo {
  codigo_bd_texto: string;
  etiqueta_unidad_dia: string;
  no_meses_operados: number;
  actual: {
    dias: number;
    vol_por_dia: number;
  };
  comparado: {
    dias: number;
    vol_por_dia: number;
  };
  diferencia: {
    dias: number;
    vol_por_dia: number;
  };
  acumulado: {
    dias: number;
    vol_por_dia: number;
  };
}

export interface PeriodoComparativoInfo {
  id?: number | null;
  anio: number;
  mes: number;
  tipo?: TipoComparativoUbo;
  estatus?: 'ABIERTO' | 'CERRADO' | 'AUDITADO';
  calculado_at?: string | null;
}

export interface KpisResumenUbo {
  dias_mes: RenglonComparativoUbo | null;
  subtotal_ventas: RenglonComparativoUbo | null;
  rto?: RenglonComparativoUbo | null;
  total_ingresos: RenglonComparativoUbo | null;
  total_costo: RenglonComparativoUbo | null;
  efic?: RenglonComparativoUbo | null;
  utilidad_bruta: RenglonComparativoUbo | null;
  total_gastos: RenglonComparativoUbo | null;
  ubo: RenglonComparativoUbo | null;
  ubo_neto: RenglonComparativoUbo | null;
  uno: RenglonComparativoUbo | null;
  neto_contable: RenglonComparativoUbo | null;
}

export interface ComparativoUboResponse {
  planta: UnidadOperativa;
  periodo_actual: PeriodoComparativoInfo;
  periodo_comparado: PeriodoComparativoInfo;
  encabezado_dias?: EncabezadoDiasUbo;
  kpis_resumen?: KpisResumenUbo;
  renglones: RenglonComparativoUbo[];
}

export interface CeldaSabanaMes {
  mes_pesos: number;
  mes_volumen: number;
  mes_uni: number;
  acum_pesos: number;
  acum_volumen: number;
  acum_uni: number;
}

export interface RenglonSabanaAnualUbo {
  rubro_id: number;
  codigo_bd_excel?: number | null;
  clave: string;
  nombre: string;
  seccion: SeccionRubroUbo;
  tipo_renglon: TipoRenglonUbo;
  signo: string;
  maneja_volumen: boolean;
  denominador_uni?: string;
  orden_visual?: number;
  acumulado_corte: {
    pesos: number;
    volumen: number;
    uni: number;
    promedio_pesos: number;
    promedio_volumen: number;
  };
  meses: { [mes: number]: CeldaSabanaMes };
}

export interface SabanaAnualUboResponse {
  planta: UnidadOperativa;
  anio: number;
  ultimo_mes_operado: number;
  renglones: RenglonSabanaAnualUbo[];
}

export interface SubcuentaBalanzaDrillDown {
  cuenta_contable: string;
  descripcion: string;
  cargos: number;
  abonos: number;
  neto_mes: number;
}

export interface DrillDownUboResponse {
  tipo_drilldown:
    | 'CEDULA_GASTOS_6_COLUMNAS'
    | 'CEDULA_COMPRAS_EMBARQUES'
    | 'CEDULA_OTROS_RUBROS'
    | 'CEDULA_VENTAS_DETALLE'
    | 'CEDULA_COSTO_INVENTARIO';
  planta: string;
  periodo: string;
  rubro: {
    id: number;
    clave: string;
    nombre: string;
    seccion: string;
    signo: string;
  };
  resumen_celda?: {
    mes_pesos: number;
    mes_volumen: number;
    mes_uni: number;
    acum_pesos: number;
    acum_volumen: number;
    acum_uni: number;
  } | null;
  totales_cedula: Record<string, number>;
  renglones: any[];
}
