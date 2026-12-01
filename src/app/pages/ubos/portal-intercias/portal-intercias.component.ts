import { Component } from '@angular/core';

import {
  CatalogoInterciasResponse,
  CatInterciaEmpresaItem,
  CoincidenciaIntercia,
  ConciliacionParItem,
  CuentaSinHomologar,
  EstatusConciliacion,
  GiroOption,
  GrupoNegocioIntercia,
  ResumenInterciasResponse,
  TipoCuentaIntercia,
  UnidadOperativaOption,
} from '../../../core/models/ubos/portal-intercias';
import { PortalInterciasService } from '../../../core/services/ubos/portal-intercias.service';

export type TabPortalIntercias =
  | 'COINCIDENCIAS'
  | 'CONCILIACION'
  | 'MATRIZ'
  | 'SIN_HOMOLOGAR'
  | 'CATALOGO';

@Component({
  selector: 'app-portal-intercias',
  templateUrl: './portal-intercias.component.html',
  styleUrl: './portal-intercias.component.css'
})
export class PortalInterciasComponent {
  // Filtros principales
  giros: GiroOption[] = [];
  unidadesOperativas: UnidadOperativaOption[] = [];
  giroSeleccionadoId: number = 0; // 0 = Todos los giros
  unidadOperativaId: number = 0;  // 0 = Todas las empresas sincronizadas
  interciaEmpresaId: number = 0;  // 0 = Todas las contrapartes
  tipoCuentaFiltro: string = '';
  anioSeleccionado: number = new Date().getFullYear();
  mesSeleccionado: number = 9;

  soloTipoCta: boolean = false;
  ocultarSinMovimiento: boolean = true;
  incluirMismaEmpresa: boolean = false;

  // Navegación por pestañas
  tabActiva: TabPortalIntercias = 'COINCIDENCIAS';

  // Búsquedas locales instantáneas
  busquedaDetalle: string = '';
  filtroEstatusCruce: '' | EstatusConciliacion = '';
  busquedaCatalogo: string = '';

  // Estado de datos
  resumen?: ResumenInterciasResponse;
  catalogo?: CatalogoInterciasResponse;
  modoSimulacionCsv: boolean = false;

  // Filas expandidas (subcuentas y pares de conciliación)
  coincidenciasExpandidas = new Set<string>();
  paresExpandidos = new Set<string>();

  // Estados UI
  cargando: boolean = false;
  cargandoCatalogo: boolean = false;
  guardando: boolean = false;
  mensajeExito: string = '';
  mensajeError: string = '';

  // Modal de homologación rápida desde "Sin Homologar"
  modalHomologarAbierto: boolean = false;
  alertaSeleccionada: CuentaSinHomologar | null = null;
  modoHomologar: 'EXISTENTE' | 'NUEVA' = 'EXISTENTE';
  homologarEmpresaExistenteId: number = 0;
  homologarNuevaEmpresaNombre: string = '';
  homologarNuevoGrupo: GrupoNegocioIntercia = 'CORPORATIVO';

  // Formularios dentro de pestaña Catálogo
  nuevaEmpresaNombre: string = '';
  nuevaEmpresaGrupo: GrupoNegocioIntercia = 'GAS';
  nuevoAliasEmpresaId: number = 0;
  nuevoAliasTexto: string = '';
  nuevoAliasPrefijo: string = '';
  nuevoTipoPrefijo: string = '';
  nuevoTipoCuenta: TipoCuentaIntercia = 'CLIENTES';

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

  readonly tiposCuentaOpciones: TipoCuentaIntercia[] = [
    'CLIENTES',
    'DEUDORES',
    'PROVEEDORES',
    'ACREEDORES',
    'APORTACIONES',
    'INVERSIONES',
    'CUENTA_PUENTE',
    'OTROS',
  ];

  readonly gruposNegocioOpciones: GrupoNegocioIntercia[] = [
    'GAS',
    'AUTOS',
    'CORPORATIVO',
    'INMOBILIARIA',
    'OTRO',
  ];

  constructor(private readonly interciasService: PortalInterciasService) {}

