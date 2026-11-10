import { Component } from '@angular/core';
import { UnidadOperativa } from 'src/app/core/models/ubos/cedula-gastos';
import { ComparativoUboResponse, DrillDownUboResponse, EncabezadoDiasUbo, KpisResumenUbo, RenglonComparativoUbo, RenglonSabanaAnualUbo, SabanaAnualUboResponse, SeccionRubroUbo, TipoComparativoUbo } from 'src/app/core/models/ubos/ubo-energeticos';
import { UboEnergeticosService } from 'src/app/core/services/ubos/ubo-energeticos.service';

@Component({
  selector: 'app-ubo-energeticos',
  templateUrl: './ubo-energeticos.component.html',
  styleUrl: './ubo-energeticos.component.css'
})
export class UboEnergeticosComponent {

  unidadesOperativas: UnidadOperativa[] = [];
  unidadSeleccionadaId: number = 1;
  anioSeleccionado: number = new Date().getFullYear();
  mesSeleccionado: number = 9;
  tipoComparativo: TipoComparativoUbo = 'MES_ANTERIOR';

  vistaActiva: 'COMPARATIVO' | 'SABANA_ANUAL' = 'COMPARATIVO';
  modoSabana: 'MENSUAL' | 'ACUMULADO' = 'MENSUAL';
  metricaSabana: 'PESOS' | 'VOLUMEN' | 'UNI' = 'PESOS';

  mostrarProveedores: boolean = true;
  mostrarColumnaObservaciones: boolean = true;

  // Comentarios / Observaciones de la columna derecha del Excel "UBO MES vs MES"
  observacionesPorRubro: Record<number, string> = {};

  readonly meses = [
    { valor: 1, nombre: 'ENERO', corto: 'ENE' },
    { valor: 2, nombre: 'FEBRERO', corto: 'FEB' },
    { valor: 3, nombre: 'MARZO', corto: 'MAR' },
    { valor: 4, nombre: 'ABRIL', corto: 'ABR' },
    { valor: 5, nombre: 'MAYO', corto: 'MAY' },
    { valor: 6, nombre: 'JUNIO', corto: 'JUN' },
    { valor: 7, nombre: 'JULIO', corto: 'JUL' },
    { valor: 8, nombre: 'AGOSTO', corto: 'AGO' },
    { valor: 9, nombre: 'SEPTIEMBRE', corto: 'SEP' },
    { valor: 10, nombre: 'OCTUBRE', corto: 'OCT' },
    { valor: 11, nombre: 'NOVIEMBRE', corto: 'NOV' },
    { valor: 12, nombre: 'DICIEMBRE', corto: 'DIC' },
  ];

  comparativo?: ComparativoUboResponse;
  sabanaAnual?: SabanaAnualUboResponse;

  cargando: boolean = false;
  recalculando: boolean = false;
  mensajeExito: string = '';
  mensajeError: string = '';

  // Estado del Modal de Drill-Down (Auditoría por Rubro)
  modalDrillDownAbierto: boolean = false;
  cargandoDrillDown: boolean = false;
  errorDrillDown: string = '';
  drillDownData?: DrillDownUboResponse;
  drillDownRubroSeleccionado?: RenglonComparativoUbo;
  drillDownPeriodoTipo: 'ACTUAL' | 'COMPARADO' = 'ACTUAL';

  constructor(private readonly uboService: UboEnergeticosService) {}

  ngOnInit(): void {
    this.cargarCatalogoPlantas();
  }

  cargarCatalogoPlantas(): void {
    this.uboService.obtenerUnidadesOperativas(1).subscribe({
      next: (plantas) => {
        this.unidadesOperativas = plantas;
        if (plantas.length > 0 && !this.unidadSeleccionadaId) {
          this.unidadSeleccionadaId = plantas[0].id;
        }
        this.consultarVista();
      },
      error: () => {
        this.consultarVista();
      },
    });
  }

  cambiarVista(vista: 'COMPARATIVO' | 'SABANA_ANUAL'): void {
    this.vistaActiva = vista;
    this.consultarVista();
  }

  seleccionarTipoComparativo(tipo: TipoComparativoUbo): void {
    this.tipoComparativo = tipo;
    this.vistaActiva = 'COMPARATIVO';
    this.consultarVista();
  }

