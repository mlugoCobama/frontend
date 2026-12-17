import { Component, EventEmitter, inject, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { RequisicionPagoCorte, TipoGerenciaAutorizacion } from 'src/app/core/models/compras/requisicion-pago';
import { PermisosService } from 'src/app/core/services/permisos.service';
import { SwalComprsServiceService } from 'src/app/core/services/compras/swal-comprs-service.service';

@Component({
  selector: 'app-card-info-requisicion-pago',
  templateUrl: './card-info-requisicion-pago.component.html',
  styleUrl: './card-info-requisicion-pago.component.css'
})
export class CardInfoRequisicionPagoComponent implements OnChanges {
  private permisosService = inject(PermisosService);
  private alertasService = inject(SwalComprsServiceService);

  @Input() corteSeleccionado: RequisicionPagoCorte | null = null;
  @Input() autorizando = false;
  @Input() aplicandoPago = false;
  @Input() registrandoPago = false;

  @Output() autorizar = new EventEmitter<TipoGerenciaAutorizacion>();
  @Output() enviarAPago = new EventEmitter<string>();
  @Output() marcarTodoPagado = new EventEmitter<void>();

  public readonly permisoAutorizarGA = 'view btn autorizacion req pago ga';
  public readonly permisoAutorizarGG = 'view btn autorizacion req pago gg';
  public readonly permisoTesoreria = 'view btn tesoreria req pago';
  public readonly permisoRegistrarPago = 'view btn registrar pago req pago';

  public observacionesTesoreriaInput = '';

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['corteSeleccionado']) {
      this.observacionesTesoreriaInput = this.corteSeleccionado?.observaciones_tesoreria ?? '';
    }
  }

  public tienePermiso(permiso: string = ''): boolean {
    if (!permiso) return true;
    return this.permisosService.tienePermiso(permiso);
  }

  public get cortePendienteAutorizacion(): boolean {
    if (!this.corteSeleccionado) return false;
    if (this.corteSeleccionado.estatus_id !== undefined) {
      return this.corteSeleccionado.estatus_id === 1 || this.corteSeleccionado.estatus_id === 2;
    }
    const estatus = (this.corteSeleccionado.estatus || '').trim().toUpperCase();
    return estatus === 'ESP. AUTORIZACION' || estatus === 'EN AUTORIZACION';
  }

  public get corteAutorizado(): boolean {
    if (!this.corteSeleccionado) return false;
    if (this.corteSeleccionado.estatus_id !== undefined) {
      return this.corteSeleccionado.estatus_id === 3;
    }
    return (this.corteSeleccionado.estatus || '').trim().toUpperCase() === 'AUTORIZADO';
  }

  public get corteEnviadoAPago(): boolean {
    if (!this.corteSeleccionado) return false;
    if (this.corteSeleccionado.estatus_id !== undefined) {
      return this.corteSeleccionado.estatus_id === 6;
    }
    return (this.corteSeleccionado.estatus || '').trim().toUpperCase() === 'ENVIADO A PAGO';
  }

  public get puedeAutorizarGA(): boolean {
    return (
      this.cortePendienteAutorizacion &&
      !this.corteSeleccionado?.reviso &&
      this.tienePermiso(this.permisoAutorizarGA)
    );
  }

  public get puedeAutorizarGG(): boolean {
    return (
      this.cortePendienteAutorizacion &&
      !this.corteSeleccionado?.autorizo &&
      this.tienePermiso(this.permisoAutorizarGG)
    );
  }

  public get puedeOperarTesoreria(): boolean {
    return this.corteAutorizado && this.tienePermiso(this.permisoTesoreria);
  }

  public get puedeRegistrarPagos(): boolean {
    return this.corteEnviadoAPago && this.tienePermiso(this.permisoRegistrarPago);
  }

  public onAutorizar(gerencia: TipoGerenciaAutorizacion): void {
    this.autorizar.emit(gerencia);
  }

  public async onEnviarAPago(): Promise<void> {
    const confirmado = await this.alertasService.mostrarConfirmacion(
      'Enviar a pago',
      '¿Confirmas que deseas enviar a pago esta requisición con las partidas activas actuales?'
    );
    if (!confirmado) {
      return;
    }
    this.enviarAPago.emit((this.observacionesTesoreriaInput || '').trim());
  }

  public async onMarcarTodoPagado(): Promise<void> {
    const confirmado = await this.alertasService.mostrarConfirmacion(
      'Marcar todas como pagadas',
      '¿Confirmas que ya se realizaron todos los pagos pendientes de esta requisición?'
    );
    if (!confirmado) {
      return;
    }
    this.marcarTodoPagado.emit();
  }

  public getEstatusBadgeClass(estatus: string): string {
    const normalizado = (estatus || '').trim().toUpperCase();
    switch (normalizado) {
      case 'PAGADO':
      case 'AUTORIZADO':
        return 'text-success bg-success-subtle';
      case 'ENVIADO A PAGO':
        return 'text-primary bg-primary-subtle';
      case 'ESP. AUTORIZACION':
      case 'EN AUTORIZACION':
        return 'text-warning bg-warning-subtle';
      case 'CANCELADO':
        return 'text-danger bg-danger-subtle';
      default:
        return 'text-secondary bg-secondary-subtle';
    }
  }

}
