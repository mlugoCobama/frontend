import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-card-info-requisicion-pago',
  templateUrl: './card-info-requisicion-pago.component.html',
  styleUrl: './card-info-requisicion-pago.component.css'
})
export class CardInfoRequisicionPagoComponent {
  @Input() corteSeleccionado:any;


  public getEstatusBadgeClass(estatus: string): string {
    // const normalizado = (estatus || '').trim().toUpperCase();
    // switch (normalizado) {
    //   case 'PAGADO':
    //   case 'AUTORIZADO':
    //   case 'APROBADO':
    //   case 'FINALIZADO':
    //     return 'text-success bg-success-subtle';
    //   case 'PENDIENTE':
    //   case 'EN PROCESO':
    //   case 'PROGRAMADO':
    //     return 'text-warning bg-warning-subtle';
    //   case 'RECHAZADO':
    //   case 'CANCELADO':
    //     return 'text-danger bg-danger-subtle';
    //   default:

    // }
    return 'text-secondary bg-secondary-subtle';
  }

}
