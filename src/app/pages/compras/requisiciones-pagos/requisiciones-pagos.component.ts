import { Component, inject, OnInit } from '@angular/core';
import { BsModalRef, BsModalService } from 'ngx-bootstrap/modal';
import Swal from 'sweetalert2';
import { RequisicionesPagosService } from 'src/app/core/services/compras/requisiciones-pagos.service';
import { FormRequisicionPagoValue } from './form-requisicion-pago/form-requisicion-pago.component';
import { ModalEntradaPagoComponent } from './modal-entrada-pago/modal-entrada-pago.component';
import { ModalSetup2faComponent, UsuarioSetup2FA } from '../compras/detalle-solicitudes-compras/table-files-cotizaciones/modal-setup-2fa/modal-setup-2fa.component';
import { UsuariosService } from 'src/app/core/services/compras/usuarios.service';
import { SwalComprsServiceService } from 'src/app/core/services/compras/swal-comprs-service.service';
import { PermisosService } from 'src/app/core/services/permisos.service';
import {
  CrearRequisicionPagoPayload,
  RequisicionPago,
  RequisicionPagoCorte,
  RequisicionPagoFila,
  TipoGerenciaAutorizacion
} from 'src/app/core/models/compras/requisicion-pago';
import { LocalStorageServiceService } from 'src/app/core/services/local-storage-service.service';


@Component({
  selector: 'app-requisiciones-pagos',
  templateUrl: './requisiciones-pagos.component.html',
  styleUrls: ['./requisiciones-pagos.component.css']
})
export class RequisicionesPagosComponent implements OnInit {


  private requisicionPagoService = inject(RequisicionesPagosService);
  private usuariosService = inject(UsuariosService);
  private alertasService = inject(SwalComprsServiceService);
  private permisosService = inject(PermisosService);
  private localStorage = inject(LocalStorageServiceService);
  private modalService = inject(BsModalService);

  public readonly permisoSelectEmpresas = 'view select empresas req pago';
  public readonly permisoTesoreria = 'view btn tesoreria req pago';
  public readonly permisoRegistrarPago = 'view btn registrar pago req pago';

  public rawEmpresas: any[] = [];
  public filtroEmpresa: string | number | null = null;

  public vista: 'listado' | 'nuevo' | 'detalle' = 'listado';

  // Listado de cortes / requisiciones guardadas
  public cortesGuardados: RequisicionPagoCorte[] = [];
  public isLoadCortes = false;

  // Detalle de corte seleccionado
  public corteSeleccionado: RequisicionPagoCorte | null = null;
  public detalleCorte: RequisicionPago[] = [];
  public isLoadDetalle = false;
  public autorizando = false;
  public aplicandoPago = false;
  public registrandoPago = false;
  private bsModal2faRef?: BsModalRef;

  // Pantalla de nueva requisición (pagos pendientes)
  public datosIniciales: RequisicionPago[] = [];
  public seleccionados: RequisicionPagoFila[] = [];
  public empresaSeleccionada: string | number = '';
  public isLoad = false;
  public guardando = false;

  ngOnInit(): void {
    this.getEmpresas();
    this.getUsuarioActivo();


  }

  public getCortes(intercompania?: string | number | null): void {
    this.isLoadCortes = true;
    const parametro = intercompania ?? undefined;
    this.requisicionPagoService.getCortes(parametro).subscribe({
      next: (response) => {
        const data = Array.isArray(response?.data?.data)
          ? response.data.data
          : Array.isArray(response?.data)
            ? response.data
            : Array.isArray(response)
              ? response
              : [];
        this.cortesGuardados = data;
        this.isLoadCortes = false;
      },
      error: (error) => {
        console.error('Error al obtener cortes:', error);
        const mensaje =
          error?.error?.message ||
          error?.message ||
          'No se pudieron cargar las requisiciones de pago.';
        this.alertasService.mostrarAlerta('Error', mensaje, 'error', 'danger');
        this.isLoadCortes = false;
      }
    });
  }

  public get puedeSeleccionarEmpresa(): boolean {
    return this.tienePermiso(this.permisoSelectEmpresas);
  }

  public aplicarFiltroEmpresa(): void {
    const intercompania = this.puedeSeleccionarEmpresa
      ? this.filtroEmpresa
      : this.intercompaniaActiva;
    this.getCortes(intercompania);
  }

  public recargarCortes(): void {
    const intercompania = this.puedeSeleccionarEmpresa
      ? this.filtroEmpresa
      : this.intercompaniaActiva;
    this.getCortes(intercompania);
  }

