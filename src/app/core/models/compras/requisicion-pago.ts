
export interface PartidaRequisicionPagoPayload {
  obligacion_id: number | null;
  monto_a_pagar: number;
  prioridad_corte: number;
  observaciones_pago: string | null;
}

export interface CrearRequisicionPagoPayload {
  empresa: string | number;
  fecha_programada_pago: string;
  institucion_financiera_pago: string;
  cuenta_contable_pago: string;
  observaciones_tesoreria: string | null;
  partidas: PartidaRequisicionPagoPayload[];
}

export type TipoGerenciaAutorizacion = 'gerencia_administrativa' | 'gerencia_general';

export interface UsuarioFirmaCorte {
  id: number;
  name: string;
}

export interface RequisicionPagoCorte {
  id: number;
  folio_corte: string;
  empresa: string;
  fecha_elaboracion: string;
  fecha_programada_pago: string;
  institucion_financiera_pago: string;
  cuenta_contable_pago: string;
  observaciones_tesoreria?: string;
  monto_total: number;
  estatus_id?: number;
  estatus: string;
  solicita?: UsuarioFirmaCorte | null;
  reviso?: UsuarioFirmaCorte | null;
  autorizo?: UsuarioFirmaCorte | null;
  aplico?: UsuarioFirmaCorte | null;
  pagos?: RequisicionPago[];
  detalles?: RequisicionPago[];
}

export interface RequisicionPago {
  id?: number;
  obligacion_id?: number;
  detalleId?: number;
  seleccionado: boolean;
  descripcion: string;
  cuentaContable: string;
  empresa: string;
  tipoComprobante: string;
  folio: string;
  origen: string;
  rfcProveedor: string;
  beneficiario: string;
  banco: string;
  cuenta: string;
  valorFactura: number;
  saldoPendiente?: number;
  montoAPagar?: number;
  metodoPago: string;
  observaciones: string;
  estatus?: number;
  estatusLinea?: number;
  referenciaBancaria?: string | null;
  fechaPagoReal?: string | null;
  recuperable: boolean;
}

export interface RequisicionPagoFila extends RequisicionPago {
  claveGrupo: string;
  totalAPagar: number;
  rowspan: number;
  mostrarTotal: boolean;
  errorObservacion?: boolean;
}