  ngOnInit(): void {
    this.cargarFiltrosIniciales();
    this.cargarCatalogo();
    this.consultarResumen();
  }

  cargarFiltrosIniciales(): void {
    this.interciasService.obtenerGiros().subscribe({
      next: (giros) => (this.giros = giros),
      error: () => {},
    });

    this.cargarUnidades();
  }

  cargarUnidades(): void {
    const giroParam = this.giroSeleccionadoId > 0 ? this.giroSeleccionadoId : null;
    this.interciasService.obtenerUnidadesOperativas(giroParam).subscribe({
      next: (unidades) => (this.unidadesOperativas = unidades),
      error: () => {},
    });
  }

  onCambioGiro(): void {
    this.unidadOperativaId = 0;
    this.cargarUnidades();
    this.consultarResumen();
  }

  cargarCatalogo(): void {
    this.cargandoCatalogo = true;
    this.interciasService.obtenerCatalogo().subscribe({
      next: (cat) => {
        this.catalogo = cat;
        this.cargandoCatalogo = false;
        if (cat.empresas.length > 0 && !this.nuevoAliasEmpresaId) {
          this.nuevoAliasEmpresaId = cat.empresas[0].id;
        }
      },
      error: () => {
        this.cargandoCatalogo = false;
      },
    });
  }

  consultarResumen(): void {
    this.cargando = true;
    this.modoSimulacionCsv = false;
    this.mensajeError = '';

    this.interciasService
      .obtenerResumen({
        anio: Number(this.anioSeleccionado),
        mes: Number(this.mesSeleccionado),
        giro_id: this.giroSeleccionadoId > 0 ? Number(this.giroSeleccionadoId) : null,
        unidad_operativa_id: this.unidadOperativaId > 0 ? Number(this.unidadOperativaId) : null,
        intercia_empresa_id: this.interciaEmpresaId > 0 ? Number(this.interciaEmpresaId) : null,
        tipo_cuenta: this.tipoCuentaFiltro || null,
        solo_tipo_cta: this.soloTipoCta,
        incluir_misma_empresa: this.incluirMismaEmpresa,
        ocultar_sin_movimiento: this.ocultarSinMovimiento,
      })
      .subscribe({
        next: (resp) => {
          this.resumen = resp;
          this.cargando = false;
        },
        error: (err) => {
          this.cargando = false;
          this.mensajeError =
            err?.error?.message ||
            'Error al consultar los movimientos intercompañías del periodo.';
        },
      });
  }

  onSubirBalanzasCsvPrueba(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) {
      return;
    }