  public compararIntercompania(a: any, b: any): boolean {
    if (a === null || a === undefined || b === null || b === undefined) {
      return a === b;
    }
    return String(a) === String(b);
  }

  public tienePermiso(permiso: string = ''): boolean {
    if (!permiso) return true;
    return this.permisosService.tienePermiso(permiso);
  }

  public abrirModalEntradaPago(): void {
    const modalRef = this.modalService.show(ModalEntradaPagoComponent, {
      class: 'modal-lg',
      backdrop: 'static',
      initialState: {
        empresas: this.rawEmpresas,
        empresaDefault: this.intercompaniaActiva,
        puedeSeleccionarEmpresa: this.puedeSeleccionarEmpresa,
        nombreEmpresaActiva: this.nombreEmpresaActiva
      }
    });

    modalRef.content?.guardado.subscribe(() => {
      if (this.vista === 'nuevo' && this.empresaSeleccionada) {
        this.getSeguimiento(this.empresaSeleccionada);
      } else {
        this.recargarCortes();
      }
    });
  }

  public abrirNuevaRequisicion(): void {
    this.vista = 'nuevo';
    this.empresaSeleccionada = this.intercompaniaActiva ?? '';
    this.datosIniciales = [];
    this.seleccionados = [];

    if (this.empresaSeleccionada !== '' && this.empresaSeleccionada !== null) {
      this.getSeguimiento(this.empresaSeleccionada);
    }
  }

  public onEmpresaCambio(empresa: string | number): void {
    const empresaActiva = this.puedeSeleccionarEmpresa
      ? empresa
      : (this.intercompaniaActiva ?? '');
    this.empresaSeleccionada = empresaActiva;
    if (!empresaActiva) {
      this.datosIniciales = [];
      this.seleccionados = [];
      return;
    }
    this.getSeguimiento(empresaActiva);
  }

  public volverAlListado(): void {
    this.vista = 'listado';
    this.corteSeleccionado = null;
    this.detalleCorte = [];
  }

  public verDetalleCorte(corte: RequisicionPagoCorte): void {
    this.corteSeleccionado = corte;
    this.detalleCorte = corte.pagos ?? corte.detalles ?? [];
    this.vista = 'detalle';
    this.getDetalleCorte(corte.id);
  }

  public getDetalleCorte(corteId: number): void {
    this.isLoadDetalle = true;
    this.requisicionPagoService.getById(corteId).subscribe({
      next: (response) => {
        if (response?.data) {
          this.corteSeleccionado = response.data;
          const idx = this.cortesGuardados.findIndex((c) => c.id === corteId);
          if (idx !== -1) {
            this.cortesGuardados[idx] = { ...this.cortesGuardados[idx], ...response.data };
          }
        }
        const data = response?.data?.detalles ?? [];
        this.detalleCorte = data;
        this.isLoadDetalle = false;
      },
      error: (error) => {
        console.error('Error al obtener detalle del corte:', error);
        const mensaje =
          error?.error?.message ||
          error?.message ||
          'No se pudo cargar el detalle de la requisición de pago.';
        this.alertasService.mostrarAlerta('Error', mensaje, 'error', 'danger');
        this.isLoadDetalle = false;
      }
    });
  }

  public get tituloVista(): string {
    if (this.vista === 'nuevo') {
      return 'Nueva requisición de pago';
    }
    if (this.vista === 'detalle') {
      return this.corteSeleccionado?.folio_corte
        ? `Detalle de requisición - ${this.corteSeleccionado.folio_corte}`
        : 'Detalle de requisición de pago';
    }
    return 'Requisiciones de pago';
  }

  public getSeguimiento(empresa?: string | number): void {
    this.isLoad = true;
    this.datosIniciales = [];
    this.requisicionPagoService.getAll(empresa).subscribe(
      (response) => {
        if (response) {
          this.datosIniciales = response.data?.data ?? response.data ?? [];
          console.log(response);
        } else {
          console.log(response?.message);
        }
        this.isLoad = false;
      },
      (error) => {
        console.error('Error fetching data:', error);
        this.isLoad = false;
      }
    );
  }

  public onSeleccionCambio(filasSeleccionadas: RequisicionPagoFila[]): void {
    this.seleccionados = filasSeleccionadas;
  }

