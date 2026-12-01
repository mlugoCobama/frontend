import { Component, Input, OnInit } from '@angular/core';

@Component({
  selector: 'app-info-entrega-orden-compra',
  templateUrl: './info-entrega-orden-compra.component.html',
  styleUrl: './info-entrega-orden-compra.component.css'
})
export class InfoEntregaOrdenCompraComponent implements OnInit{

  @Input() ordenCompra:any = null;
  @Input() cotProv:any = null;

  public proveedorSelecionado:any;

  ngOnInit(): void {
    this.getProveedorSeleccionado();
  }

  getProveedorSeleccionado(){
    const proveedorSeleccionado = this.cotProv.find((u:any) => u.seleccionado == 1);
    this.proveedorSelecionado = proveedorSeleccionado?.proveedores_id?.datos_pago[0] ?? null;
  }
}