    const archivos = Array.from(input.files);
    this.cargando = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    this.interciasService
      .analizarBalanzasCsv(archivos, {
        solo_tipo_cta: this.soloTipoCta,
        incluir_misma_empresa: this.incluirMismaEmpresa,
        ocultar_sin_movimiento: this.ocultarSinMovimiento,
        tipo_cuenta: this.tipoCuentaFiltro || null,
      })
      .subscribe({
        next: (resp) => {
          this.resumen = resp;
          this.modoSimulacionCsv = true;
          this.cargando = false;
          this.mensajeExito = `Análisis CSV completado sobre ${archivos.length} archivo(s): ${resp.kpis.total_coincidencias} coincidencias detectadas.`;
          input.value = '';
        },
        error: (err) => {
          this.cargando = false;
          this.mensajeError =
            err?.error?.message || 'No se pudieron analizar los archivos CSV de balanza.';
          input.value = '';
        },
      });
  }

  get nombreMesActual(): string {
    return (
      this.meses.find((m) => m.valor === Number(this.mesSeleccionado))?.nombre ?? ''
    );
  }

  // =========================================================================
  // FILTROS LOCALES DE TABLAS
  // =========================================================================

  get coincidenciasFiltradas(): CoincidenciaIntercia[] {
    const lista = this.resumen?.coincidencias ?? [];
    const q = this.busquedaDetalle.trim().toLowerCase();
    if (!q) {
      return lista;
    }

    return lista.filter((c) => {
      return (
        c.empresa_origen.toLowerCase().includes(q) ||
        c.empresa_origen_canonica.toLowerCase().includes(q) ||
        c.cuenta_contable.toLowerCase().includes(q) ||
        c.descripcion_balanza.toLowerCase().includes(q) ||
        c.empresa_destino_canonica.toLowerCase().includes(q) ||
        c.alias_coincidencia.toLowerCase().includes(q) ||
        c.tipo_cuenta.toLowerCase().includes(q)
      );
    });
  }

  get totalesDetalleFiltrado(): {
    saldoInicial: number;
    cargos: number;
    abonos: number;
    saldoFinal: number;
  } {
    return this.coincidenciasFiltradas.reduce(
      (acc, c) => ({
        saldoInicial: acc.saldoInicial + c.saldo_inicial,
        cargos: acc.cargos + c.cargos,
        abonos: acc.abonos + c.abonos,
        saldoFinal: acc.saldoFinal + c.saldo_final,
      }),
      { saldoInicial: 0, cargos: 0, abonos: 0, saldoFinal: 0 }
    );
  }

  get paresFiltrados(): ConciliacionParItem[] {
    const pares = this.resumen?.conciliacion_pares ?? [];
    if (!this.filtroEstatusCruce) {
      return pares;
    }
    return pares.filter((p) => p.estatus === this.filtroEstatusCruce);
  }

  get empresasCatalogoFiltradas(): CatInterciaEmpresaItem[] {
    const lista = this.catalogo?.empresas ?? [];
    const q = this.busquedaCatalogo.trim().toLowerCase();
    if (!q) {
      return lista;
    }

    return lista.filter((emp) => {
      if (emp.nombre_canonico.toLowerCase().includes(q)) {
        return true;
      }
      return emp.aliases.some((a) => a.nombre_alias.toLowerCase().includes(q));
    });
  }

  // =========================================================================
  // EXPANSIÓN DE SUBCUENTAS Y PARES
  // =========================================================================

  claveCoincidencia(c: CoincidenciaIntercia): string {
    return `${c.periodo_id}_${c.cuenta_contable}`;
  }

  toggleSubcuentas(c: CoincidenciaIntercia): void {
    const key = this.claveCoincidencia(c);
    if (this.coincidenciasExpandidas.has(key)) {
      this.coincidenciasExpandidas.delete(key);
    } else {
      this.coincidenciasExpandidas.add(key);
    }
  }

  estaExpandida(c: CoincidenciaIntercia): boolean {
    return this.coincidenciasExpandidas.has(this.claveCoincidencia(c));
  }

  togglePar(par: ConciliacionParItem): void {
    if (this.paresExpandidos.has(par.par_key)) {
      this.paresExpandidos.delete(par.par_key);
    } else {
      this.paresExpandidos.add(par.par_key);
    }
  }

  parEstaExpandido(par: ConciliacionParItem): boolean {
    return this.paresExpandidos.has(par.par_key);
  }

  // =========================================================================
  // HOMOLOGACIÓN RÁPIDA DESDE ALERTAS "SIN HOMOLOGAR"
  // =========================================================================

  abrirModalHomologar(alerta: CuentaSinHomologar): void {
    this.alertaSeleccionada = alerta;
    this.modoHomologar = 'EXISTENTE';
    this.homologarEmpresaExistenteId = this.catalogo?.empresas?.[0]?.id ?? 0;
    this.homologarNuevaEmpresaNombre = alerta.descripcion_balanza;
    this.homologarNuevoGrupo = 'CORPORATIVO';
    this.modalHomologarAbierto = true;
    this.mensajeError = '';
  }

  cerrarModalHomologar(): void {
    this.modalHomologarAbierto = false;
    this.alertaSeleccionada = null;
  }

  confirmarHomologacion(): void {
    if (!this.alertaSeleccionada) {
      return;
    }

    this.guardando = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    if (this.modoHomologar === 'EXISTENTE') {
      if (!this.homologarEmpresaExistenteId) {
        this.guardando = false;
        this.mensajeError = 'Selecciona una empresa canónica del catálogo.';
        return;
      }

      this.interciasService
        .crearAlias({
          intercia_empresa_id: Number(this.homologarEmpresaExistenteId),
          nombre_alias: this.alertaSeleccionada.descripcion_balanza,
        })
        .subscribe({
          next: () => {
            this.guardando = false;
            this.cerrarModalHomologar();
            this.mensajeExito = 'Alias homologado correctamente. Actualizando coincidencias...';
            this.cargarCatalogo();
            this.consultarResumen();
          },
          error: (err) => {
            this.guardando = false;
            this.mensajeError = err?.error?.message || 'Error al registrar el alias.';
          },
        });
    } else {
      if (!this.homologarNuevaEmpresaNombre.trim()) {
        this.guardando = false;
        this.mensajeError = 'Captura el nombre canónico de la nueva empresa.';
        return;
      }

      this.interciasService
        .crearEmpresa({
          nombre_canonico: this.homologarNuevaEmpresaNombre.trim(),
          grupo_negocio: this.homologarNuevoGrupo,
          alias_inicial: this.alertaSeleccionada.descripcion_balanza,
        })
        .subscribe({
          next: () => {
            this.guardando = false;
            this.cerrarModalHomologar();
            this.mensajeExito =
              'Nueva empresa canónica y alias creados. Actualizando coincidencias...';
            this.cargarCatalogo();
            this.consultarResumen();
          },
          error: (err) => {
            this.guardando = false;
            this.mensajeError = err?.error?.message || 'Error al crear la empresa.';
          },
        });
    }
  }

  // =========================================================================
  // CRUD DEL CATÁLOGO DE HOMOLOGACIÓN (datos.xlsx)
  // =========================================================================

  agregarEmpresaCatalogo(): void {
    if (!this.nuevaEmpresaNombre.trim()) {
      return;
    }
    this.guardando = true;
    this.mensajeError = '';

    this.interciasService
      .crearEmpresa({
        nombre_canonico: this.nuevaEmpresaNombre.trim(),
        grupo_negocio: this.nuevaEmpresaGrupo,
      })
      .subscribe({
        next: () => {
          this.nuevaEmpresaNombre = '';
          this.guardando = false;
          this.mensajeExito = 'Empresa canónica registrada en el catálogo.';
          this.cargarCatalogo();
        },
        error: (err) => {
          this.guardando = false;
          this.mensajeError = err?.error?.message || 'No se pudo registrar la empresa.';
        },
      });
  }

  agregarAliasCatalogo(): void {
    if (!this.nuevoAliasEmpresaId || !this.nuevoAliasTexto.trim()) {
      return;
    }
    this.guardando = true;
    this.mensajeError = '';

    this.interciasService
      .crearAlias({
        intercia_empresa_id: Number(this.nuevoAliasEmpresaId),
        nombre_alias: this.nuevoAliasTexto.trim(),
        solo_prefijo_cuenta: this.nuevoAliasPrefijo.trim(),
      })
      .subscribe({
        next: () => {
          this.nuevoAliasTexto = '';
          this.nuevoAliasPrefijo = '';
          this.guardando = false;
          this.mensajeExito = 'Alias agregado al catálogo. Recalculando coincidencias...';
          this.cargarCatalogo();
          this.consultarResumen();
        },
        error: (err) => {
          this.guardando = false;
          this.mensajeError = err?.error?.message || 'No se pudo agregar el alias.';
        },
      });
  }

  eliminarAliasCatalogo(aliasId: number): void {
    this.interciasService.eliminarAlias(aliasId).subscribe({
      next: () => {
        this.mensajeExito = 'Alias eliminado del catálogo.';
        this.cargarCatalogo();
        this.consultarResumen();
      },
      error: (err) => {
        this.mensajeError = err?.error?.message || 'Error al eliminar alias.';
      },
    });
  }

  agregarTipoCuenta(): void {
    if (!this.nuevoTipoPrefijo.trim()) {
      return;
    }
    this.guardando = true;
    this.interciasService
      .guardarTipoCuenta({
        prefijo_cuenta: this.nuevoTipoPrefijo.trim(),
        tipo_cuenta: this.nuevoTipoCuenta,
      })
      .subscribe({
        next: () => {
          this.nuevoTipoPrefijo = '';
          this.guardando = false;
          this.mensajeExito = 'Prefijo TIPO CTA. guardado correctamente.';
          this.cargarCatalogo();
          this.consultarResumen();
        },
        error: (err) => {
          this.guardando = false;
          this.mensajeError = err?.error?.message || 'No se pudo guardar el prefijo.';
        },
      });
  }

  eliminarTipoCuenta(id: number): void {
    this.interciasService.eliminarTipoCuenta(id).subscribe({
      next: () => {
        this.mensajeExito = 'Prefijo TIPO CTA. eliminado.';
        this.cargarCatalogo();
        this.consultarResumen();
      },
      error: (err) => {
        this.mensajeError = err?.error?.message || 'No se pudo eliminar el prefijo.';
      },
    });
  }

  onImportarCatalogoCsv(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) {
      return;
    }

    const file = input.files[0];
    this.guardando = true;
    this.mensajeError = '';

    this.interciasService.importarCatalogoCsv(file).subscribe({
      next: (resp) => {
        this.guardando = false;
        this.mensajeExito = `Catálogo actualizado: ${resp.resumen.empresas_creadas} empresa(s) nueva(s), ${resp.resumen.alias_procesados} alias y ${resp.resumen.tipos_cuenta_procesados} prefijos procesados.`;
        input.value = '';
        this.cargarCatalogo();
        this.consultarResumen();
      },
      error: (err) => {
        this.guardando = false;
        this.mensajeError =
          err?.error?.message || 'Error al importar el CSV de catálogo (datos.xlsx).';
        input.value = '';
      },
    });
  }

  // =========================================================================
  // EXPORTACIÓN CSV RÁPIDA
  // =========================================================================

  exportarCoincidenciasCsv(): void {
    const filas = this.coincidenciasFiltradas;
    if (filas.length === 0) {
      return;
    }

    const headers = [
      'Empresa Origen',
      'Empresa Origen Homologada',
      'Cuenta Contable',
      'Descripcion en Balanza',
      'Empresa Contraparte (Col E)',
      'Tipo Cuenta',
      'En Catalogo TIPO CTA',
      'Alias Coincidencia (Col D)',
      'Metodo Match',
      'Saldo Inicial',
      'Cargos',
      'Abonos',
      'Saldo Final',
      'Diferencia Mes',
    ];

    const escapeCsv = (val: string | number | boolean): string => {
      const s = String(val ?? '');
      if (s.includes(',') || s.includes('"') || s.includes('\n')) {
        return `"${s.replace(/"/g, '""')}"`;
      }
      return s;
    };

    const lineas = [
      headers.join(','),
      ...filas.map((c) =>
        [
          c.empresa_origen,
          c.empresa_origen_canonica,
          c.cuenta_contable,
          c.descripcion_balanza,
          c.empresa_destino_canonica,
          c.tipo_cuenta,
          c.en_catalogo_tipo_cta ? 'SI' : 'NO',
          c.alias_coincidencia,
          c.tipo_coincidencia,
          c.saldo_inicial.toFixed(2),
          c.cargos.toFixed(2),
          c.abonos.toFixed(2),
          c.saldo_final.toFixed(2),
          c.diferencia.toFixed(2),
        ]
          .map(escapeCsv)
          .join(',')
      ),
    ];

    const blob = new Blob(['\ufeff' + lineas.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `intercias_${this.anioSeleccionado}_${String(this.mesSeleccionado).padStart(2, '0')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  etiquetaTipoMatch(tipo: string): string {
    switch (tipo) {
      case 'EXACTA':
        return 'Exacto';
      case 'NORMALIZADA':
        return 'Normalizado';
      case 'SIN_SUFIJO_LEGAL':
        return 'Base Legal';
      default:
        return tipo;
    }
  }

  etiquetaEstatusCruce(estatus: EstatusConciliacion): string {
    switch (estatus) {
      case 'CONCILIADO':
        return 'Conciliado';
      case 'DIFERENCIA':
        return 'Con Diferencia';
      default:
        return 'Sin Balanza Contraparte';
    }
  }
}