  public onGuardarRequisicion(formValues: FormRequisicionPagoValue): void {
    if (this.seleccionados.length === 0) {
      this.alertasService.mostrarAlerta(
        'Sin partidas seleccionadas',
        'Debes seleccionar al menos una partida para guardar la requisición de pago.',
        'warning',
        'warning'
      );
      return;
    }

    const payload: CrearRequisicionPagoPayload = {
      empresa: formValues.empresa,
      fecha_programada_pago: formValues.fechaProgramadaPago,
      institucion_financiera_pago: (formValues.institucionFinanciera || '').trim(),
      cuenta_contable_pago: (formValues.cuentaContable || '').trim(),
      observaciones_tesoreria: (formValues.observacionesTesoreria || '').trim() || null,
      partidas: this.seleccionados.map((fila) => ({
        obligacion_id: fila.obligacion_id ?? fila.id ?? null,
        monto_a_pagar: Number(fila.valorFactura) || 0,
        prioridad_corte: 2,
        observaciones_pago: (fila.observaciones || '').trim() || null
      }))
    };

    this.guardando = true;
    this.requisicionPagoService.create(payload).subscribe({
      next: (response) => {
        this.guardando = false;
        this.alertasService.mostrarAlerta(
          'Éxito',
          response?.message || 'Requisición de pago guardada correctamente.',
          'success',
          'success'
        );
        this.volverAlListado();
        this.getCortes(this.filtroEmpresa);
      },
      error: (error) => {
        this.guardando = false;
        console.error('Error al guardar requisición de pago:', error);
        const mensaje =
          error?.error?.message ||
          error?.message ||
          'Ocurrió un error al guardar la requisición de pago.';
        this.alertasService.mostrarAlerta('Error', mensaje, 'error', 'danger');
      }
    });
  }

  public onRechazarPago(evento: { fila: RequisicionPagoFila; observaciones: string }): void {
    const obligacionId = evento.fila.obligacion_id ?? evento.fila.id;
    if (!obligacionId) {
      this.alertasService.mostrarAlerta(
        'Error',
        'No se encontró el identificador del pago a rechazar.',
        'error',
        'danger'
      );
      return;
    }

    this.requisicionPagoService.rechazarPago(obligacionId, evento.observaciones).subscribe({
      next: (response) => {
        this.alertasService.mostrarAlerta(
          'Éxito',
          response?.message || 'Pago rechazado correctamente.',
          'success',
          'success'
        );

        if (this.vista === 'nuevo' && this.empresaSeleccionada) {
          this.getSeguimiento(this.empresaSeleccionada);
        } else if (this.vista === 'detalle' && this.corteSeleccionado) {
          this.getDetalleCorte(this.corteSeleccionado.id);
        }
      },
      error: (error) => {
        console.error('Error al rechazar pago:', error);
        const mensaje =
          error?.error?.message ||
          error?.message ||
          'Ocurrió un error al rechazar el pago.';
        this.alertasService.mostrarAlerta('Error', mensaje, 'error', 'danger');
      }
    });
  }

  public onAutorizarCorte(gerencia: TipoGerenciaAutorizacion): void {
    if (!this.corteSeleccionado) {
      return;
    }
    this.pedirCodigoGoogleAuthenticator(gerencia);
  }

