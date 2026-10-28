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


@NgModule({
  declarations: [
    CedulaGastosComponent,
    CedulaCostoComponent,
    CedulaIngresosComponent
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
