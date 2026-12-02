import {
  Component,
  Input,
  Output,
  OnInit,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  EventEmitter,
} from "@angular/core";
import { FormArray, FormBuilder, FormGroup, Validators } from "@angular/forms";
import { Subscription } from "rxjs";
import Swal from "sweetalert2";

import { ComprasService } from "src/app/core/services/compras/compras.service";
import { CotizacionesService } from "src/app/core/services/compras/cotizaciones/cotizaciones.service";
import { OrdenesCompraService } from "src/app/core/services/compras/ordenesCompra/ordenes-compra.service";
import { SwalComprsServiceService } from "src/app/core/services/compras/swal-comprs-service.service";
import { DetallesSolicitudService } from "src/app/core/services/compras/detalles-solicitud.service";
import { EstadoSolicitud } from "../../estado-solicitud.enum";
import { CatUnidadesMedidasService } from "src/app/core/services/compras/unidadesMedidas/cat-unidades-medidas.service";
import { PermisosService } from "src/app/core/services/permisos.service";

@Component({
  selector: "app-table-detalles-solicitud",
  templateUrl: "./table-detalles-solicitud.component.html",
  styleUrl: "./table-detalles-solicitud.component.css",
})
export class TableDetallesSolicitudComponent implements OnInit, OnChanges, OnDestroy {
  public enEsts = EstadoSolicitud;

  @Input() mostrarTotal: boolean = false;
  @Input() solicitudCompra: any;
  @Input() ordenCompra: any;
  @Input() tipo: any;
  @Input() modifica: any;

  @Output() openModal = new EventEmitter<string>();
  @Output() showTotal = new EventEmitter<boolean>();
  @Output() savePrices = new EventEmitter<void>();
  @Output() actualizarStatus = new EventEmitter<void>();
  @Output() actualizarDetalles = new EventEmitter<void>();
  @Output() setDataCotizacion = new EventEmitter<any>();

  public formulario!: FormGroup;
  public formOrdenCompra: FormGroup;

  public isLoad: boolean = true;
  public mostrarObs: boolean = false;
  public saving: boolean = false;
  public sending: boolean = false;
  public modoLectura: boolean = false;
  public submittedDetail: boolean = false;

  public unidadMedidas: any[] = [];
  public cotProv: any[] = [];
  public totals: any = {};
  public detalles: any[] = [];

  public cotizacion: any;
  public totalMasBajo: number | null = null;
  public proveedorSelec: any;

  private estatusSub?: Subscription;

  constructor(
    public compras: ComprasService,
    public cotizacionesService: CotizacionesService,
    public ordenesComprasService: OrdenesCompraService,
    public detallesService: DetallesSolicitudService,
    public alertasService: SwalComprsServiceService,
    public formBuilder: FormBuilder,
    public catUnidadesMedidasService: CatUnidadesMedidasService,
    public permisosService: PermisosService
  ) { }

  /**
   * Indica si la tabla permite editar detalles (antes de cotización, en cotización o en espera de autorización macro)
   */
  get esModoEdicionDetalles(): boolean {
    return (
      this.solicitudCompra?.estatus <= this.enEsts.EnCotizacion ||
      this.solicitudCompra?.estado === "ESP. AUT. MACRO"
    );
  }

  /**
   * Indica si la tabla está en fase de cotización/precios editables por proveedor
   */
  get esModoPreciosCotizacion(): boolean {
    return (
      this.solicitudCompra?.estatus >= this.enEsts.EnCotizacion &&
      this.solicitudCompra?.estado !== "ESP. AUT. MACRO"
    );
  }

  /**
   * Atajo para acceder al FormArray de detalles editables
   */
  get detallesFormArray(): FormArray {
    return this.formulario.get("detalles") as FormArray;
  }

