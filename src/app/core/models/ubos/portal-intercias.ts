export type TipoCuentaIntercia =
  | 'CLIENTES'
  | 'DEUDORES'
  | 'PROVEEDORES'
  | 'ACREEDORES'
  | 'APORTACIONES'
  | 'INVERSIONES'
  | 'CUENTA_PUENTE'
  | 'OTROS';

export type NaturalezaIntercia =
  | 'POR_COBRAR'
  | 'POR_PAGAR'
  | 'CAPITAL_APORTACIONES'
  | 'PUENTE_OTROS';

export type TipoCoincidencia = 'EXACTA' | 'NORMALIZADA' | 'SIN_SUFIJO_LEGAL';

export type EstatusConciliacion =
  | 'CONCILIADO'
  | 'DIFERENCIA'
  | 'SIN_BALANZA_CONTRAPARTE';

export type GrupoNegocioIntercia =
  | 'GAS'
  | 'AUTOS'
  | 'CORPORATIVO'
  | 'INMOBILIARIA'
  | 'OTRO';

export interface GiroOption {
  id: number;
  codigo: string;
  nombre: string;
}

export interface UnidadOperativaOption {
  id: number;
  empresa_id: number;
  giro_id: number;
  codigo: string;
  nombre: string;
}

export interface SubcuentaIntercia {
  cuenta_contable: string;
  descripcion: string;
  saldo_inicial: number;
  cargos: number;
  abonos: number;
  saldo_final: number;
  diferencia: number;
}

export interface CoincidenciaIntercia {
  periodo_id: number;
  unidad_operativa_id: number;
  unidad_codigo: string;
  empresa_origen: string;
  empresa_origen_razon: string;
  empresa_origen_intercia_id: number | null;
  empresa_origen_canonica: string;
  cuenta_contable: string;
  cuenta_mayor: string;
  cuenta_mayor_descripcion: string;
  descripcion_balanza: string;
  intercia_empresa_id: number;
  empresa_destino_canonica: string;
  grupo_negocio_destino: GrupoNegocioIntercia;
  alias_coincidencia: string;
  tipo_coincidencia: TipoCoincidencia;
  tipo_cuenta: TipoCuentaIntercia;
  naturaleza_intercia: NaturalezaIntercia;
  prefijo_tipo_cta: string | null;
  en_catalogo_tipo_cta: boolean;
  es_misma_empresa: boolean;
  sin_movimiento: boolean;
  saldo_inicial: number;
  cargos: number;
  abonos: number;
  saldo_final: number;
  diferencia: number;
  subcuentas: SubcuentaIntercia[];
}

export interface EmpresaSincronizadaInfo {
  periodo_id: number;
  unidad_operativa_id: number;
  codigo: string;
  nombre: string;
  razon_social: string;
  intercia_empresa_id: number | null;
  nombre_canonico: string;
  estatus_periodo: string;
  total_cuentas: number;
  coincidencias_count: number;
  sin_homologar_count: number;
}

export interface ResumenContraparteItem {
  intercia_empresa_id: number;
  empresa_canonica: string;
  grupo_negocio: GrupoNegocioIntercia;
  total_cuentas: number;
  empresas_origen: string[];
  saldo_inicial: number;
  cargos: number;
  abonos: number;
  saldo_final: number;
  por_cobrar_final: number;
  por_pagar_final: number;
}

export interface CuentaLadoCruce {
  cuenta_contable: string;
  descripcion_balanza: string;
  tipo_cuenta: TipoCuentaIntercia;
  en_catalogo_tipo_cta: boolean;
  saldo_inicial: number;
  cargos: number;
  abonos: number;
  saldo_final: number;
  subcuentas: SubcuentaIntercia[];
}

export interface LadoCruce {
  total_cuentas: number;
  saldo_inicial: number;
  cargos: number;
  abonos: number;
  saldo_final: number;
  por_cobrar_final: number;
  por_pagar_final: number;
  cuentas: CuentaLadoCruce[];
}

export interface ConciliacionParItem {
  par_key: string;
  empresa_a_id: number | null;
  empresa_a: string;
  a_sincronizada: boolean;
  empresa_b_id: number | null;
  empresa_b: string;
  b_sincronizada: boolean;
  lado_a: LadoCruce;
  lado_b: LadoCruce;
  diferencia_saldo_final: number;
  diferencia_mov_mes: number;
  estatus: EstatusConciliacion;
}

export interface CeldaMatrizIntercia {
  saldo_final: number;
  cargos: number;
  abonos: number;
  cuentas: number;
}

export interface FilaMatrizIntercia {
  empresa_origen: string;
  valores: { [empresaDestino: string]: CeldaMatrizIntercia | null };
  total_fila: number;
}

export interface MatrizSaldosIntercia {
  columnas_destino: string[];
  filas: FilaMatrizIntercia[];
}

export interface CuentaSinHomologar {
  unidad_operativa_id: number;
  empresa_origen: string;
  empresa_origen_canonica: string;
  cuenta_contable: string;
  descripcion_balanza: string;
  nombre_normalizado: string;
  tipo_cuenta: TipoCuentaIntercia;
  saldo_inicial: number;
  cargos: number;
  abonos: number;
  saldo_final: number;
}

export interface KpisIntercias {
  empresas_sincronizadas: number;
  total_coincidencias: number;
  contrapartes_detectadas: number;
  saldo_por_cobrar: number;
  saldo_por_pagar: number;
  saldo_otros: number;
  saldo_neto_total: number;
  total_cargos_mes: number;
  total_abonos_mes: number;
  pares_conciliados: number;
  pares_con_diferencia: number;
  pares_sin_contraparte: number;
  cuentas_sin_homologar: number;
}

export interface ResumenInterciasResponse {
  filtros_aplicados: {
    anio: number | null;
    mes: number | null;
    giro_id: number | null;
    unidad_operativa_id: number | null;
    intercia_empresa_id: number | null;
    tipo_cuenta: string | null;
    solo_tipo_cta: boolean;
    incluir_misma_empresa: boolean;
    ocultar_sin_movimiento: boolean;
  };
  kpis: KpisIntercias;
  empresas_sincronizadas: EmpresaSincronizadaInfo[];
  coincidencias: CoincidenciaIntercia[];
  resumen_contrapartes: ResumenContraparteItem[];
  conciliacion_pares: ConciliacionParItem[];
  matriz_saldos: MatrizSaldosIntercia;
  sin_homologar: CuentaSinHomologar[];
}

export interface CatInterciaAliasItem {
  id: number;
  intercia_empresa_id: number;
  nombre_alias: string;
  nombre_normalizado: string;
  solo_prefijo_cuenta: string;
  activo: boolean;
}

export interface CatInterciaEmpresaItem {
  id: number;
  nombre_canonico: string;
  nombre_normalizado: string;
  empresa_id: number | null;
  grupo_negocio: GrupoNegocioIntercia;
  activo: boolean;
  aliases: CatInterciaAliasItem[];
}

export interface CatInterciaTipoCuentaItem {
  id: number;
  prefijo_cuenta: string;
  tipo_cuenta: TipoCuentaIntercia;
  naturaleza_intercia: NaturalezaIntercia;
  activo: boolean;
}

export interface CatalogoInterciasResponse {
  empresas: CatInterciaEmpresaItem[];
  tipos_cuenta: CatInterciaTipoCuentaItem[];
  totales: {
    empresas: number;
    aliases: number;
    tipos_cuenta: number;
  };
}
