import { Component, EventEmitter, OnDestroy, ViewChild } from "@angular/core";

import { SwalComprsServiceService } from "src/app/core/services/compras/swal-comprs-service.service";
import { ProveedoresService } from "src/app/core/services/compras/proveedores/proveedores.service";
import { BsModalRef } from "ngx-bootstrap/modal";

import { FormDatosProveedorComponent } from "../forms/form-datos-proveedor/form-datos-proveedor.component";
import { FormExpedienteProveedorComponent } from "../forms/form-expediente-proveedor/form-expediente-proveedor.component";
import { FormProveedorContactosComponent } from "../forms/form-proveedor-contactos/form-proveedor-contactos.component";
import { FormDatosPagoComponent } from "../forms/form-datos-pago/form-datos-pago.component";

@Component({
  selector: "app-modal-add-proveedor",
  templateUrl: "./modal-add-proveedor.component.html",
  styleUrls: ["./modal-add-proveedor.component.css"],
})
export class ModalAddProveedorComponent implements OnDestroy {
  public estados: any;
  public tipo = "";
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
    public bsModalRef: BsModalRef,
    private alertas: SwalComprsServiceService
  ) {}

  ngOnDestroy(): void {
    this.emitirCierre();
  }

  public save() {
    if (!this.formDatosProveedor.isValid() || !this.formProveedorContactos.isValid()) {
      this.alertas.mostrarAlerta("Alerta", "Debes llenar correctamente todos los campos", "warning", "warning");
      return;
    }

    const data = this.valoresFormatedos();
    if (!data) {
      return;
    }

    this.saving = true;
    this.proveedoresService.save(data).subscribe(
      (response) => {
        if (response.status === "success") {
          this.event.emit(true);
          this.alertas.mostrarAlerta("Guardado", "Proveedor registrado correctamente", "success", "success");
          this.saving = false;
          this.cerrarModal();
        } else {
          this.alertas.mostrarAlerta("Error", response.message, "error", "danger");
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

  valoresFormatedos() {
    const formData = new FormData();
    const proveedor = this.formDatosProveedor.getFormValues();
    const contactos = this.formProveedorContactos.guardar();
    const expediente = this.formExpedienteProveedor.getFormValues();
    const datosPago = this.formDatosPago.guardar();

    if (contactos.contactos.length == 0) {
      this.alertas.mostrarAlerta(
        "Faltan los contactos",
        "Agrega por lo menos un contacto en el apartado de contactos",
        "info",
        "warning"
      );
      return;
    }

    if (datosPago.datosPago.length > 0) {
      formData.append("datosPago", JSON.stringify(datosPago));
    }

    proveedor.tipo = this.tipo;
    formData.append("proveedor", JSON.stringify(proveedor));
    formData.append("contactos", JSON.stringify(contactos));

    Object.keys(expediente).forEach((key) => {
      const file = expediente[key];
      if (file instanceof File) {
        formData.append(key, file, file.name);
      }
    });

    return formData;
  }
}
