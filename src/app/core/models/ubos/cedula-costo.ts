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

export interface ProveedorGas {
  id: number;
  giro_id: number;
  clave: string;
  nombre: string;
  tipo_compra: 'INVALLE_SONI' | 'TERCERO' | 'INTERCOMPANIA';
  cuenta_pasivo_contable: string | null;
  rubro_ubo_id: number;
  orden_visual: number;
  activo: boolean;
}

export type SeccionCompraClave =
  | 'COMPRAS_INVALLE_SONI'
  | 'COMPRAS_TERCEROS'
  | 'OTROS_AJUSTES'
  | 'NOTA_CREDITO_TRAGAMEX'
  | 'COMPRAS_EN_TRANSITO'
  | 'PLAN_EN_CONTRA'
  | 'NOTAS_CREDITO_COMPRAS';

export interface EmbarqueCompraRow {
  id?: number;
  proveedor_id: number | null;
  proveedor_nombre?: string | null;
  seccion: SeccionCompraClave;
  descripcion: string;
  folio_embarque?: string | null;
  precio_unitario: number;
  flete: number;
  margen: number;
  sobre_precio: number;
  total_pv: number;
  volumen_kg_lt: number;
  importe_pesos: number;
  embarque_origen_id?: number | null;
  es_reverso_automatico?: boolean;
}

export interface SubtotalVolumenPesos {
  volumen_kg_lt: number;
  importe_pesos: number;
}

export interface SeccionCompraData {
  seccion: SeccionCompraClave;
  renglones: EmbarqueCompraRow[];
  subtotal: SubtotalVolumenPesos;
}

export interface TotalComprasResumen {
  volumen_kg_lt: number;
  importe_pesos: number;
  unitario: number;
}

export interface SeccionesComprasGroup {
  compras_invalle_soni: SeccionCompraData;
  compras_terceros: SeccionCompraData;
  otros_ajustes: SeccionCompraData;
  nota_credito_tragamex: SeccionCompraData;
  compras_en_transito: SeccionCompraData;
  total_compras: TotalComprasResumen;
  plan_en_contra: SeccionCompraData;
  notas_credito_compras: SeccionCompraData;
}

export interface ResumenProveedorRow {
  proveedor_id: number;
  rubro_ubo_id: number;
  clave: string;
  nombre: string;
  tipo_compra: string;
  volumen_kg_lt: number;
  importe_pesos: number;
  unitario: number;
}

export interface RenglonCostoInventario {
  cuenta?: string;
  pesos: number;
  vol: number;
  uni: number;
}

export interface RenglonComprasDeterminacion {
  compras_brutas_pesos: number;
  pesos: number;
  vol: number;
  uni: number;
}

export interface ValidacionContabilidadCosto {
  compras_plan_en_contra_pesos: number;
  costo_segun_contabilidad_802: number;
  descuentos_compra_706_pesos: number;
  diferencia_vs_contabilidad: number;
  estatus: 'OK' | 'ERROR';
}

export interface DeterminacionCostoSection {
  inventario_inicial: RenglonCostoInventario;
  compras: RenglonComprasDeterminacion;
  notas_credito_pesos: number;
  descuentos_compra_pesos: number;
  autoconsumo: RenglonCostoInventario;
  disponible: RenglonCostoInventario;
  inventario_final: RenglonCostoInventario;
  costo_de_venta: RenglonCostoInventario;
  validacion_contabilidad: ValidacionContabilidadCosto;
}

export interface EficienciaOperativaSection {
  total_ventas_vol: number;
  eficiencia_vol: number;
  eficiencia_porcentaje: number;
  segun_informe_diario: number;
  diferencia_rto_efe: number;
  diferencia_final: number;
  estatus: 'OK' | 'ERROR';
}

export interface CedulaCostoResponse {
  unidad_operativa: UnidadOperativa;
  periodo: PeriodoResumen;
  catalogo_proveedores: ProveedorGas[];
  secciones_compras: SeccionesComprasGroup;
  resumen_por_proveedor: ResumenProveedorRow[];
  determinacion_costo: DeterminacionCostoSection;
  eficiencia_operativa: EficienciaOperativaSection;
}

export interface GuardarEmbarqueCompraItem {
  proveedor_id: number | null;
  seccion: SeccionCompraClave;
  descripcion: string;
  folio_embarque?: string | null;
  precio_unitario: number;
  flete: number;
  margen: number;
  sobre_precio: number;
  volumen_kg_lt: number;
  importe_pesos: number;
}

export interface GuardarCedulaCostoPayload {
  inv_inicial_vol: number;
  inv_inicial_pesos: number;
  descuentos_compra_pesos: number;
  autoconsumo_vol: number;
  autoconsumo_pesos: number;
  inv_final_vol: number;
  inv_final_pesos: number;
  costo_contable_802: number;
  eficiencia_informe_diario_vol: number;
  embarques: GuardarEmbarqueCompraItem[];
}
