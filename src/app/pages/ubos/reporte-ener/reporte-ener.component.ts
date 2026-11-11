import { Component } from '@angular/core';
import { BenchmarkingPlantaItem, CuadrantePlanta, DashboardDireccionResponse, MetricaPeriodoUbo, PasoCascadaFinanciera, PuntoTendenciaAnual, RubroMetricaDashboard } from 'src/app/core/models/ubos/reporte-ener';
import { DrillDownUboResponse } from 'src/app/core/models/ubos/ubo-energeticos';
import { ReporteEnerService } from 'src/app/core/services/ubos/reporte-ener.service';

@Component({
  selector: 'app-reporte-ener',
  templateUrl: './reporte-ener.component.html',
  styleUrl: './reporte-ener.component.css'
})
export class ReporteEnerComponent {
  anioSeleccionado: number = new Date().getFullYear();
  mesSeleccionado: number = 9;
  unidadOperativaId: number = 0; // 0 = Consolidado 14 Plantas
  tipoComparativo: 'MES_ANTERIOR' | 'ANIO_ANTERIOR' = 'MES_ANTERIOR';

  // Controles de lectura para el Director
  horizonteTemporal: 'MES' | 'ACUMULADO' = 'MES';
  modoUnidad: 'PESOS' | 'UNI' = 'PESOS';
  enfoqueDirector: 'OPERATIVO' | 'ADMINISTRATIVO' = 'OPERATIVO';

  // Orden del Ranking de Plantas
  criterioRanking: 'UBO_UNI' | 'UBO_PESOS' | 'UNO_PESOS' | 'GASTO_UNI' = 'UBO_UNI';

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

  datos?: DashboardDireccionResponse;
  cargando: boolean = false;
  mensajeError: string = '';

  // Estado del Modal de Drill-Down (cuando se inspecciona una planta específica)
  modalDrillDownAbierto: boolean = false;
  cargandoDrillDown: boolean = false;
  errorDrillDown: string = '';
  drillDownData?: DrillDownUboResponse;
  drillDownTituloRubro: string = '';

  constructor(private readonly dashboardService: ReporteEnerService) {}

  ngOnInit(): void {
    this.cargarDashboard();
  }

  cargarDashboard(): void {
    this.cargando = true;
    this.mensajeError = '';

    const plantaParam =
      this.unidadOperativaId && Number(this.unidadOperativaId) > 0
        ? Number(this.unidadOperativaId)
        : null;

    this.dashboardService
      .obtenerDashboardDireccion(
        Number(this.anioSeleccionado),
        Number(this.mesSeleccionado),
        plantaParam,
        this.tipoComparativo
      )
      .subscribe({
        next: (resp) => {
          this.datos = resp;
          this.cargando = false;
        },
        error: (err) => {
          this.cargando = false;
          this.mensajeError =
            err?.error?.message ||
            'No se pudo cargar la información del Dashboard de Dirección.';
        },
      });
  }

  seleccionarPlantaDesdeGrafica(plantaId: number): void {
    if (Number(this.unidadOperativaId) === plantaId) {
      this.unidadOperativaId = 0; // Regresar al consolidado si vuelve a dar clic
    } else {
      this.unidadOperativaId = plantaId;
    }
    this.cargarDashboard();
  }

  limpiarFiltroPlanta(): void {
    this.unidadOperativaId = 0;
    this.cargarDashboard();
  }

  get unidadVolumen(): string {
    return this.datos?.alcance?.unidad_medida || 'LT';
  }

  get etiquetaUnitario(): string {
    return `$/${this.unidadVolumen === 'KG' ? 'Kg' : 'L'}`;
  }

  nombreMes(mes: number | undefined): string {
    if (!mes) return '';
    return this.meses.find((m) => m.valor === Number(mes))?.nombre ?? '';
  }

