import { Component, EventEmitter, inject, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import Swal from 'sweetalert2';
import { RequisicionPago, RequisicionPagoFila } from 'src/app/core/models/compras/requisicion-pago';
import { SwalComprsServiceService } from 'src/app/core/services/compras/swal-comprs-service.service';

@Component({
  selector: 'app-tabla-requisiciones-pagos',
  templateUrl: './tabla-requisiciones-pagos.component.html',
  styleUrls: ['./tabla-requisiciones-pagos.component.css']
})

export class TablaRequisicionesPagosComponent implements OnChanges {
  @Input() datos: RequisicionPago[] = [];
  @Input() modoLectura = false;
  @Input() modoTesoreria = false;
  @Input() modoRegistroPago = false;
  @Input() seleccionInicial = true;
  @Input() loading = false;
  @Input() mensajeVacio = 'No existen requisiciones de pago por mostrar';

  @Output() seleccionCambio = new EventEmitter<RequisicionPagoFila[]>();
  @Output() rechazar = new EventEmitter<{ fila: RequisicionPagoFila; observaciones: string }>();
  @Output() devolver = new EventEmitter<{ fila: RequisicionPagoFila; observaciones: string }>();
  @Output() registrarPago = new EventEmitter<{ fila: RequisicionPagoFila; referenciaBancaria: string }>();

  filas: RequisicionPagoFila[] = [];
  seleccionarTodos = true;
  totalValorFactura = 0;
  totalGeneralAPagar = 0;

  private alertasService = inject(SwalComprsServiceService);

  ngOnChanges(changes: SimpleChanges): void {
    if (
      changes['datos'] ||
      changes['modoLectura'] ||
      changes['modoTesoreria'] ||
      changes['modoRegistroPago'] ||
      changes['seleccionInicial']
    ) {
      this.procesarFilas(this.datos || []);
    }
  }

  public get mostrarChecks(): boolean {
    return !this.modoLectura && !this.modoTesoreria && !this.modoRegistroPago;
  }

  public get mostrarAcciones(): boolean {
    return !this.modoLectura || this.modoTesoreria || this.modoRegistroPago;
  }

  public esPartidaActivaCorte(fila: RequisicionPagoFila): boolean {
    return fila.estatusLinea === undefined || fila.estatusLinea === 1;
  }

  public getEstatusLineaLabel(estatusLinea?: number): string {
    switch (estatusLinea) {
      case 2:
        return 'Devuelto';
      case 3:
        return 'Pagado';
      case 4:
        return 'Rechazado';
      default:
        return '';
    }
  }

  /**
   * Agrupa los registros por RFC proveedor (preservando el orden de aparición),
   * calcula el total a pagar por grupo y asigna el rowspan correspondiente.
   */
  procesarFilas(datos: RequisicionPago[]): void {
    const grupos = new Map<string, RequisicionPago[]>();

    datos.forEach((item, index) => {
      const cuentaNormalizada = (item.rfcProveedor || '').trim();
      const claveGrupo = cuentaNormalizada || `__sin_cuenta_${index}`;

      if (!grupos.has(claveGrupo)) {
        grupos.set(claveGrupo, []);
      }
      grupos.get(claveGrupo)!.push(item);
    });

    const resultado: RequisicionPagoFila[] = [];

    grupos.forEach((itemsGrupo, claveGrupo) => {
      itemsGrupo.forEach((item, idx) => {
        resultado.push({
          ...item,
          seleccionado: this.modoLectura ? true : this.seleccionInicial,
          claveGrupo,
          totalAPagar: 0,
          rowspan: idx === 0 ? itemsGrupo.length : 0,
          mostrarTotal: idx === 0,
          errorObservacion: false
        });
      });
    });

    this.filas = resultado;
    this.actualizarEstadoSeleccionTodos();
  }

  recalcularTotales(): void {
    const totalesPorGrupo = new Map<string, number>();
    let sumaValorFactura = 0;
    let sumaTotalAPagar = 0;

    this.filas.forEach((fila) => {
      const valor = Number(fila.valorFactura) || 0;
      const esExcluidaORechazada = fila.estatusLinea === 2 || fila.estatusLinea === 4;
      sumaValorFactura += valor;

      if (esExcluidaORechazada) {
        return;
      }

      if (this.mostrarChecks && !fila.seleccionado) {
        return;
      }

      const montoLinea = fila.montoAPagar !== undefined ? (Number(fila.montoAPagar) || 0) : valor;
      sumaTotalAPagar += montoLinea;
      const actual = totalesPorGrupo.get(fila.claveGrupo) ?? 0;
      totalesPorGrupo.set(fila.claveGrupo, actual + montoLinea);
    });

    this.filas.forEach((fila) => {
      fila.totalAPagar = totalesPorGrupo.get(fila.claveGrupo) ?? 0;
    });

    this.totalValorFactura = sumaValorFactura;
    this.totalGeneralAPagar = sumaTotalAPagar;
  }

  limpiarErrorObservacion(fila: RequisicionPagoFila): void {
    if (fila.errorObservacion && (fila.observaciones || '').trim()) {
      fila.errorObservacion = false;
    }
  }

  async rechazarPago(fila: RequisicionPagoFila): Promise<void> {
    const comentario = (fila.observaciones || '').trim();

    if (!comentario) {
      fila.errorObservacion = true;
      this.alertasService.mostrarAlerta(
        'Comentario obligatorio',
        'Debes agregar un comentario en observaciones para rechazar el pago.',
        'warning',
        'warning'
      );
      return;
    }

    fila.errorObservacion = false;

    const confirmado = await this.alertasService.mostrarConfirmacion(
      'Rechazar pago',
      '¿Estás seguro de que deseas rechazar este pago?'
    );

    if (!confirmado) {
      return;
    }

    this.rechazar.emit({ fila, observaciones: comentario });
  }

  async devolverPartida(fila: RequisicionPagoFila): Promise<void> {
    const comentario = (fila.observaciones || '').trim();

    if (!comentario) {
      fila.errorObservacion = true;
      this.alertasService.mostrarAlerta(
        'Comentario obligatorio',
        'Debes agregar el motivo en observaciones para devolver la partida a pagos pendientes.',
        'warning',
        'warning'
      );
      return;
    }

    fila.errorObservacion = false;

    const confirmado = await this.alertasService.mostrarConfirmacion(
      'Devolver a pagos pendientes',
      '¿Deseas devolver esta partida a pagos pendientes por falta de recursos?'
    );

    if (!confirmado) {
      return;
    }

    this.devolver.emit({ fila, observaciones: comentario });
  }

  async registrarPagoPartida(fila: RequisicionPagoFila): Promise<void> {
    const result = await Swal.fire({
      title: 'Registrar pago realizado',
      html: `
        <p class="small text-muted mb-2">
          <strong>${fila.beneficiario || 'Beneficiario'}</strong> — ${fila.descripcion || ''}
        </p>
        <p class="small mb-1">Referencia bancaria o folio de transferencia <span class="text-muted">(opcional)</span>:</p>
      `,
      input: 'text',
      inputPlaceholder: 'Ej. SPEI-123456',
      inputAttributes: {
        maxlength: '150'
      },
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Confirmar pago',
      cancelButtonText: 'Cancelar',
      reverseButtons: true
    });

    if (!result.isConfirmed) {
      return;
    }

    this.registrarPago.emit({
      fila,
      referenciaBancaria: (result.value || '').trim()
    });
  }

  toggleSeleccionarTodos(): void {
    this.filas.forEach((fila) => {
      fila.seleccionado = this.seleccionarTodos;
    });
    this.recalcularTotales();
    this.emitirSeleccion();
  }

  actualizarEstadoSeleccionTodos(): void {
    this.seleccionarTodos =
      this.filas.length > 0 && this.filas.every((fila) => fila.seleccionado);
    this.recalcularTotales();
    this.emitirSeleccion();
  }

  private emitirSeleccion(): void {
    this.seleccionCambio.emit(this.filas.filter((fila) => fila.seleccionado));
  }

  public get esVistaDetalleCorte(): boolean {
    return (
      this.modoLectura ||
      this.modoTesoreria ||
      this.modoRegistroPago ||
      this.filas.some((f) => f.estatusLinea !== undefined)
    );
  }

  public get simbologiaEstatus(): Array<{ label: string; colorClass: string }> {
    if (this.esVistaDetalleCorte) {
      return [
        { label: 'Incluido', colorClass: 'text-dark' },
        { label: 'Devuelto a pendientes', colorClass: 'text-warning' },
        { label: 'Pagado', colorClass: 'text-success' },
        { label: 'Rechazado', colorClass: 'text-danger' }
      ];
    }

    return [
      { label: 'Pendiente', colorClass: 'text-dark' },
      { label: 'En espera (devuelto)', colorClass: 'text-warning' },
      { label: 'Programado', colorClass: 'text-info' },
      { label: 'Pago parcial', colorClass: 'text-primary' },
      { label: 'Pagado', colorClass: 'text-success' },
      { label: 'Cancelado', colorClass: 'text-danger' }
    ];
  }

  public getEstatusItemStyle(item: RequisicionPagoFila): string {
    if (item.estatusLinea !== undefined) {
      switch (item.estatusLinea) {
        case 1:
          return 'text-dark';
        case 2:
          return 'text-warning';
        case 3:
          return 'text-success';
        case 4:
          return 'text-danger';
        default:
          return 'text-secondary';
      }
    }

    return this.setEstatusStyle(item.estatus ?? 0);
  }

  public getEstatusItemLabel(item: RequisicionPagoFila): string {
    if (item.estatusLinea !== undefined) {
      switch (item.estatusLinea) {
        case 1:
          return 'Incluido';
        case 2:
          return 'Devuelto a pendientes';
        case 3:
          return 'Pagado';
        case 4:
          return 'Rechazado';
        default:
          return 'Desconocido';
      }
    }

    switch (item.estatus) {
      case 1:
        return 'Pendiente';
      case 2:
        return 'En espera (devuelto)';
      case 3:
        return 'Programado';
      case 4:
        return 'Pago parcial';
      case 5:
        return 'Pagado';
      case 6:
        return 'Cancelado';
      default:
        return 'Desconocido';
    }
  }

  public setEstatusStyle(estatus: any) {
    let estilo = 'text-secondary';

    switch (estatus) {
      case 1:
        estilo = 'text-dark';
        break;
      case 2:
        estilo = 'text-warning';
        break;
      case 3:
        estilo = 'text-info';
        break;
      case 4:
        estilo = 'text-primary';
        break;
      case 5:
        estilo = 'text-success';
        break;
      case 6:
        estilo = 'text-danger';
        break;
      default:
        estilo = 'text-secondary';
        break;
    }
    return estilo;
  }
}
