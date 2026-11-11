export interface PlantaCatalogoItem {
  id: number;
  codigo: string;
  nombre: string;
  unidad_medida: 'KG' | 'LT' | 'UNIDADES';
  orden_consolidado: number;
}

export interface MetricaPeriodoUbo {
  actual_pesos: number;
  actual_volumen: number;
  actual_uni: number;
  comp_pesos: number;
  comp_volumen: number;
  comp_uni: number;
  dif_pesos: number;
  dif_volumen: number;
  dif_uni: number;
  pct_pesos: number;
  pct_volumen: number;
}

export interface RubroMetricaDashboard {
  rubro_id: number;
  clave: string;
  nombre: string;
  seccion: string;
  signo: string;
  mes: MetricaPeriodoUbo;
  acumulado: MetricaPeriodoUbo;
}

export interface KpiPrincipalItem extends RubroMetricaDashboard {
  etiqueta: string;
  margen_sobre_venta_mes?: number;
  margen_sobre_venta_acum?: number;
  total_ingresos_mes?: number;
  total_ingresos_acum?: number;
  dias_mes_actual?: number;
  dias_acum_actual?: number;
  promedio_diario_mes?: number;
  promedio_diario_comp?: number;
  promedio_diario_acum?: number;
}

export interface KpisPrincipalesDashboard {
  ventas_pesos: KpiPrincipalItem;
  ventas_volumen: KpiPrincipalItem;
  ub: KpiPrincipalItem;
  gastos: KpiPrincipalItem;
  ubo: KpiPrincipalItem;
  uno: KpiPrincipalItem;
}

export interface PuntoTendenciaAnual {
  mes: number;
  mes_corto: string;
  ventas_pesos: number;
  ventas_volumen: number;
  ventas_uni: number;
  costo_pesos: number;
  ub_pesos: number;
  ub_uni: number;
  gastos_pesos: number;
  gastos_uni: number;
  ubo_pesos: number;
  ubo_uni: number;
  uno_pesos: number;
  uno_uni: number;
}

export interface CanalVentaDashboard extends RubroMetricaDashboard {
  participacion_vol_mes: number;
  participacion_vol_acum: number;
}

export interface GastoOperativoSemaforo extends RubroMetricaDashboard {
  pct_sobre_gasto_total_mes: number;
}

export type CuadrantePlanta =
  | 'ESTRELLA'
  | 'GIGANTE_INEFICIENTE'
  | 'NICHO_RENTABLE'
  | 'CRITICA';

export interface BenchmarkingPlantaValores {
  ventas_pesos: number;
  ventas_volumen: number;
  ventas_uni: number;
  venta_diaria_vol?: number;
  ub_pesos: number;
  ub_uni: number;
  gastos_pesos: number;
  gastos_uni: number;
  ubo_pesos: number;
  ubo_uni: number;
  uno_pesos: number;
  uno_uni: number;
  margen_ubo_pct: number;
  margen_uno_pct: number;
}

export interface BenchmarkingPlantaItem {
  unidad_operativa_id: number;
  codigo: string;
  nombre: string;
  orden_consolidado: number;
  cuadrante: CuadrantePlanta;
  mes: BenchmarkingPlantaValores;
  acumulado: BenchmarkingPlantaValores;
}

export interface PasoCascadaFinanciera {
  paso: number;
  clave: string;
  etiqueta: string;
  tipo:
    | 'TOTAL_INICIAL'
    | 'EGRESO'
    | 'SUBTOTAL'
    | 'SUBTOTAL_DESTACADO'
    | 'AJUSTE'
    | 'TOTAL_FINAL'
    | 'TOTAL_CONTABLE';
  mes_pesos: number;
  mes_uni: number;
  acum_pesos: number;
  acum_uni: number;
}

export interface ParetoGastoItem extends RubroMetricaDashboard {
  pct_del_gasto_mes: number;
  conciliacion_mes: {
    importe_contable: number;
    ajuste_gastos: number;
    conciliable_ubo: number;
    planeacion_contra: number;
    importe_rt: number;
    total_ubo: number;
  };
}

export interface AbastoProveedorItem extends RubroMetricaDashboard {
  participacion_compras_vol_mes: number;
}

export interface ControlCierrePlantaItem {
  unidad_operativa_id: number;
  codigo: string;
  nombre: string;
  estatus: 'ABIERTO' | 'CERRADO' | 'AUDITADO' | 'SIN_ABRIR';
  dias_habiles: number;
  precio_publico_c_iva: number;
  venta_cedula_vol: number;
  venta_informe_diario_vol: number;
  dif_volumen_diario: number;
  costo_ubo_pesos: number;
  costo_contable_802: number;
  dif_costo_contable: number;
  saldo_bancos_edo_cta: number;
  neto_contable_pesos: number;
  res_tot_bal_div_pesos: number;
}

export interface DashboardDireccionResponse {
  alcance: {
    es_consolidado: boolean;
    unidad_operativa_id: number | null;
    titulo: string;
    unidad_medida: 'KG' | 'LT' | 'UNIDADES';
    anio_actual: number;
    mes_actual: number;
    anio_comparado: number;
    mes_comparado: number;
    tipo_comparativo: 'MES_ANTERIOR' | 'ANIO_ANTERIOR';
  };
  plantas_catalogo: PlantaCatalogoItem[];
  kpis_principales: KpisPrincipalesDashboard;
  tendencia_anual: PuntoTendenciaAnual[];
  vista_operativa: {
    ritmo_y_eficiencia: {
      dias_habiles_mes: number;
      venta_diaria_mes_vol: number;
      venta_diaria_comp_vol: number;
      eficiencia_pct_mes: number;
      eficiencia_pesos_mes: number;
      eficiencia_pct_acum: number;
      rto_efe_pct_mes: number;
      rto_efe_pesos_punto: number;
      autoconsumo: RubroMetricaDashboard;
    };
    mezcla_canales: CanalVentaDashboard[];
    semaforo_gastos_operativos: GastoOperativoSemaforo[];
    promedios_grupo: {
      volumen_mes: number;
      ubo_uni_mes: number;
      gasto_uni_mes: number;
    };
    benchmarking_plantas: BenchmarkingPlantaItem[];
  };
  vista_administrativa: {
    cascada_financiera: PasoCascadaFinanciera[];
    pareto_gastos: ParetoGastoItem[];
    abasto_proveedores: AbastoProveedorItem[];
    bonificacion_invalle: RubroMetricaDashboard;
    efe_neto: RubroMetricaDashboard;
    rt_neto: RubroMetricaDashboard;
    neto_contable: RubroMetricaDashboard;
    control_cierre_plantas: ControlCierrePlantaItem[];
  };
}
