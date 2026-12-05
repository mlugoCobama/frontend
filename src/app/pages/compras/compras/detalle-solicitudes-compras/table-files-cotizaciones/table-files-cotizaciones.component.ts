import { Component, Input, Output, OnInit, OnChanges, SimpleChanges, EventEmitter, AfterViewInit, ViewChild } from '@angular/core';
import { ProveedoresService } from "src/app/core/services/compras/proveedores/proveedores.service";
import { UsuariosService } from 'src/app/core/services/compras/usuarios.service';
import { CotizacionesService } from "src/app/core/services/compras/cotizaciones/cotizaciones.service";
import { FormBuilder, FormControl, FormGroup, Validators, } from "@angular/forms";
import { EstadoSolicitud } from '../../estado-solicitud.enum';
import { SwalComprsServiceService } from 'src/app/core/services/compras/swal-comprs-service.service';
import { PermisosService } from 'src/app/core/services/permisos.service';
import { FormDatosEntregaOcComponent } from '../form-datos-entrega-oc/form-datos-entrega-oc.component';
import { OrdenesCompraService } from 'src/app/core/services/compras/ordenesCompra/ordenes-compra.service';
import Swal from 'sweetalert2';
import { ComprasService } from 'src/app/core/services/compras/compras.service';
import { BsModalRef, BsModalService } from 'ngx-bootstrap/modal';
import { LocalStorageServiceService } from 'src/app/core/services/local-storage-service.service';
import { ModalSetup2faComponent, UsuarioSetup2FA } from './modal-setup-2fa/modal-setup-2fa.component';

@Component({
  selector: "app-table-files-cotizaciones",
  templateUrl: "./table-files-cotizaciones.component.html",
  styleUrl: "./table-files-cotizaciones.component.css",
})
export class TableFilesCotizacionesComponent implements AfterViewInit, OnChanges {
  @ViewChild("formDatosOC", { static: false })
  formDatosOC!: FormDatosEntregaOcComponent;
  public sending: boolean = false;

  @Input() solicitudCompra: any = {};
  @Input() cotProv: any = [];
  @Input() detalles: any = [];
  @Input() mostrarObs: any = [];
  @Input() ordenCompra: any = {};
  @Input() saving: any = false;
  @Input() cotizacion!: any;

  @Input() tipo: any = null;
  // @Input() isLoad: any;

  @Output() savePrices = new EventEmitter<void>();
  @Output() selectCotizacion = new EventEmitter<object>();
  @Output() actualizarDetalles = new EventEmitter<void>();
  @Output() actualizarStatus = new EventEmitter<void>();

  public formOrdenCompra!: FormGroup;

  text: string = "";
  longitudMaxima: number = 150;
  caracteresRestantes: number = this.longitudMaxima;

  public selectedFiles: { [key: number]: File } = {};
  public observaciones: { [key: number]: string } = {};
  public proveedorSelec: any;
  public empresas: any = [];
  public isLoading: boolean = true;
  public isLoad: boolean = true;
  public showPanelCotizaciones: boolean = false;
  public enEsts = EstadoSolicitud;


  public proveedorSeleccionado: any;
  public datosPago: any;
  public showUploadDoc: boolean = false;
  public motivoCambioProveedor: string = '';
  public intentoAutorizar: boolean = false;
  public solicitandoAutorizacion: boolean = false;

  public autorizando: boolean = false;
  private bsModal2faRef?: BsModalRef;

