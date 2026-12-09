import { Component, OnInit} from "@angular/core";

import { ProveedoresService } from "src/app/core/services/compras/proveedores/proveedores.service";
import { CatEstadosService } from "src/app/core/services/cat-estados.service";

import { BsModalRef, BsModalService, ModalOptions } from "ngx-bootstrap/modal";
import { Config } from "datatables.net";
import Swal from "sweetalert2";
import { FuncionesTablas } from "../compras/funciones-tablas";

import { ModalAddProveedorComponent } from "./modal-add-proveedor/modal-add-proveedor.component";
import { ModalUpdtProveedorComponent } from "./modal-updt-proveedor/modal-updt-proveedor.component";
import { ModalShowProveedorComponent } from "./modal-show-proveedor/modal-show-proveedor.component";
import { PermisosService } from 'src/app/core/services/permisos.service';
import { Subscription } from "rxjs";
import { ActivatedRoute } from "@angular/router";

@Component({
  selector: "app-proveedores",
  templateUrl: "./proveedores.component.html",
  styleUrls: ["./proveedores.component.css"],
})
export class ProveedoresComponent implements OnInit {
  estados: any[] = [];
  public data: any;
  formData: FormData = new FormData();

  public modalAbierto: boolean = false;
  public showTable: boolean = false;
  public isLoad: boolean = true;
  public mostrar: boolean = false;
  public isCredit: boolean = false;
  dtOptions: Config = {};
  public modalRef?: BsModalRef;
  public submitted: boolean = false;

  public proveedor: any;
  public expediente: any;
  public archivos: any;
  public tamanioExp: any;

  //Variables funciones tablas
  datosFiltrados: any[] = [];
  private ordenador!: FuncionesTablas<any>;
  busqueda: string = "";
  filtroExpediente: 'todos' | 'desactualizado' | 'incompleto' = 'todos';
  private routeSub!: Subscription;
  tipo: string = '';

  constructor(
    private proveedoresService: ProveedoresService,
    private catEstadosService: CatEstadosService,
    private modalService: BsModalService,
    private permisosService: PermisosService,
    private route: ActivatedRoute,
  ) {}

  public ngOnInit(): void {
    this.routeSub = this.route.paramMap.subscribe(params => {
      this.tipo = params.get('tipo') ?? '';
      this.getAll();
    });
    this.selectLocalidad();
  }

  ngOnDestroy(): void {
    this.routeSub.unsubscribe();
  }

  public openModalNuevo() {
    this.modalAbierto = true;
    const initialState: ModalOptions = {
      initialState: {
        estados: this.estados,
        tipo: this.tipo,
      },
      class: "modal-lg",
    };
    this.modalRef = this.modalService.show(
      ModalAddProveedorComponent,
      initialState
    );
    this.modalRef.content.closeBtnName = "Close";
    this.modalRef.content.event.subscribe(() => {
      this.isLoad = true;
      this.getAll();
    });
    this.modalRef.content.modalCerrado.subscribe(() => {
      this.modalAbierto = false;
    });
  }

  public openModalActualizar() {
    this.modalAbierto = true;
    const initialState: ModalOptions = {
      initialState: {
        proveedor: this.proveedor,
        estados: this.estados,
      },
      class: "modal-lg",
    };
    this.modalRef = this.modalService.show(
      ModalUpdtProveedorComponent,
      initialState
    );
    this.modalRef.content.closeBtnName = "Close";
    this.modalRef.content.event.subscribe(() => {
      this.isLoad = true;
      this.getAll();
    });
    this.modalRef.content.modalCerrado.subscribe(() => {
      this.modalAbierto = false;
    });
  }

  public openModalExpedientes() {
    this.modalAbierto = true;
    const initialState: ModalOptions = {
      initialState: {
        proveedor: this.proveedor,
      },
      class: "modal-md",
    };
    this.modalRef = this.modalService.show(
      ModalShowProveedorComponent,
      initialState
    );
    this.modalRef.content.closeBtnName = "Close";
    this.modalRef.content.event.subscribe((res: any) => {});
    this.modalRef.content.modalCerrado.subscribe(() => {
      this.modalAbierto = false;
    });
  }

  //LLena el select localidad desde cat_estados.json
  public selectLocalidad() {
    this.catEstadosService.getData().subscribe((data) => {
      this.estados = data;
    });
  }