  private pedirCodigoGoogleAuthenticator(
    gerencia: TipoGerenciaAutorizacion,
    mensajeError?: string
  ): void {
    const tituloGerencia =
      gerencia === 'gerencia_general'
        ? 'Gerencia General'
        : 'Gerencia Administrativa';

    Swal.fire({
      title: `Autorización - ${tituloGerencia}`,
      html: `
        <p class="text-muted small mb-2">
          Ingresa el código de 6 dígitos de <strong>Authenticator</strong>
        </p>
        ${mensajeError ? `<div class="text-danger small fw-semibold mb-2">${mensajeError}</div>` : ''}
        <button type="button" id="btn-setup-2fa-req-pago" class="btn btn-link btn-sm text-decoration-none p-0">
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

        const btnSetup = document.getElementById('btn-setup-2fa-req-pago');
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
        this.ejecutarAutorizacionCorte(gerencia, result.value);
      }
    });
  }

  private abrirModalConfiguracion2FA(gerencia: TipoGerenciaAutorizacion): void {
    const localUser = this.localStorage.getLocalUser();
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
      keyboard: false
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
        'Intenta de nuevo, recuerda que hay un tiempo límite.',
        'warning',
        'warning'
      );
    });

    this.bsModal2faRef.content?.cerrar.subscribe(() => {
      this.bsModal2faRef?.hide();
    });
  }

  private ejecutarAutorizacionCorte(
    gerencia: TipoGerenciaAutorizacion,
    otpCode: string
  ): void {
    if (!this.corteSeleccionado) {
      return;
    }

    const corteId = this.corteSeleccionado.id;
    this.autorizando = true;

    this.requisicionPagoService.autorizarCorte(corteId, gerencia, otpCode).subscribe({
      next: (response) => {
        this.autorizando = false;

        if (response?.data) {
          this.corteSeleccionado = response.data;
          this.detalleCorte = response.data.detalles ?? this.detalleCorte;
          const idx = this.cortesGuardados.findIndex((c) => c.id === corteId);
          if (idx !== -1) {
            this.cortesGuardados[idx] = { ...this.cortesGuardados[idx], ...response.data };
          }
        }

        this.alertasService.mostrarAlerta(
          'Autorizado',
          response?.message || 'Autorización registrada correctamente.',
          'success',
          'success'
        );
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

        console.error('Error al autorizar corte de pago:', error);
        const mensaje =
          error?.error?.message ||
          error?.message ||
          'Ocurrió un error al registrar la autorización.';
        this.alertasService.mostrarAlerta('Error', mensaje, 'error', 'danger');
      }
    });
  }

  public get puedeOperarTesoreriaDetalle(): boolean {
    if (!this.corteSeleccionado) return false;
    const esAutorizado =
      this.corteSeleccionado.estatus_id !== undefined
        ? this.corteSeleccionado.estatus_id === 3
        : (this.corteSeleccionado.estatus || '').trim().toUpperCase() === 'AUTORIZADO';

    return esAutorizado && this.tienePermiso(this.permisoTesoreria);
  }

  public onDevolverPartida(evento: { fila: RequisicionPagoFila; observaciones: string }): void {
    if (!this.corteSeleccionado) {
      return;
    }

    const detalleId = evento.fila.detalleId;
    if (!detalleId) {
      this.alertasService.mostrarAlerta(
        'Error',
        'No se encontró el identificador de la partida en el corte.',
        'error',
        'danger'
      );
      return;
    }

    const corteId = this.corteSeleccionado.id;
    this.requisicionPagoService.devolverPartida(corteId, detalleId, evento.observaciones).subscribe({
      next: (response) => {
        if (response?.data) {
          this.corteSeleccionado = response.data;
          this.detalleCorte = response.data.detalles ?? [];
          const idx = this.cortesGuardados.findIndex((c) => c.id === corteId);
          if (idx !== -1) {
            this.cortesGuardados[idx] = { ...this.cortesGuardados[idx], ...response.data };
          }
        }
        this.alertasService.mostrarAlerta(
          'Devuelto a pendientes',
          response?.message || 'Partida devuelta a pagos pendientes correctamente.',
          'success',
          'success'
        );
      },
      error: (error) => {
        console.error('Error al devolver partida:', error);
        const mensaje =
          error?.error?.message ||
          error?.message ||
          'Ocurrió un error al devolver la partida a pendientes.';
        this.alertasService.mostrarAlerta('Error', mensaje, 'error', 'danger');
      }
    });
  }

  public get puedeRegistrarPagosDetalle(): boolean {
    if (!this.corteSeleccionado) return false;
    const esEnviadoAPago =
      this.corteSeleccionado.estatus_id !== undefined
        ? this.corteSeleccionado.estatus_id === 6
        : (this.corteSeleccionado.estatus || '').trim().toUpperCase() === 'ENVIADO A PAGO';

    return esEnviadoAPago && this.tienePermiso(this.permisoRegistrarPago);
  }

  public onEnviarAPago(observacionesTesoreria: string): void {
    if (!this.corteSeleccionado) {
      return;
    }

    const corteId = this.corteSeleccionado.id;
    this.aplicandoPago = true;

    this.requisicionPagoService.enviarAPago(corteId, observacionesTesoreria || null).subscribe({
      next: (response) => {
        this.aplicandoPago = false;
        if (response?.data) {
          this.corteSeleccionado = response.data;
          this.detalleCorte = response.data.detalles ?? this.detalleCorte;
          const idx = this.cortesGuardados.findIndex((c) => c.id === corteId);
          if (idx !== -1) {
            this.cortesGuardados[idx] = { ...this.cortesGuardados[idx], ...response.data };
          }
        }
        this.alertasService.mostrarAlerta(
          'Enviado a pago',
          response?.message || 'Requisición enviada al encargado de pagos correctamente.',
          'success',
          'success'
        );
      },
      error: (error) => {
        this.aplicandoPago = false;
        console.error('Error al enviar corte a pago:', error);
        const mensaje =
          error?.error?.message ||
          error?.message ||
          'Ocurrió un error al enviar la requisición a pago.';
        this.alertasService.mostrarAlerta('Error', mensaje, 'error', 'danger');
      }
    });
  }

  public onRegistrarPagoPartida(evento: { fila: RequisicionPagoFila; referenciaBancaria: string }): void {
    if (!this.corteSeleccionado) {
      return;
    }

    const detalleId = evento.fila.detalleId;
    if (!detalleId) {
      this.alertasService.mostrarAlerta(
        'Error',
        'No se encontró el identificador de la partida en el corte.',
        'error',
        'danger'
      );
      return;
    }

    const corteId = this.corteSeleccionado.id;
    this.registrandoPago = true;

    this.requisicionPagoService
      .registrarPagoPartida(corteId, detalleId, evento.referenciaBancaria || null)
      .subscribe({
        next: (response) => {
          this.registrandoPago = false;
          if (response?.data) {
            this.corteSeleccionado = response.data;
            this.detalleCorte = response.data.detalles ?? this.detalleCorte;
            const idx = this.cortesGuardados.findIndex((c) => c.id === corteId);
            if (idx !== -1) {
              this.cortesGuardados[idx] = { ...this.cortesGuardados[idx], ...response.data };
            }
          }
          this.alertasService.mostrarAlerta(
            'Pago registrado',
            response?.message || 'Pago de la partida registrado correctamente.',
            'success',
            'success'
          );
        },
        error: (error) => {
          this.registrandoPago = false;
          console.error('Error al registrar pago de partida:', error);
          const mensaje =
            error?.error?.message ||
            error?.message ||
            'Ocurrió un error al registrar el pago de la partida.';
          this.alertasService.mostrarAlerta('Error', mensaje, 'error', 'danger');
        }
      });
  }

  public onMarcarTodoPagado(): void {
    if (!this.corteSeleccionado) {
      return;
    }

    const corteId = this.corteSeleccionado.id;
    this.registrandoPago = true;

    this.requisicionPagoService.aplicarPago(corteId, null).subscribe({
      next: (response) => {
        this.registrandoPago = false;
        if (response?.data) {
          this.corteSeleccionado = response.data;
          this.detalleCorte = response.data.detalles ?? this.detalleCorte;
          const idx = this.cortesGuardados.findIndex((c) => c.id === corteId);
          if (idx !== -1) {
            this.cortesGuardados[idx] = { ...this.cortesGuardados[idx], ...response.data };
          }


        }
        this.alertasService.mostrarAlerta(
          'Pagos registrados',
          response?.message || 'Todas las partidas fueron registradas como pagadas.',
          'success',
          'success'
        );
      },
      error: (error) => {
        this.registrandoPago = false;
        console.error('Error al marcar todas las partidas como pagadas:', error);
        const mensaje =
          error?.error?.message ||
          error?.message ||
          'Ocurrió un error al registrar los pagos.';
        this.alertasService.mostrarAlerta('Error', mensaje, 'error', 'danger');
      }
    });
  }

  public getEstatusBadgeClass(estatus: string): string {
    const normalizado = (estatus || '').trim().toUpperCase();
    switch (normalizado) {
      case 'PAGADO':
      case 'AUTORIZADO':
        return 'text-success bg-success-subtle';
      case 'ENVIADO A PAGO':
        return 'text-primary bg-primary-subtle';
      case 'ESP. AUTORIZACION':
      case 'EN AUTORIZACION':
        return 'text-warning bg-warning-subtle';
      case 'CANCELADO':
        return 'text-danger bg-danger-subtle';
      default:
        return 'text-secondary bg-secondary-subtle';
    }
  }

  public getEmpresas() {
    this.usuariosService.getEmpresas().subscribe(
      (response) => {
        if (response) {
          this.rawEmpresas = response.data;
          console.log(this.rawEmpresas);
          // this.isLoading = false;
        } else {
          this.alertasService.mostrarAlerta(
            "Error!",
            response.message,
            "error",
            "danger"
          );
          console.log(response.message);
        }
      },
      (error) => {
        this.alertasService.mostrarAlerta("Error!", error, "error", "danger");
        // console.error("Error fetching data:", error);
      }
    );
  }

  public usuarioActivo: any;
  public intercompaniaActiva: any;
  public nombreEmpresaActiva: any;

  public getUsuarioActivo(): void {
    this.usuarioActivo = this.localStorage.getLocalUser();
    this.intercompaniaActiva = this.usuarioActivo?.intercompania ?? null;
    this.nombreEmpresaActiva = this.usuarioActivo?.empresa ?? '';
    this.filtroEmpresa = this.intercompaniaActiva;
    this.getCortes(this.filtroEmpresa);
  }
}