  consultarVista(forzarRecalculo: boolean = false): void {
    if (!this.unidadSeleccionadaId || !this.anioSeleccionado) {
      return;
    }

    this.cargando = true;
    this.mensajeError = '';
    if (!forzarRecalculo) {
      this.mensajeExito = '';
    }

    if (this.vistaActiva === 'SABANA_ANUAL') {
      this.uboService
        .obtenerSabanaAnualPlanta(
          Number(this.unidadSeleccionadaId),
          Number(this.anioSeleccionado),
          forzarRecalculo
        )
        .subscribe({
          next: (resp) => {
            this.sabanaAnual = resp;
            this.cargando = false;
          },
          error: (err) => {
            this.cargando = false;
            this.mensajeError =
              err?.error?.message || 'Error al consultar la Sábana Anual UBO.';
          },
        });
      return;
    }

    this.uboService
      .obtenerComparativoPlanta(
        Number(this.unidadSeleccionadaId),
        Number(this.anioSeleccionado),
        Number(this.mesSeleccionado),
        this.tipoComparativo,
        forzarRecalculo
      )
      .subscribe({
        next: (resp) => {
          this.comparativo = resp;
          this.inicializarObservacionesSugeridas(resp.renglones);
          this.cargando = false;
        },
        error: (err) => {
          this.cargando = false;
          this.mensajeError =
            err?.error?.message ||
            'Error al consultar el reporte UBO Mes vs Mes Anterior.';
        },
      });
  }

  recalcularUbo(): void {
    if (!this.unidadSeleccionadaId || !this.anioSeleccionado || this.recalculando) {
      return;
    }

    this.recalculando = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    this.uboService
      .recalcularUboPlanta(
        Number(this.unidadSeleccionadaId),
        Number(this.anioSeleccionado),
        Number(this.mesSeleccionado),
        this.tipoComparativo
      )
      .subscribe({
        next: (resp) => {
          this.recalculando = false;
          this.comparativo = resp.comparativo;
          this.inicializarObservacionesSugeridas(resp.comparativo.renglones);
          this.mensajeExito = resp.message;
          if (this.vistaActiva === 'SABANA_ANUAL') {
            this.consultarVista(false);
          }
        },
        error: (err) => {
          this.recalculando = false;
          this.mensajeError =
            err?.error?.message || 'Error al recalcular la cascada UBO.';
        },
      });
  }

  /**
   * Pre-puebla sugerencias ejecutivas en la columna derecha de Observaciones (igual que en la pestaña UBO MES vs MES)
   * si el usuario aún no ha capturado una nota manual para ese rubro.
   */
  private inicializarObservacionesSugeridas(renglones: RenglonComparativoUbo[]): void {
    for (const r of renglones) {
      if (this.observacionesPorRubro[r.rubro_id] !== undefined) {
        continue;
      }
      const dif = r.diferencia?.pesos ?? 0;
      if (Math.abs(dif) < 1) {
        this.observacionesPorRubro[r.rubro_id] = '';
        continue;
      }

      if (r.rubro_id === 101) {
        this.observacionesPorRubro[r.rubro_id] = dif > 0 ? 'Aumento Venta' : 'Disminuyó Venta';
      } else if (r.rubro_id === 103) {
        this.observacionesPorRubro[r.rubro_id] = dif < 0 ? 'Disminuyó Costo' : 'Aumento Costo';
      } else {
        this.observacionesPorRubro[r.rubro_id] = '';
      }
    }
  }

  /**
   * Letra de columna de volumen en el encabezado del Excel ("L" para Litros, "K" para Kilos)
   */
  get letraColumnaVolumen(): string {
    const um =
      this.comparativo?.planta?.unidad_medida ||
      this.sabanaAnual?.planta?.unidad_medida ||
      'LT';
    return um === 'KG' ? 'K' : 'L';
  }

  get unidadVolumen(): string {
    const um =
      this.comparativo?.planta?.unidad_medida ||
      this.sabanaAnual?.planta?.unidad_medida ||
      'LT';
    return um === 'KG' ? 'KG' : 'LT';
  }

