import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CedulaGastosComponent } from './cedula-gastos/cedula-gastos.component';
import { CedulaIngresosComponent } from './cedula-ingresos/cedula-ingresos.component';
import { PolizaComprobacionComponent } from './poliza-comprobacion/poliza-comprobacion.component';
import { UboEnergeticosComponent } from './ubo-energeticos/ubo-energeticos.component';
import { CedulaCostoComponent } from './cedula-costo/cedula-costo.component';
import { ReporteEnerComponent } from './reporte-ener/reporte-ener.component';
import { CedulaOtrosComponent } from './cedula-otros/cedula-otros.component';
import { PortalInterciasComponent } from './portal-intercias/portal-intercias.component';

const routes: Routes = [
  { path: 'cedula-gastos', component: CedulaGastosComponent },
  { path: 'cedula-costos', component: CedulaCostoComponent },
  { path: 'cedula-ingresos', component: CedulaIngresosComponent },
  { path: 'cargar-poliza', component: PolizaComprobacionComponent },
  { path: 'ubo-energeticos', component: UboEnergeticosComponent },
  { path: 'dashboard-energeticos', component: ReporteEnerComponent },
  { path: 'cedula-otros', component: CedulaOtrosComponent },
  { path: 'portal-intercias', component: PortalInterciasComponent },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class UbosRoutingModule { }
