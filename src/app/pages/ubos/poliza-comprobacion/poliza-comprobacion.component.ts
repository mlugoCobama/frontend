import { Component } from '@angular/core';
import { FilaBalanza, SincronizarBalanzaResponse, UnidadOperativa } from 'src/app/core/models/ubos/poliza-comprobacion';
import { PolizaComprobacionService } from 'src/app/core/services/ubos/poliza-comprobacion.service';

@Component({
  selector: 'app-poliza-comprobacion',
  templateUrl: './poliza-comprobacion.component.html',
  styleUrl: './poliza-comprobacion.component.css'
})
export class PolizaComprobacionComponent {
  unidadesOperativas: UnidadOperativa[] = [];
  unidadSeleccionada: UnidadOperativa | null = null;
  unidadSeleccionadaId: number = 1;
  codigoSeleccionado: string = '';
  anioSeleccionado: number = new Date().getFullYear();
  mesSeleccionado: number = 1;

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

  datosPeriodo?: SincronizarBalanzaResponse;
  filasBalanza: FilaBalanza[] = [];

  busquedaTexto: string = '';
  filtroNivel: 'TODOS' | 'MAYOR' | 'ULTIMO_NIVEL' = 'TODOS';

  cargando: boolean = false;
  sincronizando: boolean = false;
  mensajeExito: string = '';
  mensajeError: string = '';

  constructor(private readonly balanzaService: PolizaComprobacionService) {}

  ngOnInit(): void {
    this.cargarCatalogoPlantas();
  }

  cargarCatalogoPlantas(): void {
    this.balanzaService.obtenerUnidadesOperativas(1).subscribe({
      next: (plantas) => {
        this.unidadesOperativas = plantas;
        if (plantas.length > 0) {
          this.unidadSeleccionada = plantas[0];
          this.unidadSeleccionadaId = plantas[0].id;
          this.codigoSeleccionado = plantas[0].codigo;
        }
        this.consultarBalanzaExistente();
      },
      error: () => {
        this.consultarBalanzaExistente();
      },
    });
  }

  compararUnidad(u1: UnidadOperativa | null, u2: UnidadOperativa | null): boolean {
    return u1 && u2 ? u1.id === u2.id : u1 === u2;
  }

  onCambioUnidad(): void {
    if (this.unidadSeleccionada) {
      this.unidadSeleccionadaId = this.unidadSeleccionada.id;
      this.codigoSeleccionado = this.unidadSeleccionada.codigo;
    }
    this.consultarBalanzaExistente();
  }

  get nombreMesActual(): string {
    return (
      this.meses.find((m) => m.valor === Number(this.mesSeleccionado))?.nombre ??
      ''
    );
  }

  get grupoConsolidadoActual(): string | null {
    const desdeRespuesta = this.datosPeriodo?.consolidado?.trim();
    if (desdeRespuesta) {
      return desdeRespuesta;
    }

    const desdeUnidad = this.unidadSeleccionada?.consolidado?.trim();
    if (desdeUnidad) {
      return desdeUnidad;
    }

    const desdeEmpresa = this.unidadSeleccionada?.empresa?.consolidado?.trim();
    return desdeEmpresa || null;
  }

  /**
   * Consulta si ya hay una balanza cargada para la Planta + Año + Mes seleccionados
   */
  consultarBalanzaExistente(): void {
    if (!this.unidadSeleccionadaId || !this.anioSeleccionado || !this.mesSeleccionado) {
      return;
    }

    this.cargando = true;
    this.mensajeError = '';

    this.balanzaService
      .consultarBalanzaGuardada(
        Number(this.unidadSeleccionadaId),
        Number(this.anioSeleccionado),
        Number(this.mesSeleccionado)
      )
      .subscribe({
        next: (resp) => {
          this.datosPeriodo = resp;
          this.filasBalanza = resp.balanza ?? [];
          this.cargando = false;
        },
        error: (err) => {
          this.cargando = false;
          this.mensajeError =
            err?.error?.message || 'Error al consultar la balanza del periodo.';
        },
      });
  }

  /**
   * Ejecuta el flujo completo:
   * 1. Consulta el endpoint de BD para obtener el JSON de la balanza
   * 2. Lo importa automáticamente en UBOS (sincronizando C-Costos, C-Gastos, C-Ingresos y recalculando UBO)
   * 3. Muestra la balanza resultante en pantalla
   */
  sincronizarBalanza(): void {
    if (!this.unidadSeleccionadaId || !this.anioSeleccionado || !this.mesSeleccionado) {
      return;
    }

    this.sincronizando = true;
    this.mensajeExito = '';
    this.mensajeError = '';

    this.balanzaService
      .sincronizarDesdeA3(
        Number(this.unidadSeleccionadaId),
        this.codigoSeleccionado,
        Number(this.anioSeleccionado),
        Number(this.mesSeleccionado),
        this.unidadSeleccionada?.empresa_id
      )
      .subscribe({
        next: (resp) => {
          this.datosPeriodo = resp;
          this.filasBalanza = resp.balanza ?? [];
          this.sincronizando = false;
          this.mensajeExito =
            resp.message ||
            `Balanza sincronizada (${this.filasBalanza.length} cuentas), cédulas actualizadas y UBO recalculado.`;
        },
        error: (err) => {
          this.sincronizando = false;
          this.mensajeError =
            err?.error?.message ||
            'No se pudo sincronizar la balanza desde la base de datos.';
        },
      });
  }

  get filasFiltradas(): FilaBalanza[] {
    const q = this.busquedaTexto.trim().toLowerCase();

    return this.filasBalanza.filter((fila) => {
      if (this.filtroNivel === 'MAYOR' && Number(fila.nivel) !== 1) {
        return false;
      }
      if (
        this.filtroNivel === 'ULTIMO_NIVEL' &&
        String(fila.ultimonivel).toUpperCase() !== 'S'
      ) {
        return false;
      }

      if (!q) {
        return true;
      }

      const cta = String(fila.cuentacontable ?? fila.cuenta_contable ?? '').toLowerCase();
      const desc = String(fila.descripcion ?? '').toLowerCase();
      return cta.includes(q) || desc.includes(q);
    });
  }

  aNumero(val: string | number | undefined | null): number {
    if (val === undefined || val === null || val === '') {
      return 0;
    }
    const n = Number(val);
    return Number.isNaN(n) ? 0 : n;
  }

  get totalCargosUltimoNivel(): number {
    return this.filasBalanza
      .filter((f) => String(f.ultimonivel).toUpperCase() === 'S')
      .reduce((acc, f) => acc + this.aNumero(f.cargos), 0);
  }

  get totalAbonosUltimoNivel(): number {
    return this.filasBalanza
      .filter((f) => String(f.ultimonivel).toUpperCase() === 'S')
      .reduce((acc, f) => acc + this.aNumero(f.abonos), 0);
  }
}