  //Recupera todos los registros de los proveedores
  private getAll() {
    this.isLoad = true;
    this.mostrar = false;
    this.proveedor = null;
    this.data = [];
    this.datosFiltrados = [];
    this.proveedoresService.getCatalogo(this.tipo).subscribe(
      (response) => {
        if (response.status === 'success') {
          this.data = response.data || [];
          this.ordenador = new FuncionesTablas(this.data);
          this.aplicarFiltros();
          this.isLoad = false;
          this.showTable = true;
        } else {
          this.isLoad = false;
          Swal.fire("Error", response.message || "No se pudieron cargar los proveedores", "error");
        }
      },
      (error) => {
        this.isLoad = false;
        console.error("Error fetching data:", error);
        Swal.fire("Error", "Ocurrió un error al consultar los proveedores", "error");
      }
    );
  }

  ordenarPor(columna: keyof any) {
    this.datosFiltrados = this.ordenador.ordenar(columna);
  }

  getIconoOrden(columna: keyof any): string {
    return this.ordenador.getIcono(columna);
  }

  filtrarTabla() {
    this.aplicarFiltros();
  }

  limpiarBusqueda() {
    this.busqueda = "";
    this.filtroExpediente = "todos";
    this.aplicarFiltros();
  }

  aplicarFiltros() {
    if (!this.ordenador) return;

    let resultado = this.ordenador.filtrar(this.busqueda, [
      "nombre",
      "contacto",
      "telefono",
      "localidad",
      "condiciones",
      "rfc"
    ]);

    if (this.filtroExpediente === 'desactualizado') {
      resultado = resultado.filter((item) => !item.expActualizado);
    } else if (this.filtroExpediente === 'incompleto') {
      resultado = resultado.filter((item) => this.tieneDocumentosFaltantes(item));
    }

    this.datosFiltrados = resultado;
  }

  private tieneDocumentosFaltantes(item: any): boolean {
    if (!item?.expediente) return true;
    const campos = [
      'constancia_fiscal',
      'comprobante_domicilio',
      'ine',
      'estado_cuenta',
      'acta_constitutiva',
      'poder_notarial',
      'opinion_cumplimiento',
      'contrato'
    ];
    return campos.some((c) => item.expediente[c] == null);
  }

  //Actualiza el estatus del registro a 0
  public destroy() {
    if (!this.proveedor) return;

    Swal.fire({
      title: "¿Estas seguro?",
      text: `Se eliminará al proveedor "${this.proveedor.nombre}"`,
      icon: "warning",
      confirmButtonText: "Eliminar",
      cancelButtonText: "Cancelar",
      showCancelButton: true,
      reverseButtons: true,
      customClass: {
        confirmButton: "fw-semibold btn btn-danger ms-2 px-4",
        cancelButton: "fw-semibold btn btn-secondary ms-2 px-4",
      },
      buttonsStyling: false,
    }).then((result) => {
      if (result.value) {
        this.isLoad = true;
        this.proveedoresService.destroy(this.proveedor.id).subscribe(
          (response) => {
            if (response.status === "success") {
              this.mostrar = false;
              this.proveedor = null;
              this.getAll();
              Swal.fire({
                title: "¡Borrado!",
                text: "El proveedor se borró correctamente.",
                buttonsStyling: false,
                icon: "success",
                customClass: {
                  confirmButton: "btn btn-success px-4",
                },
              });
            } else {
              this.isLoad = false;
              Swal.fire({
                title: "Error!",
                text: response.message || "Hubo un error al borrar",
                buttonsStyling: false,
                icon: "error",
                customClass: {
                  confirmButton: "btn btn-danger px-4",
                },
              });
            }
          },
          (error) => {
            this.isLoad = false;
            console.error("Error fetching data:", error);
            Swal.fire({
              title: "Error!",
              text: "Ocurrió un error al eliminar el proveedor",
              buttonsStyling: false,
              icon: "error",
              customClass: {
                confirmButton: "btn btn-danger px-4",
              },
            });
          }
        );
      }
    });
  }

  //Función para resaltar el elemento seleccionado
  public seleccionar(dato: any) {
    if (this.proveedor?.id === dato.id && this.mostrar) {
      this.mostrar = false;
      this.proveedor = null;
      this.expediente = null;
      return;
    }
    this.mostrar = true;
    this.proveedor = dato;
    this.isCredit = false;
  }

  trackByProveedor(index: number, item: any): number {
    return item.id;
  }


    tienePermiso(permiso: string = null): boolean {
    if (!permiso) return true;
    return this.permisosService.tienePermiso(permiso);
  }

  setClase(item:any, propiedad:any){
    if(item.expediente ==  null){
      return 'fa-window-close text-danger'
    }

    if(item.expediente[propiedad] != null){
      return 'text-info fa-check-square'
    }else{
      return 'fa-window-close text-danger'
    }
  }
}
