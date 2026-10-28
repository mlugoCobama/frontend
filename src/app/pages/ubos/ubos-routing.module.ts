import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CedulaGastosComponent } from './cedula-gastos/cedula-gastos.component';
import { CedulaIngresosComponent } from './cedula-ingresos/cedula-ingresos.component';

const routes: Routes = [
  { path: 'cedula-gastos', component: CedulaGastosComponent },
  { path: 'cedula-ingresos', component: CedulaIngresosComponent },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class UbosRoutingModule { }