  ngOnInit(): void {
    this.buildForm();
    this.getUnidades();
    this.getDetalles();

    this.estatusSub = this.compras.actualizarEstatus$.subscribe(() => {
      this.getDetalles();
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes["solicitudCompra"] && !changes["solicitudCompra"].firstChange) {
      this.getDetalles();
    }
  }

  ngOnDestroy(): void {
    this.estatusSub?.unsubscribe();
  }

  verReferencia(image: string) {
    this.openModal.emit(image);
  }

  udtShowTotal(valor: boolean) {
    this.showTotal.emit(valor);
  }

  setCotizacion(data: any) {
    this.setDataCotizacion.emit(data);
  }

  /**
   * Construye el formulario reactivo para editar detalles
   */
  public buildForm() {
    this.formulario = this.formBuilder.group({
      detalles: this.formBuilder.array([]),
    });
  }

  /**
   * Recupera el catálogo de unidades de medida
   */
  private getUnidades() {
    this.catUnidadesMedidasService.getAll().subscribe(
      (response) => {
        if (response) {
          this.unidadMedidas = response.data;
        } else {
          this.alertasService.mostrarAlerta("Error!", response.message, "error", "danger");
        }
      },
      (error) => {
        this.alertasService.mostrarAlerta("Error!", `Error fetching data: ${error}`, "error", "danger");
      }
    );
  }

  /**
   * Recupera el detalle de la solicitud.
   * En modo edición de detalles carga el FormArray y las cotizaciones informativas.
   * En modo cotización/precios agrega columnas e inputs de precios por proveedor.
   */
  public getDetalles() {
    if (!this.solicitudCompra?.id) return;

    this.isLoad = true;
    this.compras.getOne(this.solicitudCompra.id).subscribe(
      (response) => {
        if (response) {
          this.detalles = response.data || [];

          if (this.esModoEdicionDetalles) {
            this.detallesFormArray.clear();
            this.cargarDatos();
            this.setModoLectura(true);
          }

          if (this.esModoPreciosCotizacion) {
            this.getProveedoresCotizacion();
            this.addProveedorColumns();

            this.mostrarTotal = true;
            this.udtShowTotal(true);
          } else if (this.esModoEdicionDetalles) {
            this.getProveedoresCotizacion();
          } else {
            this.isLoad = false;
          }
        } else {
          this.alertasService.mostrarAlerta("Error!", response.message, "error", "danger");
          this.isLoad = false;
        }
      },
      (error) => {
        this.alertasService.mostrarAlerta("Error!", `Error fetching data: ${error}`, "error", "danger");
        this.isLoad = false;
      }
    );
  }

  /**
   * Recupera proveedores-cotizacion
   */
  public getProveedoresCotizacion() {
    this.cotizacionesService.getOne(this.solicitudCompra.id).subscribe(
      (response) => {
        if (response) {
          this.cotProv = response.data || [];
          this.cotizacion = response.dataCotizacion;

          if (this.esModoPreciosCotizacion) {
            this.setCotizacion(this.cotizacion);
            this.addProveedorColumns();
          }
          this.isLoad = false;
        } else {
          this.alertasService.mostrarAlerta("Error guardando los datos:", response.message, "error", "danger");
          this.isLoad = false;
        }
      },
      (error) => {
        this.alertasService.mostrarAlerta("Error guardando los datos:", error, "error", "danger");
        this.isLoad = false;
      }
    );
  }

  /**
   * Crea un FormGroup a partir de un objeto (o vacío si no se pasa algún valor)
   */
  private crearDetalle(dato?: any): FormGroup {
    const unidad = `${dato?.DetalleAutotanque?.DatosVehiculo?.eco} ${dato?.DetalleAutotanque?.DatosVehiculo?.marca} ${dato?.DetalleAutotanque?.DatosVehiculo?.submarca} (${dato?.DetalleAutotanque?.DatosVehiculo?.modelo}) - ${dato?.DetalleAutotanque?.DatosVehiculo?.no_serie}`;
    return this.formBuilder.group({
      id: [dato?.id ?? null],
      cantidad: [dato?.cantidad ?? 1, Validators.required],
      descripcion: [dato?.descripcion ?? "", Validators.required],
      observaciones: [dato?.observaciones ?? ""],
      unidadMedida: [dato?.unidadMedida?.id ?? null, Validators.required],
      img_referencia: [dato?.img_referencia ?? null],
      solicitudes_compra_id: [dato?.solicitudes_compra_id ?? null],
      autotanque: [unidad ?? ""],
      no_serie: [dato?.DetalleAutotanque?.DatosVehiculo?.no_serie ?? null],
      confirmado: [dato?.confirmado ?? 0],
      recuperable: [dato?.recuperable ?? 0],
    });
  }

  private cargarDatos(): void {
    this.detalles.forEach((dato) => this.detallesFormArray.push(this.crearDetalle(dato)));
  }

  agregarDetalle(): void {
    this.detallesFormArray.push(this.crearDetalle());
  }

  eliminarDetalle(index: number): void {
    this.detallesFormArray.removeAt(index);
  }

  getDetalleControl(i: number, controlName: string) {
    return (this.detallesFormArray.at(i) as FormGroup).get(controlName)!;
  }

  /**
   * Normaliza confirmado a 1/0 antes de enviar al backend
   */
  getValuesform(): any[] {
    return this.formulario.value.detalles.map((dato: any) => ({
      ...dato,
      confirmado: dato.confirmado ? 1 : 0,
    }));
  }

  public modificarDetalles() {
    this.sending = true;
    const values = this.getValuesform();

    if (this.validarTamaño(values)) {
      Swal.fire({
        title: "¿Estas seguro?",
        text: "Los detalles se actualizaran",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#3085d6",
        cancelButtonColor: "#d33",
        confirmButtonText: "Si",
        cancelButtonText: "No",
        reverseButtons: true
      }).then((result) => {
        if (result.isConfirmed) {
          this.detallesService.edit(this.solicitudCompra.id, values).subscribe(
            (response) => {
              if (response.status === "success") {
                this.alertasService.mostrarAlerta(
                  "Actualizado",
                  "Se han actualizado los detalles de la solicitud",
                  "success",
                  "success"
                );
                this.detallesFormArray.clear();
                this.getDetalles();
              } else {
                this.alertasService.mostrarAlerta("Error", response.message, "warning", "warning");
              }
              this.sending = false;
            },
            (error) => {
              console.error("Error enviando datos:", error);
              this.sending = false;
            }
          );
        } else {
          this.sending = false;
        }
      });
    } else {
      this.alertasService.mostrarAlerta("Error", "Ningun elemento esta autorizado", "error", "danger");
      this.sending = false;
    }
  }

  validarTamaño(datos: any[]): boolean {
    const contador = datos.reduce((acc, detalle) => acc + detalle.confirmado, 0);
    return contador !== 0;
  }

  /**
   * Habilita o inhabilita los campos del formulario
   */
  toggleModoLectura() {
    this.setModoLectura(!this.modoLectura);
  }

  private setModoLectura(lectura: boolean) {
    this.modoLectura = lectura;
    this.detallesFormArray.controls.forEach((control) => {
      if (this.modoLectura) {
        control?.disable();
      } else {
        control?.enable();
      }
    });
  }

  sumarDetalle(dataSource: any[]) {
    return dataSource.reduce((acumulador, objeto) => {
      return (
        acumulador +
        ((objeto["importe_unitario"] ?? 0) * (objeto["detalle_solicitud"]?.["cantidad"] ?? 0) || 0)
      );
    }, 0);
  }

  /**
   * Agrega columnas e inputs de precios por proveedor
   */
  private addProveedorColumns() {
    this.cotProv.forEach((cotizacion) => {
      const proveedorId = cotizacion.proveedores_id.id;

      this.detalles.forEach((detalle) => {
        const detalleCotizacion = cotizacion.detalles.find(
          (d: any) => d.detalle_solicitud_id === detalle.id
        );

        detalle["precio_" + proveedorId] = detalleCotizacion
          ? detalleCotizacion.importe_unitario
          : "";

        detalle["disabled_" + proveedorId] = !!detalleCotizacion;
      });
      this.updateTotals();
    });
  }

  /**
   * Actualiza los valores de totales
   */
  public updateTotals() {
    this.totals = {};
    this.cotProv.forEach((cotizacion) => {
      let total = 0;
      const proveedorId = cotizacion.proveedores_id.id;
      this.detalles.forEach((detalle) => {
        const precio = parseFloat(detalle["precio_" + proveedorId]);
        if (!isNaN(precio)) {
          total += precio * detalle.cantidad;
        }
      });

      this.totals["precio_" + proveedorId] = total;
    });
    this.totalMasBajo = this.getTotalMasBajo();
    this.isLoad = false;
  }

  /**
   * Recupera el total más bajo
   */
  getTotalMasBajo(): number | null {
    let tmasBajo = Number.MAX_VALUE;
    for (let prov of this.cotProv) {
      let total = this.totals["precio_" + prov.proveedores_id.id];
      if (total < tmasBajo) {
        tmasBajo = total;
      }
    }
    if (tmasBajo != 0 && tmasBajo !== Number.MAX_VALUE) {
      return tmasBajo;
    }
    return null;
  }

  /**
   * Guarda los precios capturados dentro de la tabla
   */
  public guardarPrecios() {
    this.saving = true;
    const formData = new FormData();
    const selectedFiles = this.cotizacionesService.getSelectedFiles();
    const selectedObservaciones = this.cotizacionesService.getObservaciones();

    this.cotProv.forEach((proveedor) => {
      this.detalles.forEach((detalle) => {
        const proveedorId = proveedor.proveedores_id.id;
        const precio = detalle["precio_" + proveedorId];

        if (!detalle["disabled_" + proveedorId] && precio) {
          formData.append(`precios[${detalle.id}][${proveedor.id}]`, precio.toString());
        }
      });

      if (selectedFiles[proveedor.id]) {
        formData.append(`files[${proveedor.id}]`, selectedFiles[proveedor.id]);
      }

      const comentario = selectedObservaciones[proveedor.id]?.trim();
        if (comentario && !proveedor.observaciones && !proveedor.comentario) {
          formData.append(`comentarios[${proveedor.id}]`, comentario);
        }
    });

    this.cotizacionesService.save(formData).subscribe(
      (response) => {
        if (response.status === "success") {
          this.alertasService.mostrarAlerta("Enviado", response.message, "success", "success");
          this.getDetalles();
          this.cotizacionesService.clearFiles();
          this.cotizacionesService.clearObservaciones();
          this.isLoad = false;
          this.saving = false;
        } else {
          this.alertasService.mostrarAlerta("Error guardando los datos:", response.message, "error", "danger");
          this.saving = false;
        }
      },
      (error) => {
        this.alertasService.mostrarAlerta("Error guardando los datos:", error, "error", "danger");
        this.saving = false;
      }
    );
  }

  copiarTexto(texto: string): void {
    navigator.clipboard
      .writeText(texto)
      .then(() => { })
      .catch((err) => {
        console.error("Error al copiar al portapapeles", err);
      });
  }

  tienePermiso(permiso: string = null): boolean {
    if (!permiso) return true;
    return this.permisosService.tienePermiso(permiso);
  }

  /**
   * Habilita los inputs de una columna para editar el proveedor
   * @param proveedorId id del proveedor
   */
  public habilitarEdicionProveedor(proveedorId: number) {
    this.detalles.forEach((detalle) => {
      detalle["disabled_" + proveedorId] = false;
    });

    this.alertasService.mostrarAlerta(
      "Modo edición activado",
      "Ya puedes modificar los precios guardados",
      "info",
      "info"
    );
  }
}
