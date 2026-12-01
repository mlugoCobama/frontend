export interface EmpresaInfo {
  id: number;
  codigo: string;
  razon_social: string;
  consolidado?: string | null;
}

export interface UnidadOperativa {
  id: number;
  empresa_id: number;
  giro_id: number;
  codigo: string;
  nombre: string;
  unidad_medida: 'KG' | 'LT' | 'UNIDADES';
  consolidado?: string | null;
  empresa?: EmpresaInfo;
}

export interface FilaBalanza {
  cuentacontable: string;
  cuenta_contable?: string;
  descripcion: string;
  saldoinicial: string | number;
  cargos: string | number;
  abonos: string | number;
  ultimonivel: 'S' | 'N' | string;
  nivel: number;
  saldofinal: string | number;
  diferencia: string | number;
  porcentajediferencia: string | number;
}

export interface PeriodoInfo {
  id: number;
  unidad_operativa_id: number;
  anio: number;
  mes: number;
  estatus: 'ABIERTO' | 'CERRADO' | 'AUDITADO';
}

export interface ValidacionesCuadre {
  costo_vs_contabilidad: {
    costo_cedula: number;
    costo_contable: number;
    diferencia: number;
    estatus: 'OK' | 'ERROR';
  };
  volumen_vs_informe_diario: {
    volumen_total_cedula: number;
    volumen_informe: number;
    volumen_efe: number;
    diferencia_neta: number;
    estatus: 'OK' | 'ERROR';
  };
}

export interface SincronizarBalanzaResponse {
  message?: string;
  periodo: PeriodoInfo;
  unidad_operativa?: UnidadOperativa;
  modo_balanza?: 'CONSOLIDADA' | 'INDIVIDUAL';
  consolidado?: string | null;
  cuentas_procesadas: number;
  validaciones?: ValidacionesCuadre;
  balanza: FilaBalanza[];
}