  get nombreEmpresaHeader(): string {
    const planta = this.comparativo?.planta || this.sabanaAnual?.planta;
    if (!planta) {
      return 'GARZA GAS';
    }
    return planta.empresa?.razon_social
      ? `${planta.empresa.razon_social} (${planta.nombre})`
      : planta.nombre;
  }

  get encabezadoDias(): EncabezadoDiasUbo {
    if (this.comparativo?.encabezado_dias) {
      return this.comparativo.encabezado_dias;
    }
    const dRow = this.kpis?.dias_mes;
    const diasAct = dRow?.actual?.pesos ?? 26;
    const volDiaAct = dRow?.actual?.uni ?? 0;
    const diasComp = dRow?.comparado?.pesos ?? 26;
    const volDiaComp = dRow?.comparado?.uni ?? 0;
    const diasAcum = dRow?.acumulado_actual?.pesos ?? 0;
    const volDiaAcum = dRow?.acumulado_actual?.uni ?? 0;

    return {
      codigo_bd_texto: '44.0',
      etiqueta_unidad_dia: this.unidadVolumen === 'KG' ? 'KGS por Día' : 'LTS por Día',
      no_meses_operados: this.comparativo?.periodo_actual?.mes || this.mesSeleccionado,
      actual: { dias: diasAct, vol_por_dia: volDiaAct },
      comparado: { dias: diasComp, vol_por_dia: volDiaComp },
      diferencia: {
        dias: diasAct - diasComp,
        vol_por_dia: volDiaAct - volDiaComp,
      },
      acumulado: { dias: diasAcum, vol_por_dia: volDiaAcum },
    };
  }

  nombreMes(mes: number | undefined): string {
    if (!mes) {
      return '';
    }
    return this.meses.find((m) => m.valor === Number(mes))?.nombre ?? '';
  }

  get tituloPeriodoActual(): string {
    if (!this.comparativo) {
      return `${this.nombreMes(this.mesSeleccionado)} ${this.anioSeleccionado}`;
    }
    const p = this.comparativo.periodo_actual;
    return `${this.nombreMes(p.mes)} ${p.anio}`;
  }

  get tituloPeriodoComparado(): string {
    if (!this.comparativo) {
      return 'MES ANTERIOR';
    }
    const p = this.comparativo.periodo_comparado;
    return `${this.nombreMes(p.mes)} ${p.anio}`;
  }

  get kpis(): KpisResumenUbo | undefined {
    if (!this.comparativo) {
      return undefined;
    }
    if (this.comparativo.kpis_resumen) {
      return this.comparativo.kpis_resumen;
    }
    const porId = new Map<number, RenglonComparativoUbo>();
    for (const r of this.comparativo.renglones) {
      porId.set(r.rubro_id, r);
    }
    return {
      dias_mes: porId.get(44) ?? null,
      subtotal_ventas: porId.get(101) ?? null,
      rto: porId.get(901) ?? null,
      total_ingresos: porId.get(102) ?? null,
      total_costo: porId.get(103) ?? null,
      efic: porId.get(902) ?? null,
      utilidad_bruta: porId.get(104) ?? null,
      total_gastos: porId.get(105) ?? null,
      ubo: porId.get(106) ?? null,
      ubo_neto: porId.get(107) ?? null,
      uno: porId.get(108) ?? null,
      neto_contable: porId.get(111) ?? null,
    };
  }

  get renglonesComparativoFiltrados(): RenglonComparativoUbo[] {
    if (!this.comparativo) {
      return [];
    }
    return this.comparativo.renglones.filter((r) => {
      if (r.rubro_id === 44) {
        return false; // El 44.0 se muestra en la fila superior de Días / LTS por Día igual que en el Excel
      }
      if (!this.mostrarProveedores && r.seccion === 'COMPRAS_PROVEEDOR') {
        return false;
      }
      return true;
    });
  }

  get renglonesSabanaFiltrados(): RenglonSabanaAnualUbo[] {
    if (!this.sabanaAnual) {
      return [];
    }
    return this.sabanaAnual.renglones.filter((r) => {
      if (!this.mostrarProveedores && r.seccion === 'COMPRAS_PROVEEDOR') {
        return false;
      }
      return true;
    });
  }

