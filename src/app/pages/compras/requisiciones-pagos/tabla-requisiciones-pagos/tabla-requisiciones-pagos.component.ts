import { Component, EventEmitter, inject, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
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
  @Input() seleccionInicial = true;
  @Input() loading = false;
  @Input() mensajeVacio = 'No existen requisiciones de pago por mostrar';

  @Output() seleccionCambio = new EventEmitter<RequisicionPagoFila[]>();
  @Output() rechazar = new EventEmitter<{ fila: RequisicionPagoFila; observaciones: string }>();

  filas: RequisicionPagoFila[] = [];
  seleccionarTodos = true;
  totalValorFactura = 0;
  totalGeneralAPagar = 0;

  private alertasService = inject(SwalComprsServiceService);

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['datos'] || changes['modoLectura'] || changes['seleccionInicial']) {
      this.procesarFilas(this.datos || []);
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
      sumaValorFactura += valor;

      if (!this.modoLectura && !fila.seleccionado) {
        return;
      }
      sumaTotalAPagar += valor;
      const actual = totalesPorGrupo.get(fila.claveGrupo) ?? 0;
      totalesPorGrupo.set(fila.claveGrupo, actual + valor);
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
}
