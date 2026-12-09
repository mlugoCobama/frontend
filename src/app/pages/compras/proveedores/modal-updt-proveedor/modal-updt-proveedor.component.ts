import { Component, EventEmitter, OnDestroy, ViewChild } from "@angular/core";

import { ProveedoresService } from "src/app/core/services/compras/proveedores/proveedores.service";
import { BsModalRef } from "ngx-bootstrap/modal";

import { FormDatosProveedorComponent } from "../forms/form-datos-proveedor/form-datos-proveedor.component";
import { FormExpedienteProveedorComponent } from "../forms/form-expediente-proveedor/form-expediente-proveedor.component";
import { FormProveedorContactosComponent } from "../forms/form-proveedor-contactos/form-proveedor-contactos.component";
import { SwalComprsServiceService } from "src/app/core/services/compras/swal-comprs-service.service";
import { FormDatosPagoComponent } from "../forms/form-datos-pago/form-datos-pago.component";

@Component({
  selector: "app-modal-updt-proveedor",
  templateUrl: "./modal-updt-proveedor.component.html",
  styleUrls: ["./modal-updt-proveedor.component.css"],
})
export class ModalUpdtProveedorComponent implements OnDestroy {
  public estados: any;
  public proveedor: any;
  public tipo: any = "Actualizar";
  public submitted: boolean = false;
  public saving: boolean = false;
  private cerradoEmitido: boolean = false;

  public modalCerrado: EventEmitter<any> = new EventEmitter();
  public event: EventEmitter<any> = new EventEmitter();

  @ViewChild("formDatosProveedor", { static: false }) formDatosProveedor!: FormDatosProveedorComponent;
  @ViewChild("formExpedienteProveedor", { static: false }) formExpedienteProveedor!: FormExpedienteProveedorComponent;
  @ViewChild("formProveedorContactos", { static: false }) formProveedorContactos!: FormProveedorContactosComponent;
  @ViewChild("formDatosPago", { static: false }) formDatosPago!: FormDatosPagoComponent;

  constructor(
    private proveedoresService: ProveedoresService,
    private alertas: SwalComprsServiceService,
    public bsModalRef: BsModalRef
  ) {}

  ngOnDestroy(): void {
    this.emitirCierre();
  }

  public edit() {
    this.submitted = true;
    if (!this.formDatosProveedor.isValid() || !this.formProveedorContactos.isValid()) {
      this.alertas.mostrarAlerta(
        "La información esta incompleta",
        "Agrega la información faltante para continuar",
        "info",
        "warning"
      );
      return;
    }

    const id = this.proveedor?.id;
    const data = this.valoresFormatedos();
    if (!data || !id) {
      return;
    }

    this.saving = true;
    this.proveedoresService.edit(id, data).subscribe(
      (response) => {
        if (response.status === "success") {
          this.event.emit(true);
          this.alertas.mostrarAlerta("Guardado", response.message, "success", "success");
          this.saving = false;
          this.submitted = false;
          this.cerrarModal();
        } else {
          this.alertas.mostrarAlerta("Ocurrió un error", response.message, "error", "danger");
          this.saving = false;
        }
      },
      (error) => {
        this.alertas.mostrarAlerta("Error", error, "error", "danger");
        this.saving = false;
      }
    );
  }

  public cerrarModal(): void {
    this.bsModalRef.hide();
    setTimeout(() => {
      this.emitirCierre();
    }, 150);
  }

  private emitirCierre(): void {
    if (!this.cerradoEmitido) {
      this.cerradoEmitido = true;
      this.modalCerrado.emit();
    }
  }

  valoresFormatedos(): FormData | undefined {
    const formData = new FormData();

    const proveedor = this.formDatosProveedor.getFormValues();
    const contactos = this.formProveedorContactos.guardar();
    const datosPago = this.formDatosPago.guardar();
    const expediente = this.formExpedienteProveedor.getFormValues();
    const cambio = this.formProveedorContactos.hasContactosChanged(
      this.proveedor?.contactos ?? [],
      contactos.contactos
    );
    const cambioProductos = this.formDatosProveedor.productosHasChange();
    const datosCambiaron = this.formDatosPago.hasDatosChanged(
      this.proveedor?.datosPago ?? [],
      datosPago.datosPago
    );

    if (contactos.contactos.length == 0) {
      this.alertas.mostrarAlerta(
        "Faltan los contactos",
        "Agrega por lo menos un contacto en el apartado de contactos",
        "info",
        "warning"
      );
      return;
    }

    formData.append("proveedor", JSON.stringify(proveedor));
    if (cambio && contactos.contactos.length > 0) {
      formData.append("change_contactos", "1");
      formData.append("contactos", JSON.stringify(contactos));
    }

    if (datosCambiaron && datosPago.datosPago.length > 0) {
      formData.append("change_datosPago", "1");
      formData.append("datosPago", JSON.stringify(datosPago));
    }

    if (cambioProductos) {
      formData.append("change_productos", "1");
    }

    Object.keys(expediente).forEach((key) => {
      const file = expediente[key];
      if (file instanceof File) {
        formData.append(key, file, file.name);
      }
    });

    return formData;
  }
}