  // Helpers para extraer valores según Horizonte (MES vs ACUMULADO) y Modo (PESOS vs UNI)
  bloquePeriodo(rubro: RubroMetricaDashboard | undefined): MetricaPeriodoUbo | undefined {
    if (!rubro) return undefined;
    return this.horizonteTemporal === 'MES' ? rubro.mes : rubro.acumulado;
  }

  valorPrincipalRubro(rubro: RubroMetricaDashboard | undefined): number {
    const b = this.bloquePeriodo(rubro);
    if (!b) return 0;
    return this.modoUnidad === 'UNI' ? b.actual_uni : b.actual_pesos;
  }

  valorCompRubro(rubro: RubroMetricaDashboard | undefined): number {
    const b = this.bloquePeriodo(rubro);
    if (!b) return 0;
    return this.modoUnidad === 'UNI' ? b.comp_uni : b.comp_pesos;
  }

  difRubro(rubro: RubroMetricaDashboard | undefined): number {
    const b = this.bloquePeriodo(rubro);
    if (!b) return 0;
    return this.modoUnidad === 'UNI' ? b.dif_uni : b.dif_pesos;
  }

  pctRubro(rubro: RubroMetricaDashboard | undefined): number {
    const b = this.bloquePeriodo(rubro);
    if (!b) return 0;
    return b.pct_pesos;
  }

  esVariacionFavorable(esGastoOCosto: boolean, dif: number): boolean {
    if (Math.abs(dif) < 0.0001) return true;
    return esGastoOCosto ? dif <= 0 : dif >= 0;
  }

  // =========================================================================
  // GEOMETRÍA SVG: GRÁFICA COMBINADA 12 MESES (BARRAS VOLUMEN + LÍNEAS UB/UBO/UNO)
  // =========================================================================
  get maxVolumenTendencia(): number {
    const lista = this.datos?.tendencia_anual || [];
    const max = Math.max(...lista.map((d) => Math.abs(d.ventas_volumen)), 1);
    return max * 1.15;
  }

  get rangoRentabilidadTendencia(): { min: number; max: number } {
    const lista = this.datos?.tendencia_anual || [];
    if (!lista.length) return { min: 0, max: 100 };

    const vals: number[] = [];
    for (const d of lista) {
      if (this.modoUnidad === 'UNI') {
        vals.push(d.ub_uni, d.gastos_uni, d.ubo_uni, d.uno_uni);
      } else {
        vals.push(d.ub_pesos, d.gastos_pesos, d.ubo_pesos, d.uno_pesos);
      }
    }
    const minVal = Math.min(...vals, 0);
    const maxVal = Math.max(...vals, 1);
    const pad = (maxVal - minVal) * 0.15 || 1;
    return { min: minVal < 0 ? minVal - pad : 0, max: maxVal + pad };
  }

  xMesCombo(index: number): number {
    // SVG width 760, padding left 55, right 45 -> usable 660 across 12 months
    return 55 + index * 55 + 27.5;
  }

  alturaBarraVolumen(vol: number): number {
    // Usable height 200 (y from 25 to 225)
    return Math.max(0, (Math.abs(vol) / this.maxVolumenTendencia) * 190);
  }

  yValorRentabilidad(val: number): number {
    const { min, max } = this.rangoRentabilidadTendencia;
    const span = max - min || 1;
    const ratio = (val - min) / span;
    return 225 - ratio * 195;
  }

  puntosPolilineaTendencia(campo: 'ub' | 'gastos' | 'ubo' | 'uno'): string {
    const lista = this.datos?.tendencia_anual || [];
    return lista
      .map((d, idx) => {
        const val =
          this.modoUnidad === 'UNI'
            ? (d as any)[`${campo}_uni`]
            : (d as any)[`${campo}_pesos`];
        return `${this.xMesCombo(idx).toFixed(1)},${this.yValorRentabilidad(val).toFixed(1)}`;
      })
      .join(' ');
  }

  valorPuntoTendencia(d: PuntoTendenciaAnual, campo: 'ub' | 'gastos' | 'ubo' | 'uno'): number {
    return this.modoUnidad === 'UNI'
      ? (d as any)[`${campo}_uni`]
      : (d as any)[`${campo}_pesos`];
  }

