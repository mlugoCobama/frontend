import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { UbosRoutingModule } from './ubos-routing.module';
import { CedulaGastosComponent } from './cedula-gastos/cedula-gastos.component';
import { DataTablesModule } from 'angular-datatables';
import { ModalModule } from 'ngx-bootstrap/modal';
import { UIModule } from 'src/app/shared/ui/ui.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { CedulaCostoComponent } from './cedula-costo/cedula-costo.component';
import { CedulaIngresosComponent } from './cedula-ingresos/cedula-ingresos.component';
import { PolizaComprobacionComponent } from './poliza-comprobacion/poliza-comprobacion.component';
import { UboEnergeticosComponent } from './ubo-energeticos/ubo-energeticos.component';
import { ReporteEnerComponent } from './reporte-ener/reporte-ener.component';
import { CedulaOtrosComponent } from './cedula-otros/cedula-otros.component';
import { PortalInterciasComponent } from './portal-intercias/portal-intercias.component';


@NgModule({
  declarations: [
    CedulaGastosComponent,
    CedulaCostoComponent,
    CedulaIngresosComponent,
    PolizaComprobacionComponent,
    UboEnergeticosComponent,
    ReporteEnerComponent,
    CedulaOtrosComponent,
    PortalInterciasComponent
  ],
  imports: [
    CommonModule,
    UbosRoutingModule,
    DataTablesModule,
    ModalModule.forRoot(),
    UIModule,
    FormsModule,
    ReactiveFormsModule,
  ]
})
export class UbosModule { }