  constructor(
    private proveedoresService: ProveedoresService,
    private cotizacionesService: CotizacionesService,
    private usuariosService: UsuariosService,
    private ordenesComprasService: OrdenesCompraService,
    public formBuilder: FormBuilder,
    private alertasService: SwalComprsServiceService,
    private permisosService: PermisosService,
    private comprasService: ComprasService,
    private modalService: BsModalService,
    private localStorageService: LocalStorageServiceService,
  ) { }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes["cotProv"] || changes["solicitudCompra"]) {
      if(this.cotProv.length> 0){
        this.seleccionarPorAutoAdmin();
      }
    }
  }

  ngAfterViewInit(): void {
    this.getEmpresas();
    this.buildForm();
    this.seleccionarPorAutoAdmin();
  }

  /**
   * Si el usuario no tiene permiso para seleccionar cotización manualmente,
   * selecciona automáticamente la opción con auto_admin == 1.
   */
  private seleccionarPorAutoAdmin(): void {
    // if (
    //   this.tienePermiso("view chks seleccionar cotizacion") ||
    //   !Array.isArray(this.cotProv) ||
    //   this.cotProv.length === 0
    // ) {
    //   return;
    // }

    const provAutoAdmin = this.cotProv.find((prov: any) => prov?.auto_admin == 1);
    const provCompras = this.cotProv.find((prov: any) => prov?.compras == 1);

    if (provCompras) {
      this.proveedorSeleccionado = provCompras;
    }

    if (!provAutoAdmin && !this.tienePermiso("view chks seleccionar cotizacion")) {
      this.proveedorSeleccionado = provCompras;
      return;
    }

    const estatusValidos = [this.enEsts.EspAutPlanta, this.enEsts.EnCotizacion, this.enEsts.OrdenCompra];
    const isNecessary = estatusValidos.includes(this.solicitudCompra.estatus);

    if (this.totalCotizacion(provAutoAdmin) > 0 && isNecessary) {
      this.proveedorSeleccionado = provAutoAdmin;
      // this.selectedHasChange(provAutoAdmin);
      this.mostrarObs = true;
    }
  }

  guardarPrecios() {
    this.savePrices.emit();
  }


  /**
   * construye el formulario
   */
  private buildForm() {
    return new Promise((resolve, reject) => {
      this.formOrdenCompra = this.formBuilder.group({
        entrega: new FormControl("", Validators.required),
        observaciones: new FormControl(null),
      });
      resolve(true);
    });
  }

  get ordenCompraFormControl() {
    return this.formOrdenCompra.controls;
  }

  /**
   *  Envía los valores del formulario al servicio
   */
  public setValuesForm() {
    this.cotizacionesService.setForm(this.formOrdenCompra);
  }

  /**
   * Maneja los archivos almacenados en los inputs
   * @param event cambio de archivo en el input
   * @param proveedorId id del proveedor/input
   */
  onFileChange(event: Event, proveedorId: number) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.cotizacionesService.setSelectedFile(proveedorId, input.files[0]);
      this.selectedFiles[proveedorId] = input.files[0];
    }
  }

  onObservacionChange(cotizacionProvId: number, valor: string): void {
    this.observaciones[cotizacionProvId] = valor;
    this.cotizacionesService.setObservacion(cotizacionProvId, valor);
  }

  /**
   * abre los archivos en una pestaña nueva
   * @param prov ruta del archivo
   */
  verArchivos(prov: any) {
    this.proveedoresService.abrirArchivo(prov);
  }

  /**
   * Recupera el catalogo de empresas (Select empresa)
   */
  public getEmpresas() {
    if (this.solicitudCompra.estatus === this.enEsts.EnCotizacion) {
      this.usuariosService.getEmpresas().subscribe(
        (response) => {
          if (response) {
            const rawData = response.data;

            if (this.tipo != null) {
              /**Filtro para solo mostrar las empresas que tienen acceso a macrotaller */
              this.empresas = rawData.filter(
                (objeto:any) => objeto.isAgencia === false
              );
            } else {
              this.empresas = rawData;
            }
            this.isLoading = false;
          } else {
            this.alertasService.mostrarAlerta(
              "Error",
              response.message,
              "error",
              "danger"
            );
          }
        },
        (error) => {
          this.alertasService.mostrarAlerta("Error", error, "error", "danger");
        }
      );
    }
  }

  tienePermiso(permiso: string = ''): boolean {
    if (!permiso) return true;
    return this.permisosService.tienePermiso(permiso);
  }

  /**
   * Metodo para generar la orden de compra
   * @returns
   */
  public async generarOrden() {
    if (!this.formDatosOC.isValid()) {
      this.alertasService.mostrarAlerta(
        "Error",
        "Entrega, forma de pago y fecha de entrega son obligatorios",
        "warning",
        "warning"
      );
      return;
    }

    const datos = this.formatData();
    const modoPago = Number(datos?.modoPago);
    const formaPagoTexto = modoPago === 2 ? "Crédito" : modoPago === 1 ? "Contado" : "seleccionada";
    const estadoDestinoTexto =
      modoPago === 2
        ? "En Surtido"
        : modoPago === 1
          ? "Solicitado a Pago"
          : "siguiente";

    const confirmacion = await Swal.fire({
      title: "¿Confirmar generación de orden?",
      html: `Seleccionaste la forma de pago <strong>${formaPagoTexto}</strong>, por lo que la solicitud se moverá al estado <strong>${estadoDestinoTexto}</strong>. ¿Deseas continuar?`,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      confirmButtonText: "Sí, generar orden",
      cancelButtonText: "Cancelar",
      reverseButtons: true
    });

    if (!confirmacion.isConfirmed) {
      return;
    }

    this.sending = true;

    this.ordenesComprasService.save(datos).subscribe(
      (response) => {
        if (response.status === "success") {
          this.alertasService.mostrarAlerta(
            "Guardado",
            "Se generó correctamente la orden de compra",
            "success",
            "success"
          );
          this.actualizarDetalles.emit();
          this.actualizarStatus.emit();
          this.mostrarObs = false;
          this.sending = false;
        } else {
          this.alertasService.mostrarAlerta(
            "Error",
            response.message,
            "warning",
            "warning"
          );
          this.sending = false;
        }
      },
      (error) => {
        this.alertasService.mostrarAlerta(
          "Error guardando los datos:",
          error,
          "error",
          "danger"
        );
        this.sending = false;
      }
    );
  }

  /**
   * formateo de datos para generar la orden de compra
   */
  public formatData() {
    const datos = {
      ...this.formDatosOC.getFormValues(),
      cotizaciones_id: this.proveedorSeleccionado?.cotizaciones_id,
      id_cotizacion_prov: this.proveedorSeleccionado?.id,
      id_solicitud_compra: this.solicitudCompra?.id,
      total_orden: this.totalCotizacion(this.proveedorSeleccionado),
    };
    return datos;
  }

  public manejoCheck(prov: any): void {
    const total = this.totalCotizacion(prov);
    const noAutorizado = prov.autorizado === 0;

    // if (total > 50000 && noAutorizado && this.solicitudCompra.tipo != 3) {
    //   this.solicitarAutorizacion();
    //   return;
    // }

    if (total === 0) {
      // this.compras.setMostrarBoton(false);
      this.mostrarObs = false;
      this.alertasService.mostrarAlerta(
        "El total de la cotización debe ser mayor a 0",
        "Carga los precios y da click en el botón de guardar precios",
        "info",
        "info"
      );
      return;
    }

    this.proveedorSeleccionado = prov;

    this.selectedHasChange(prov);
    // this.proveedorSelec = prov;
    // this.compras.setMostrarBoton(true);
    this.mostrarObs = true;
  }

  /**
   * Calculo de la cotizacion seleccionada
   * @param prov cotizacionProveeedor
   * @returns total de la cotizacion con impuestos
   */
  totalCotizacion(prov: any) {
    const detalles = prov?.detalles ?? [];
    let totalCotizacion = 0;
    detalles.forEach((detalle: any) => {
      const total =
        Number(detalle.importe_unitario) *
        Number(detalle.detalle_solicitud.cantidad);
      totalCotizacion = totalCotizacion + total;
    });
    return totalCotizacion * 1.16;
  }

  /**
   * Alerta para oicitud e autorizacion cuando se supera el limite de 50000
   */
  private solicitarAutorizacion() {
    Swal.fire({
      title: "La cotización supera el limite establecido",
      text: "Es necesario que la planta autorice esto \n ¿Deseas solicitar autorizacion ahora?",
      icon: "warning",
      showCancelButton: true,
      reverseButtons: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      confirmButtonText: "Si",
      cancelButtonText: "No, intentar con otra cotización",
    }).then((result) => {
      if (result.isConfirmed) {
        this.enviarSolAutorizacion();
      }
    });
  }




  /**
   * Metodo para invocar el servicio de solicitud de autorización
   */
  public enviarSolAutorizacion() {
    this.solicitandoAutorizacion = true;
    let total = 0;
    let rutas = 0;

    this.cotProv.forEach((prov: any) => {
      const totalCot = this.totalCotizacion(prov);
      if (totalCot && prov.ruta) {
        total = +totalCot + total;
        rutas = rutas + 1;
      }
    });

    if (total == 0 || rutas == 0) {
      this.alertasService.mostrarAlerta(
        "Error",
        "Debes llenar por lo menos una cotizacion",
        "error",
        "danger"
      );
      this.solicitandoAutorizacion = false;
      return;
    }

    const payload = {
      idSolicitud: this.solicitudCompra.id,
      cotizacion: this.proveedorSeleccionado
    };

    this.cotizacionesService
      .solicitarAutorizacion(this.solicitudCompra.id, payload)
      .subscribe(
        (response) => {
          if (response.status === "success") {
            this.alertasService.mostrarAlerta(
              "Enviado",
              "Se ha solicitado la autorización por parte de la planta",
              "success",
              "success"
            );
            this.actualizarStatus.emit();
          } else {
            this.alertasService.mostrarAlerta(
              "Error guardando los datos:",
              response.message,
              "error",
              "danger"
            );
          }
          this.solicitandoAutorizacion = false;
        },
        (error) => {
          this.alertasService.mostrarAlerta(
            "Error guardando los datos:",
            error,
            "error",
            "danger"
          );
          this.solicitandoAutorizacion = false;
        }
      );
  }

  /**
   * Evento para actualizar el detalle
   */
  public actDetalle() {
    this.actualizarStatus.emit();
    this.actualizarDetalles.emit();
  }

  /**
   * Metodo para renviar correo
   * @param item fila del cotProv
   */
  public reenviarSC(item: any) {
    item.loading = true;
    const data = {
      id: item?.id,
      proveedores: [item?.proveedores_id?.id],
      consideraciones: "",
      solicitudes_compra_id: this.solicitudCompra?.id,
      // loading : item.loading
    };

    this.cotizacionesService.reenviarCorreo(data).subscribe(
      (response) => {
        if (response.status === "success") {
          this.alertasService.mostrarAlerta(
            "Guardado",
            "Se reenvió correctamente el correo de solicitud de cotización",
            "success",
            "success"
          );
          item.loading = false;
        } else {
          this.alertasService.mostrarAlerta(
            "Error",
            response.message,
            "warning",
            "warning"
          );
          item.loading = false;
        }
      },
      (error) => {
        this.alertasService.mostrarAlerta(
          "Error guardando los datos:",
          error,
          "error",
          "danger"
        );
        item.loading = false;
      }
    );
  }

  getProveedorSeleccionado() {
    const proveedorSeleccionado = this.cotProv.find((u: any) => u.seleccionado == 1);
    return proveedorSeleccionado?.proveedores_id?.datos_pago[0];
  }

  quitarCotizacion(prov: any) {
    prov.ruta = null;
    prov.showUploadDoc = true;
  }

  public updateFileCotizacion(prov: any) {
    prov.isLoading = true;
    if (!this.selectedFiles[prov.id]) {
      this.alertasService.mostrarAlerta('Error', 'No cargaste ningun archivo', 'error', 'danger');
      prov.isLoading = false;
      return;
    }

    const formData = new FormData();
    formData.append(`files[${prov.id}]`, this.selectedFiles[prov.id]);

    this.cotizacionesService.subirCotizacionDestiempo(formData).subscribe(
      (response) => {
        if (response.status === "success") {
          this.alertasService.mostrarAlerta(
            "Guardado", "Se actualizo correctamente el archivo", "success", "success"
          );
          prov.isLoading = false;
          this.actualizarDetalles.emit();
        } else {
          prov.isLoading = false;
          this.alertasService.mostrarAlerta(
            "Error", response.message, "warning", "warning"
          );
        }
      },
      (error) => {
        prov.isLoading = false;
        this.alertasService.mostrarAlerta(
          "Error guardando los datos:", error, "error", "danger"
        );
      },
    );
  }

  public isAutorizado() {
    const autorizacionesBase = this.solicitudCompra.auto_gg == 1 && this.solicitudCompra.auto_admin == 1;

    if(this.solicitudCompra.tipo != 2 && autorizacionesBase){
      return true
    }
    if(this.solicitudCompra.tipo == 2 && this.solicitudCompra.auto_macro == 1 &&  autorizacionesBase){
      return true;
    }

    return false;
  }

  public cambioSeleccion: boolean = false;
  selectedHasChange(prov: any) {
    let hasChange = false;
    this.motivoCambioProveedor = '';

    const cotizacionSeleccionada = this.cotProv.find((u: any) => u.compras == 1);
    const seleccionAutoGA = this.cotProv.find((prov: any) => prov?.auto_admin == 1);
    if (cotizacionSeleccionada) {
      hasChange = cotizacionSeleccionada != prov;
      if(seleccionAutoGA && (prov == seleccionAutoGA)){
        hasChange = false;
      }
    }

    this.cambioSeleccion = hasChange;
    return hasChange;
  }



  public autorizacionGerencia(gerencia: any): void {
    this.intentoAutorizar = true;

    if (!this.proveedorSeleccionado) {
      this.alertasService.mostrarAlerta('Error', 'Debes de seleccionar un proveedor', 'error', 'danger');
      return;
    }

    if (!this.motivoCambioProveedor.trim() && this.cambioSeleccion) {
      this.alertasService.mostrarAlerta('Error', 'Debes escribir un motivo', 'error', 'danger');
      return;
    }

    this.pedirCodigoGoogleAuthenticator(gerencia);
  }

  private pedirCodigoGoogleAuthenticator(gerencia: any, mensajeError?: string): void {
    Swal.fire({
      title: 'Verificación de seguridad',
      html: `
        <p class="text-muted small mb-2">
          Ingresa el código de 6 dígitos de <strong>Authenticator</strong>
        </p>
        ${mensajeError ? `<div class="text-danger small fw-semibold mb-2">${mensajeError}</div>` : ''}
        <button type="button" id="btn-setup-2fa-primera-vez" class="btn btn-link btn-sm text-decoration-none p-0">
          ¿Aún no tienes tu autenticador? Configurarlo ahora
        </button>
      `,
      input: 'text',
      inputAttributes: {
        maxlength: '6',
        inputmode: 'numeric',
        autocomplete: 'one-time-code',
        placeholder: '000000',
        style: 'text-align: center; font-size: 1.5rem; letter-spacing: 0.4rem; font-weight: bold;'
      },
      showCancelButton: true,
      confirmButtonText: 'Confirmar autorización',
      cancelButtonText: 'Cancelar',
      reverseButtons: true,
      didOpen: () => {
        const input = Swal.getInput();
        input?.addEventListener('input', () => {
          input.value = input.value.replace(/\D/g, '');
          if (input.value.length === 6) {
            Swal.clickConfirm();
          }
        });

        const btnSetup = document.getElementById('btn-setup-2fa-primera-vez');
        btnSetup?.addEventListener('click', () => {
          Swal.close();
          this.abrirModalConfiguracion2FA(gerencia);
        });
      },
      preConfirm: (code) => {
        if (!/^\d{6}$/.test(code)) {
          Swal.showValidationMessage('Ingresa los 6 dígitos numéricos');
          return false;
        }
        return code;
      }
    }).then((result) => {
      if (result.isConfirmed && result.value) {
        this.ejecutarAutorizacion(gerencia, result.value);
      }
    });
  }

  public abrirModalConfiguracion2FA(gerencia?: any): void {
    const localUser = this.localStorageService.getLocalUser();
    const usuario: UsuarioSetup2FA = {
      id: Number(localUser?.id || 0),
      nombre: localUser?.nombreCompleto || localUser?.email || '',
      correo: localUser?.email || '',
      fieldAccess: gerencia
    };

    this.bsModal2faRef = this.modalService.show(ModalSetup2faComponent, {
      initialState: { usuario },
      class: 'modal-dialog-centered',
      backdrop: 'static',
      keyboard: false,
    });

    this.bsModal2faRef.content?.activado.subscribe(() => {
      this.alertasService.mostrarAlerta(
        'Autenticador activado',
        'Tu autenticador quedó vinculado. Ya puedes autorizar con tu código de 6 dígitos.',
        'success',
        'success'
      );
    });

    this.bsModal2faRef.content?.expirado.subscribe(() => {
      this.alertasService.mostrarAlerta(
        'Tiempo agotado',
        'Intenta de nuevo recurda que hay un tiempo limite',
        'warning',
        'warning'
      );
    });

    this.bsModal2faRef.content?.cerrar.subscribe(() => {
      this.bsModal2faRef?.hide();
    });
  }

  private ejecutarAutorizacion(gerencia: any, otpCode: string): void {
    this.autorizando = true;

    const payload = {
      autoriza: gerencia,
      cotizacion: this.proveedorSeleccionado,
      motivo: this.motivoCambioProveedor,
      solicitudCompra: this.solicitudCompra
    };

    this.cotizacionesService.solicitarAutorizacionPlanta(payload, otpCode).subscribe({
      next: (response) => {
        this.autorizando = false;

        if (response.status === 'success') {
          this.alertasService.mostrarAlerta('Guardado', 'Se agrego su autorizacion correctamente', 'success', 'success');
          this.cambioSeleccion = false;
          this.motivoCambioProveedor = '';
          this.actDetalle();
        } else {
          this.alertasService.mostrarAlerta('Error', response.message, 'warning', 'warning');
          this.actDetalle();
        }
      },
      error: (error) => {
        this.autorizando = false;
        const errorCode = error?.error?.code;

        if (
          errorCode === '2FA_INVALID_CODE' ||
          errorCode === '2FA_CODE_USED' ||
          errorCode === '2FA_INVALID_FORMAT'
        ) {
          this.pedirCodigoGoogleAuthenticator(gerencia, error.error?.message);
          return;
        }

        if (errorCode === '2FA_SETUP_REQUIRED') {
          this.abrirModalConfiguracion2FA(gerencia);
          return;
        }

        const mensaje = error?.error?.message || error || 'Ocurrió un error al guardar los datos.';
        this.alertasService.mostrarAlerta('Error guardando los datos:', mensaje, 'error', 'danger');
      }
    });
  }

  public onCancelarSolicitud() {
    Swal.fire({
    title: '¿Estás seguro?',
    text: 'La solicitud será marcada como cancelada. Por favor ingresa la razón:',
    input: 'textarea',
    inputAttributes: {
      autocapitalize: 'off'
    },
    icon: 'warning',
    confirmButtonText: 'Sí, cancelar',
    showCancelButton: true,
    cancelButtonText: 'No',
    customClass: {
      htmlContainer: 'small',
      confirmButton: 'btn btn-primary ms-2 px-4 fw-semibold',
      cancelButton: 'btn btn-secondary ms-2 px-4 fw-semibold',
    },
    buttonsStyling: false,
    reverseButtons:true,
    preConfirm: (razon) => {
      if (!razon || razon.trim() === '') {
        Swal.showValidationMessage('Debes ingresar una razón válida');
        return false;
      }
      return razon;
    }
  }).then((result) => {
    if (result.isConfirmed && result.value) {
      this.isLoad = true;

      const payload = {
        id: this.solicitudCompra.id,
        razonCancelacion: result.value
      };
       this.comprasService.destroy(payload).subscribe(
         (response) => {
           this.isLoad = false;
           if (response.status === 'success') {
             this.alertasService.mostrarAlerta('Cancelada!',
              'La solicitud ha sido cancelada.', 'success', 'success');
              this.actDetalle();
           } else {
             this.alertasService.mostrarAlerta('Error!',
               'Ocurrió un error inesperado','error', 'error');
           }
         },
         (error) => {
           this.isLoad = false;
           this.alertasService.mostrarAlerta( 'Error!',
             error, 'error', 'error');
         }
       );
    }
  });
  }

  public onSolicitarRecotizacion(id: number): void {
  Swal.fire({
    title: 'La solicitud se enviará de nuevo a cotización',
    text: 'Por favor ingresa tus observaciones que deba conocer el área de compras para continuar con el proceso de solicitud',
    input: 'textarea',
    inputAttributes: {
      autocapitalize: 'off',
    },
    icon: 'info',
    showCancelButton: true,
    confirmButtonText: 'Sí, recotizar',
    cancelButtonText: 'No',
    reverseButtons: true,
    buttonsStyling: false,
    customClass: {
      htmlContainer: 'small',
      confirmButton: 'btn btn-primary ms-2 px-4 fw-semibold',
      cancelButton: 'btn btn-secondary px-4 fw-semibold',
    },
    preConfirm: (razon) => {
      if (!razon || razon.trim() === '') {
        Swal.showValidationMessage(
          'Debes agregar tus observaciones acerca de la solicitud para el área de compras'
        );
        return false;
      }
      return razon.trim();
    },
  }).then((result) => {
    if (result.isConfirmed) {
      const payload = {
        observacion: result.value,
      };
      this.autorizando = true;

         this.cotizacionesService.solicitarRecotizacion(this.solicitudCompra.id , payload).subscribe({
           next: (response) => {
             this.autorizando = false;
             if (response.status === 'success') {
               this.alertasService.mostrarAlerta( 'Listo',
                 response.message, 'success', 'success');
                 this.actDetalle();
             }
           },
           error: (error) => {
             this.autorizando = false;
             this.alertasService.mostrarAlerta( 'Error',
               error?.error?.message || 'Ocurrió un error al solicitar la recotización',
               'error','error');
           },
         });
    }
  });
}

}