  // =========================================================================
  // GEOMETRÍA SVG: MATRIZ DE CUADRANTES DE LAS 14 PLANTAS (VOLUMEN VS UBO $/L)
  // =========================================================================
  get plantasBenchmarking(): BenchmarkingPlantaItem[] {
    return this.datos?.vista_operativa?.benchmarking_plantas || [];
  }

  get limitesScatter(): {
    maxVol: number;
    minUboUni: number;
    maxUboUni: number;
    promVol: number;
    promUboUni: number;
  } {
    const plantas = this.plantasBenchmarking;
    if (!plantas.length) {
      return { maxVol: 100, minUboUni: -1, maxUboUni: 5, promVol: 50, promUboUni: 2 };
    }

    const vols = plantas.map((p) =>
      this.horizonteTemporal === 'MES' ? p.mes.ventas_volumen : p.acumulado.ventas_volumen
    );
    const ubos = plantas.map((p) =>
      this.horizonteTemporal === 'MES' ? p.mes.ubo_uni : p.acumulado.ubo_uni
    );

    const maxVol = Math.max(...vols, 1) * 1.12;
    const minU = Math.min(...ubos, 0);
    const maxU = Math.max(...ubos, 1);
    const padU = (maxU - minU) * 0.18 || 0.5;

    const activosVol = vols.filter((v) => v > 0);
    const promVol = activosVol.length
      ? activosVol.reduce((a, b) => a + b, 0) / activosVol.length
      : maxVol / 2;
    const promUboUni = ubos.length
      ? ubos.reduce((a, b) => a + b, 0) / ubos.length
      : (minU + maxU) / 2;

    return {
      maxVol,
      minUboUni: minU - padU,
      maxUboUni: maxU + padU,
      promVol,
      promUboUni,
    };
  }

  xScatterPlanta(p: BenchmarkingPlantaItem): number {
    const vol =
      this.horizonteTemporal === 'MES' ? p.mes.ventas_volumen : p.acumulado.ventas_volumen;
    const { maxVol } = this.limitesScatter;
    // SVG width 540: x from 55 to 505 (width 450)
    return 55 + Math.min(1, Math.max(0, vol / (maxVol || 1))) * 450;
  }

  yScatterPlanta(p: BenchmarkingPlantaItem): number {
    const uboUni = this.horizonteTemporal === 'MES' ? p.mes.ubo_uni : p.acumulado.ubo_uni;
    const { minUboUni, maxUboUni } = this.limitesScatter;
    const span = maxUboUni - minUboUni || 1;
    // SVG height 280: y from 25 to 235 (height 210)
    return 235 - ((uboUni - minUboUni) / span) * 210;
  }

  get xLineaPromedioVol(): number {
    const { promVol, maxVol } = this.limitesScatter;
    return 55 + Math.min(1, Math.max(0, promVol / (maxVol || 1))) * 450;
  }

  get yLineaPromedioUboUni(): number {
    const { promUboUni, minUboUni, maxUboUni } = this.limitesScatter;
    const span = maxUboUni - minUboUni || 1;
    return 235 - ((promUboUni - minUboUni) / span) * 210;
  }

  etiquetaCuadrante(c: CuadrantePlanta): string {
    switch (c) {
      case 'ESTRELLA':
        return 'Estrella (Alto Vol + Alto UBO/L)';
      case 'GIGANTE_INEFICIENTE':
        return 'Alto Vol / Bajo Margen';
      case 'NICHO_RENTABLE':
        return 'Nicho Rentable (Alto UBO/L)';
      default:
        return 'Atención Prioritaria';
    }
  }