  /**
   * Determina si un renglón debe dejar una línea de separación visual arriba (igual a las filas en blanco del Excel)
   */
  tieneSeparadorSuperiorExcel(r: RenglonComparativoUbo): boolean {
    return [9, 12, 104, 18, 106, 30, 107, 35, 108, 38, 40, 110, 111, 42, 112].includes(
      r.rubro_id
    );
  }

  esDrillDownDisponible(r: RenglonComparativoUbo): boolean {
    return (
      r.tipo_renglon === 'CAPTURA_O_CEDULA' ||
      r.tipo_renglon === 'PROVEEDOR_DESGLOSE'
    );
  }

  abrirDrillDown(
    renglon: RenglonComparativoUbo,
    periodoTipo: 'ACTUAL' | 'COMPARADO' = 'ACTUAL'
  ): void {
    if (!this.esDrillDownDisponible(renglon) || !this.comparativo) {
      return;
    }

    this.drillDownRubroSeleccionado = renglon;
    this.drillDownPeriodoTipo = periodoTipo;
    this.modalDrillDownAbierto = true;
    this.cargarDatosDrillDown();
  }

  cambiarPeriodoDrillDown(periodoTipo: 'ACTUAL' | 'COMPARADO'): void {
    if (this.drillDownPeriodoTipo === periodoTipo) {
      return;
    }
    this.drillDownPeriodoTipo = periodoTipo;
    this.cargarDatosDrillDown();
  }

  private cargarDatosDrillDown(): void {
    if (!this.drillDownRubroSeleccionado || !this.comparativo) {
      return;
    }

    const pInfo =
      this.drillDownPeriodoTipo === 'ACTUAL'
        ? this.comparativo.periodo_actual
        : this.comparativo.periodo_comparado;

    this.cargandoDrillDown = true;
    this.errorDrillDown = '';
    this.drillDownData = undefined;

    this.uboService
      .obtenerDrillDownRubro(
        Number(this.unidadSeleccionadaId),
        this.drillDownRubroSeleccionado.rubro_id,
        pInfo.anio,
        pInfo.mes
      )
      .subscribe({
        next: (resp: DrillDownUboResponse | undefined) => {
          this.drillDownData = resp;
          this.cargandoDrillDown = false;
        },
        error: (err) => {
          this.cargandoDrillDown = false;
          this.errorDrillDown =
            err?.error?.message ||
            'No se pudo obtener el desglose de auditoría para este rubro.';
        },
      });
  }

  cerrarDrillDown(): void {
    this.modalDrillDownAbierto = false;
    this.drillDownData = undefined;
    this.drillDownRubroSeleccionado = undefined;
  }

  /**
   * Evalúa si una variación (Diferencia) es favorable o desfavorable según la naturaleza del rubro.
   */
  claseVariacion(r: RenglonComparativoUbo, valorDif: number): string {
    if (!valorDif || Math.abs(valorDif) < 0.005) {
      return 'var-neutra';
    }

    const seccionesGastoCosto: SeccionRubroUbo[] = ['COSTO', 'GASTOS', 'POST_UBO'];
    if (seccionesGastoCosto.includes(r.seccion) && r.rubro_id !== 902) {
      return valorDif > 0 ? 'var-desfavorable' : 'var-favorable';
    }

    return valorDif > 0 ? 'var-favorable' : 'var-desfavorable';
  }

  obtenerValorSabanaMes(r: RenglonSabanaAnualUbo, mes: number): number {
    const celda = r.meses?.[mes];
    if (!celda) {
      return 0;
    }
    if (this.modoSabana === 'MENSUAL') {
      if (this.metricaSabana === 'VOLUMEN') return celda.mes_volumen;
      if (this.metricaSabana === 'UNI') return celda.mes_uni;
      return celda.mes_pesos;
    } else {
      if (this.metricaSabana === 'VOLUMEN') return celda.acum_volumen;
      if (this.metricaSabana === 'UNI') return celda.acum_uni;
      return celda.acum_pesos;
    }
  }

  trackByRubroId(_index: number, item: { rubro_id: number }): number {
    return item.rubro_id;
  }

}
