import { Component, EventEmitter, OnDestroy, OnInit } from "@angular/core";
import { ProveedoresService } from "src/app/core/services/compras/proveedores/proveedores.service";
import { BsModalRef } from "ngx-bootstrap/modal";
import { SwalComprsServiceService } from "src/app/core/services/compras/swal-comprs-service.service";

@Component({
  selector: "app-modal-show-proveedor",
  templateUrl: "./modal-show-proveedor.component.html",
  styleUrls: ["./modal-show-proveedor.component.css"],
})
export class ModalShowProveedorComponent implements OnInit, OnDestroy {
  public modalCerrado: EventEmitter<any> = new EventEmitter();
  public event: EventEmitter<any> = new EventEmitter();
  public proveedor: any;
  public expediente: any;
  public archivos: any;
  public tamanioExp: any;
  public downloadable: boolean = false;
  public isLoad: boolean = false;
  public downloading: boolean = false;
  public errorCarga: string | null = null;
  private cerradoEmitido: boolean = false;

  constructor(
    private alertasService: SwalComprsServiceService,
    private proveedoresService: ProveedoresService,
    public bsModalRef: BsModalRef
  ) {}

  public ngOnInit(): void {
    this.getExpediente();
  }

  ngOnDestroy(): void {
    this.emitirCierre();
  }

  public descargarExpediente() {
    this.downloading = true;
    this.proveedoresService.descargarExpediente(this.proveedor.id).subscribe(
      (response) => {
        const blob = new Blob([response], { type: "application/zip" });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = `Expediente_${this.proveedor.nombre}.zip`;
        link.click();
        window.URL.revokeObjectURL(url);
        this.downloading = false;
      },
      () => {
        this.alertasService.mostrarAlerta(
          "Error",
          "No se encontraron archivos para descargar",
          "error",
          "danger"
        );
        this.downloading = false;
      }
    );
  }

  private getExpediente() {
    this.isLoad = false;
    this.errorCarga = null;
    this.proveedoresService.getExp(this.proveedor.id).subscribe(
      (response) => {
        if (response) {
          this.expediente = response.data;
          this.downloadable = response.descargable;
          this.archivos = this.expediente;
          this.tamanioExp = response.tamanio;
          this.isLoad = true;
        } else {
          this.errorCarga = "No se pudo cargar el expediente del proveedor.";
          this.isLoad = true;
        }
      },
      (error) => {
        console.error("Error fetching data:", error);
        this.errorCarga = "Ocurrió un error al consultar el expediente.";
        this.isLoad = true;
      }
    );
  }

  openFile(rutaArchivo: string) {
    this.proveedoresService.abrirArchivo(rutaArchivo);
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
}