  get plantasRankingOrdenadas(): BenchmarkingPlantaItem[] {
    const copia = [...this.plantasBenchmarking];
    const h = this.horizonteTemporal === 'MES' ? 'mes' : 'acumulado';
    return copia.sort((a, b) => {
      switch (this.criterioRanking) {
        case 'UBO_PESOS':
          return b[h].ubo_pesos - a[h].ubo_pesos;
        case 'UNO_PESOS':
          return b[h].uno_pesos - a[h].uno_pesos;
        case 'GASTO_UNI':
          return a[h].gastos_uni - b[h].gastos_uni; // Menor gasto por litro primero
        default:
          return b[h].ubo_uni - a[h].ubo_uni;
      }
    });
  }

  anchoBarraRanking(p: BenchmarkingPlantaItem): number {
    const lista = this.plantasBenchmarking;
    if (!lista.length) return 0;
    const h = this.horizonteTemporal === 'MES' ? 'mes' : 'acumulado';
    const extract = (item: BenchmarkingPlantaItem): number => {
      switch (this.criterioRanking) {
        case 'UBO_PESOS':
          return Math.abs(item[h].ubo_pesos);
        case 'UNO_PESOS':
          return Math.abs(item[h].uno_pesos);
        case 'GASTO_UNI':
          return Math.abs(item[h].gastos_uni);
        default:
          return Math.abs(item[h].ubo_uni);
      }
    };
    const max = Math.max(...lista.map(extract), 0.0001);
    return Math.min(100, Math.round((extract(p) / max) * 100));
  }

  valorRankingPlanta(p: BenchmarkingPlantaItem): number {
    const h = this.horizonteTemporal === 'MES' ? 'mes' : 'acumulado';
    switch (this.criterioRanking) {
      case 'UBO_PESOS':
        return p[h].ubo_pesos;
      case 'UNO_PESOS':
        return p[h].uno_pesos;
      case 'GASTO_UNI':
        return p[h].gastos_uni;
      default:
        return p[h].ubo_uni;
    }
  }

  // =========================================================================
  // VISTA ADMINISTRATIVA: CASCADA FINANCIERA (WATERFALL) Y PARETO
  // =========================================================================
  get pasosCascada(): PasoCascadaFinanciera[] {
    return this.datos?.vista_administrativa?.cascada_financiera || [];
  }

  valorPasoCascada(paso: PasoCascadaFinanciera): number {
    if (this.horizonteTemporal === 'MES') {
      return this.modoUnidad === 'UNI' ? paso.mes_uni : paso.mes_pesos;
    }
    return this.modoUnidad === 'UNI' ? paso.acum_uni : paso.acum_pesos;
  }

  anchoBarraCascada(paso: PasoCascadaFinanciera): number {
    const pasos = this.pasosCascada;
    if (!pasos.length) return 0;
    const baseMax = Math.max(
      ...pasos.map((p) => Math.abs(this.valorPasoCascada(p))),
      0.0001
    );
    return Math.min(100, Math.max(3, Math.round((Math.abs(this.valorPasoCascada(paso)) / baseMax) * 100)));
  }

  abrirDrillDownRubro(rubroId: number, nombreRubro: string): void {
    const plantaId = Number(this.unidadOperativaId);
    if (!plantaId || plantaId <= 0) {
      return; // El drill-down a nivel póliza/cuenta se activa al filtrar una planta específica
    }

    this.drillDownTituloRubro = nombreRubro;
    this.modalDrillDownAbierto = true;
    this.cargandoDrillDown = true;
    this.errorDrillDown = '';
    this.drillDownData = undefined;

    this.dashboardService
      .obtenerDrillDownRubro(
        plantaId,
        rubroId,
        Number(this.anioSeleccionado),
        Number(this.mesSeleccionado)
      )
      .subscribe({
        next: (resp) => {
          this.drillDownData = resp;
          this.cargandoDrillDown = false;
        },
        error: (err) => {
          this.cargandoDrillDown = false;
          this.errorDrillDown =
            err?.error?.message ||
            'No se pudo cargar el detalle contable de este rubro.';
        },
      });
  }

  cerrarModalDrillDown(): void {
    this.modalDrillDownAbierto = false;
    this.drillDownData = undefined;
  }
}
